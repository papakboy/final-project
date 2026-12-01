const jwt = require('jsonwebtoken');

// Optional bonus: in-memory token blacklist for server-side logout
const blacklist = new Set();

// Authentication middleware: verifies JWT from "Authorization: Bearer TOKEN"
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access token is missing' });
  }
  const token = header.split(' ')[1];
  if (blacklist.has(token)) {
    return res.status(401).json({ success: false, message: 'Token has been logged out' });
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, email, role }
    req.token = token;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}

// Authorization middleware: allow only the given roles, e.g. authorize('admin')
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to perform this action' });
    }
    next();
  };
}

module.exports = { authenticate, authorize, blacklist };
