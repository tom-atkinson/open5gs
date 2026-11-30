const express = require("express");
const router = express.Router();

const Subscriber = require("../models/subscriber");

const { collectAll, getMetric } = require("../monitor/metrics");
const { collectInfo, findSubscriberInfo } = require("../monitor/native");

router.get("/overview", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    const [sources, database] = await Promise.all([
      collectAll(),

      Subscriber.countDocuments({})
        .maxTimeMS(2000)
        .exec()
        .then((count) => ({
          reachable: true,
          count,
        }))
        .catch(() => ({
          reachable: false,
          count: null,
        })),
    ]);

    const { amf, mme, smf, upf } = sources;

    const health = Object.keys(sources).map((name) => ({
      name: name.toUpperCase(),
      reachable: sources[name].reachable,
      latency: sources[name].latency,
    }));

    health.push({
      name: "MongoDB",
      reachable: database.reachable,
      latency: null,
    });

    res.json({
      timestamp: new Date().toISOString(),

      overview: {
        gnb: getMetric(amf, "gnb"),
        enb: getMetric(mme, "enb"),

        provisionedSubscribers: database.count,

        registered5g: getMetric(amf, "fivegs_amffunction_rm_registeredsubnbr"),

        ranUe5g: getMetric(amf, "ran_ue"),
        ranUe4g: getMetric(mme, "enb_ue"),

        activeSmfUes: getMetric(smf, "ues_active"),

        pduSessions: getMetric(smf, "fivegs_smffunction_sm_sessionnbr"),

        lteSessions: getMetric(mme, "mme_session"),

        pfcpSessions: getMetric(smf, "pfcp_sessions_active"),

        upfSessions: getMetric(upf, "fivegs_upffunction_upf_sessionnbr"),

        qosFlows: getMetric(smf, "fivegs_smffunction_sm_qos_flow_nbr"),
      },

      slices: amf.reachable
        ? amf.metrics["fivegs_amffunction_rm_registeredsubnbr"] || []
        : null,

      health,
    });
  } catch (error) {
    console.error("Monitor overview collection failed");

    res.status(500).json({
      error: "Unable to collect monitoring data",
    });
  }
});

router.get("/ran", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    const page = req.query.page === undefined ? 0 : Number(req.query.page);

    if (!Number.isSafeInteger(page) || page < 0) {
      return res.status(400).json({
        error: "Invalid page",
      });
    }

    const [gnb, enb] = await Promise.all([
      collectInfo("gnb", page),
      collectInfo("enb", page),
    ]);

    res.json({
      timestamp: new Date().toISOString(),
      gnb,
      enb,
    });
  } catch (error) {
    res.status(500).json({
      error: "Unable to retrieve RAN information",
    });
  }
});

router.get("/ues", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    const [ue5g, ue4g, pdu] = await Promise.all([
      collectInfo("ue5g"),
      collectInfo("ue4g"),
      collectInfo("pdu"),
    ]);

    res.json({
      timestamp: new Date().toISOString(),
      ue5g,
      ue4g,
      pdu,
    });
  } catch (error) {
    res.status(500).json({
      error: "Unable to retrieve UE information",
    });
  }
});

router.get("/sessions", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    const pdu = await collectInfo("pdu");

    res.json({
      timestamp: new Date().toISOString(),
      pdu,
    });
  } catch (error) {
    res.status(500).json({
      error: "Unable to retrieve session information",
    });
  }
});

router.get("/subscriber/:imsi", async (req, res) => {
  res.set("Cache-Control", "no-store");

  const { imsi } = req.params;

  if (!/^\d{5,15}$/.test(imsi)) {
    return res.status(400).json({
      error: "Invalid IMSI",
    });
  }

  try {
    const [ue5g, ue4g, pdu] = await Promise.all([
      findSubscriberInfo("ue5g", imsi),
      findSubscriberInfo("ue4g", imsi),
      findSubscriberInfo("pdu", imsi),
    ]);

    res.json({
      timestamp: new Date().toISOString(),
      imsi,
      ue5g,
      ue4g,
      pdu,
    });
  } catch (error) {
    res.status(500).json({
      error: "Unable to retrieve subscriber state",
    });
  }
});

module.exports = router;
