'use strict';

/**
 * RBAC middleware — restrict access to one or more roles.
 * Must be used AFTER the `protect` middleware (requires req.user).
 *
 * Usage:  router.get('/admin/users', protect, requireRole('admin'), handler)
 *
 * @param {...string} roles - Allowed roles (e.g. 'admin', 'user')
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Not authenticated.',
        code: 'NOT_AUTHENTICATED',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'You do not have permission to access this resource.',
        code: 'FORBIDDEN',
      });
    }

    next();
  };
};

module.exports = { requireRole };
