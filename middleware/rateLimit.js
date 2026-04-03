// ============================================================
//  middleware/rateLimit.js
//  Task 7: Rate limiting for API endpoints
// ============================================================

const rateLimit = require('express-rate-limit');

// General API rate limit — 100 requests per 15 minutes
const apiLimiter = rateLimit({
  windowMs:         15 * 60 * 1000,
  max:              100,
  standardHeaders:  true,
  legacyHeaders:    false,
  message: { success: false, error: 'Too many requests. Please wait 15 minutes.', code: 'RATE_LIMITED' },
});

// Strict limit for auth endpoints — 10 attempts per 15 minutes
const authLimiter = rateLimit({
  windowMs:  15 * 60 * 1000,
  max:       10,
  message: { success: false, error: 'Too many login attempts. Try again in 15 minutes.', code: 'AUTH_RATE_LIMITED' },
});

// Very strict for register — 5 per hour
const registerLimiter = rateLimit({
  windowMs:  60 * 60 * 1000,
  max:       5,
  message: { success: false, error: 'Too many registrations from this IP.', code: 'REGISTER_RATE_LIMITED' },
});

module.exports = { apiLimiter, authLimiter, registerLimiter };
