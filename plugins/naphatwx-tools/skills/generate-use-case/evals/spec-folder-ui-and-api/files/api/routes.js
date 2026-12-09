const { createThing } = require('./things');

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user.permissions.includes(permission)) {
      return res.status(403).json({ code: 'PERMISSION_DENIED', message: `You need ${permission} to do this.` });
    }
    next();
  };
}

function register(app) {
  app.post('/api/owners/:ownerId/things', requirePermission('things.create'), createThing);
}

module.exports = { register, requirePermission };
