const axios = require("axios");

const sources = {
  amf: process.env.OPEN5GS_AMF_METRICS || "http://127.0.0.5:9090/metrics",

  mme: process.env.OPEN5GS_MME_METRICS || "http://127.0.0.2:9090/metrics",

  smf: process.env.OPEN5GS_SMF_METRICS || "http://127.0.0.4:9090/metrics",
};

const endpoints = {
  gnb: { source: "amf", path: "/gnb-info" },
  enb: { source: "mme", path: "/enb-info" },
  ue5g: { source: "amf", path: "/ue-info" },
  ue4g: { source: "mme", path: "/ue-info" },
  pdu: { source: "smf", path: "/pdu-info" },
};

async function collectInfo(name, page = 0) {
  const endpoint = endpoints[name];

  if (!endpoint) {
    throw new Error("Unknown monitoring endpoint");
  }

  const url = new URL(endpoint.path, sources[endpoint.source]);

  const started = Date.now();

  try {
    const response = await axios.get(url.toString(), {
      params: {
        page,
        page_size: 100,
      },
      timeout: 3000,
      proxy: false,
      maxRedirects: 0,
      maxContentLength: 2 * 1024 * 1024,
    });

    const data = response.data;

    if (!data || !Array.isArray(data.items)) {
      throw new Error("Invalid monitoring response");
    }

    return {
      name,
      reachable: true,
      latency: Date.now() - started,
      timestamp: new Date().toISOString(),
      items: data.items,
      pager: data.pager || null,
    };
  } catch (error) {
    return {
      name,
      reachable: false,
      latency: null,
      timestamp: new Date().toISOString(),
      items: null,
      pager: null,
    };
  }
}

async function findSubscriberInfo(name, imsi) {
  const supi = `imsi-${imsi}`;
  const maxPages = 10;

  for (let page = 0; page < maxPages; page++) {
    const result = await collectInfo(name, page);

    if (!result.reachable) {
      return {
        reachable: false,
        complete: false,
        found: null,
        item: null,
      };
    }

    const item = result.items.find(
      (item) => item.supi === supi || item.supi === imsi || item.imsi === imsi,
    );

    if (item) {
      return {
        reachable: true,
        complete: true,
        found: true,
        item,
      };
    }

    if (result.items.length < 100) {
      return {
        reachable: true,
        complete: true,
        found: false,
        item: null,
      };
    }
  }

  return {
    reachable: true,
    complete: false,
    found: null,
    item: null,
  };
}

module.exports = {
  collectInfo,
  findSubscriberInfo,
};
