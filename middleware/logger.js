// ============================================================
//  middleware/logger.js
//  Task 8: Request logging + global error handler middleware
// ============================================================

const fs   = require('fs');
const path = require('path');

// Ensure logs directory exists
const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir);

const logStream = fs.createWriteStream(path.join(logDir, 'requests.log'), { flags: 'a' });

// ── Request Logger ────────────────────────────────────────────
function requestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const log = {
      time:     new Date().toISOString(),
      method:   req.method,
      path:     req.originalUrl,
      status:   res.statusCode,
      duration: `${duration}ms`,
      ip:       req.ip,
      user:     req.user?.username || 'anonymous',
    };

    const logLine = JSON.stringify(log) + '\n';
    logStream.write(logLine);

    // Color-coded console output
    const color = res.statusCode >= 500 ? '\x1b[31m'   // red
                : res.statusCode >= 400 ? '\x1b[33m'   // yellow
                : res.statusCode >= 200 ? '\x1b[32m'   // green
                : '\x1b[37m';                           // white
    console.log(`${color}[${log.time}] ${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)\x1b[0m`);
  });

  next();
}

// ── Global Error Handler ──────────────────────────────────────
// Task 7: Advanced error handling middleware
function errorHandler(err, req, res, next) {
  console.error('\x1b[31m[ERROR]\x1b[0m', err.stack || err.message);

  // Log error to file
  const errLog = JSON.stringify({
    time:    new Date().toISOString(),
    method:  req.method,
    path:    req.originalUrl,
    error:   err.message,
    stack:   err.stack,
  }) + '\n';
  fs.appendFileSync(path.join(logDir, 'errors.log'), errLog);

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ success: false, error: `${field} already exists.` });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError')  return res.status(401).json({ success: false, error: 'Invalid token.'  });
  if (err.name === 'TokenExpiredError')  return res.status(401).json({ success: false, error: 'Token expired.'  });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ success: false, error: messages[0] });
  }

  // Default 500
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    error:   process.env.NODE_ENV === 'production' ? 'Something went wrong.' : err.message,
  });
}

module.exports = { requestLogger, errorHandler };
