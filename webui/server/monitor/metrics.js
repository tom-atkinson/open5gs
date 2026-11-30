const axios = require("axios");

const endpoints = {
  amf: process.env.OPEN5GS_AMF_METRICS || "http://127.0.0.5:9090/metrics",

  mme: process.env.OPEN5GS_MME_METRICS || "http://127.0.0.2:9090/metrics",

  smf: process.env.OPEN5GS_SMF_METRICS || "http://127.0.0.4:9090/metrics",

  upf: process.env.OPEN5GS_UPF_METRICS || "http://127.0.0.7:9090/metrics",
};

function parseMetrics(body) {
  const metrics = {};

  String(body)
    .split(/\r?\n/)
    .forEach((line) => {
      line = line.trim();

      if (!line || line.startsWith("#")) return;

      const match = line.match(
        /^([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\{(.*)\})?\s+(\S+)(?:\s+\d+)?$/,
      );

      if (!match) return;

      const name = match[1];
      const value = Number(match[3]);

      if (!Number.isFinite(value)) return;

      const labels = {};

      if (match[2]) {
        const pattern = /([a-zA-Z_][a-zA-Z0-9_]*)="((?:\\.|[^"\\])*)"/g;

        let label;

        while ((label = pattern.exec(match[2])) !== null) {
          labels[label[1]] = label[2].replace(/\\(n|"|\\)/g, (_, c) =>
            c === "n" ? "\n" : c,
          );
        }
      }

      if (!metrics[name]) metrics[name] = [];

      metrics[name].push({ labels, value });
    });

  return metrics;
}

async function collect(name) {
  const started = Date.now();

  try {
    const response = await axios.get(endpoints[name], {
      timeout: 2000,
      responseType: "text",
      proxy: false,
      maxRedirects: 0,
      maxContentLength: 2 * 1024 * 1024,
    });

    return {
      name,
      reachable: true,
      latency: Date.now() - started,
      timestamp: new Date().toISOString(),
      metrics: parseMetrics(response.data),
    };
  } catch (error) {
    return {
      name,
      reachable: false,
      latency: null,
      timestamp: new Date().toISOString(),
      metrics: {},
    };
  }
}

function getMetric(source, name) {
  if (!source || !source.reachable) return null;

  const samples = source.metrics[name];

  if (!samples || !samples.length) return null;

  return samples.reduce((total, sample) => total + sample.value, 0);
}

async function collectAll() {
  const names = Object.keys(endpoints);

  const results = await Promise.all(names.map(collect));

  const sources = {};

  results.forEach((result) => {
    sources[result.name] = result;
  });

  return sources;
}

module.exports = {
  parseMetrics,
  collect,
  collectAll,
  getMetric,
};
