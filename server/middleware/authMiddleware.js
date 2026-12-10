const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fleetora_secret_key_2026');
      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) {
        return res.status(401).json({ error: 'User not found for this token' });
      }
      return next();
    } catch (error) {
      return res.status(401).json({ error: 'Not authorized, invalid or expired token' });
    }
  }
  return res.status(401).json({ error: 'Not authorized, no JWT token provided' });
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Role (${req.user?.role}) is not permitted to access this resource` });
    }
    next();
  };
};

module.exports = { protect, authorizeRoles };
