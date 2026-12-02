const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Akses dilarang. Anda tidak memiliki izin untuk fitur ini.',
      });
    }
    next();
  };
};

module.exports = roleMiddleware;