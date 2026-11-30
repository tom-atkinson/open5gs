const express = require('express');
const router = express.Router();

const Subscriber = require('../models/subscriber');
const Audit = require('../models/audit');

const requireSession = require('../middleware/session');
const requireAdmin = require('../middleware/admin');

const { collectInfo } = require('../monitor/native');
const { forceReregistration } = require('../monitor/control');

const operations = new Set();
const cooldowns = new Map();

router.use(requireSession);
router.use(requireAdmin);

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.get('/capabilities', (req, res) => {
  res.json({
    forceReregistration:
      process.env.OPEN5GS_CONTROL_ENABLED === 'true'
  });
});

router.post(
  '/subscriber/:imsi/force-reregistration',
  async (req, res) => {
    const imsi = req.params.imsi;

    if (process.env.OPEN5GS_CONTROL_ENABLED !== 'true') {
      return res.status(503).json({
        error: 'Network control is disabled'
      });
    }

    if (!/^\d{5,15}$/.test(imsi)) {
      return res.status(400).json({
        error: 'Invalid IMSI'
      });
    }

    if (!req.body || req.body.confirm !== imsi) {
      return res.status(400).json({
        error: 'Subscriber confirmation required'
      });
    }

    if (operations.has(imsi) || cooldowns.has(imsi)) {
      return res.status(409).json({
        error: 'An operation is in progress or cooling down'
      });
    }

    operations.add(imsi);

    let audit = null;
    let dispatched = false;

    try {
      const subscriber = await Subscriber
        .findOne({ imsi })
        .select('_id imsi')
        .maxTimeMS(2000)
        .lean()
        .exec();

      if (!subscriber) {
        return res.status(404).json({
          error: 'Subscriber not found'
        });
      }

      const source = await collectInfo('ue5g', -1);

      if (!source.reachable) {
        return res.status(503).json({
          error: 'AMF monitoring unavailable'
        });
      }

      const ue = source.items.find(
        item => item.supi === `imsi-${imsi}`
      );

      if (!ue || ue.mm_state !== 'registered' ||
          ue.cm_state !== 'connected') {
        return res.status(409).json({
          error: 'Subscriber must be registered and connected'
        });
      }

      audit = await Audit.create({
        actor: {
          accountId: String(req.adminAccount._id),
          username: req.adminAccount.username
        },
        action: 'force-reregistration',
        imsi,
        status: 'requested',
        message: 'Administrative operation requested'
      });

      dispatched = true;

      const result = await forceReregistration(imsi);

      audit.status = result.accepted
        ? 'accepted'
        : 'unknown';

      audit.upstreamStatus = result.status;

      audit.message = result.accepted
        ? 'AMF accepted deregistration notification'
        : 'AMF acceptance could not be confirmed';

      await audit.save();

      if (!result.accepted) {
        return res.status(502).json({
          error: 'AMF acceptance could not be confirmed',
          operationId: String(audit._id),
          outcome: 'unknown'
        });
      }

      return res.status(202).json({
        accepted: true,
        imsi,
        action: 'force-reregistration',
        operationId: String(audit._id),
        upstreamStatus: result.status,
        message: 'AMF accepted the request. UE may reconnect automatically.'
      });

    } catch (error) {
      if (audit && dispatched) {
        try {
          await Audit.updateOne(
            { _id: audit._id, status: 'requested' },
            {
              $set: {
                status: 'unknown',
                message: 'Operation outcome could not be confirmed'
              }
            }
          ).exec();
        } catch (auditError) {
          console.error('Unable to update control audit');
        }
      }

      return res.status(dispatched ? 502 : 503).json({
        error: dispatched
          ? 'Operation outcome unknown. Check live status before retrying.'
          : 'Unable to prepare administrative operation',
        outcome: dispatched ? 'unknown' : 'not-sent'
      });

    } finally {
      operations.delete(imsi);

      if (dispatched) {
        cooldowns.set(imsi, true);

        setTimeout(() => {
          cooldowns.delete(imsi);
        }, 30000);
      }
    }
  }
);

module.exports = router;
