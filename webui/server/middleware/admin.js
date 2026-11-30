const Account = require('../models/account');

async function requireAdmin(req, res, next) {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const account = await Account
      .findById(req.user._id)
      .select('_id username roles')
      .lean()
      .exec();

    if (
      !account ||
      !Array.isArray(account.roles) ||
      !account.roles.includes('admin')
    ) {
      return res.status(403).json({
        error: 'Administrator privileges required'
      });
    }

    req.adminAccount = account;

    return next();

  } catch (error) {
    return res.status(503).json({
      error: 'Unable to verify administrator privileges'
    });
  }
}

module.exports = requireAdmin;
