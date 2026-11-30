function requireSession(req, res, next) {
  if (
    typeof req.isAuthenticated !== 'function' ||
    !req.isAuthenticated() ||
    !req.user ||
    !req.user._id
  ) {
    return res.status(401).json({
      error: 'Authenticated session required'
    });
  }

  return next();
}

module.exports = requireSession;
