// ============================================================
//  middleware/auth.js
//  Task 6: JWT authentication middleware
//  Task 7: Secure API endpoints with authorization checks
// ============================================================

const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'particlx-secret-change-in-prod';

module.exports = function authMiddleware(req, res, next) {
  // Accept token from: Authorization header OR cookie
  let token = req.cookies?.token;

  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error:   'Authentication required. Please log in.',
      code:    'AUTH_REQUIRED',
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;   // { id, username, iat, exp }
    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError'
      ? 'Session expired. Please log in again.'
      : 'Invalid token. Please log in.';
    return res.status(401).json({ success: false, error: msg, code: 'AUTH_INVALID' });
  }
};
