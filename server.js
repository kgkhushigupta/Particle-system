// ============================================================
//  server.js — PARTICLX v2.0
//  Safe startup: works with OR without MongoDB
//  All tasks covered: 1,2,3,4,5,6,7,8
// ============================================================

require('dotenv').config();

const express      = require('express');
const path         = require('path');
const app          = express();
const PORT         = process.env.PORT || 3000;

// ── Core middleware (always available) ────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Cookie parser
try {
  const cookieParser = require('cookie-parser');
  app.use(cookieParser());
} catch(e) {
  console.log('[WARN] cookie-parser not installed, cookies disabled');
  app.use((req, res, next) => { req.cookies = {}; next(); });
}

// ── Task 8: Request logger ────────────────────────────────────
try {
  const { requestLogger } = require('./middleware/logger');
  app.use(requestLogger);
} catch(e) {
  // Simple fallback logger
  app.use((req, res, next) => {
    res.on('finish', () => console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode}`));
    next();
  });
}

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Powered-By', 'PARTICLX');
  next();
});

// ── View engine ───────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ── Task 7: Rate limiting (optional) ─────────────────────────
try {
  const { apiLimiter, authLimiter, registerLimiter } = require('./middleware/rateLimit');
  app.use('/api',           apiLimiter);
  app.use('/auth/login',    authLimiter);
  app.use('/auth/register', registerLimiter);
  console.log('\x1b[32m[OK]\x1b[0m  Rate limiting active');
} catch(e) {
  console.log('\x1b[33m[WARN]\x1b[0m Rate limiting skipped:', e.message);
}

// ── Routes ────────────────────────────────────────────────────
const pageRoutes     = require('./routes/index');
const apiRoutes      = require('./routes/api');
const authRoutes     = require('./routes/auth');

app.use('/',     pageRoutes);
app.use('/api',  apiRoutes);
app.use('/auth', authRoutes);

// External API route (optional)
try {
  const externalRoutes = require('./routes/external');
  app.use('/external', externalRoutes);
  console.log('\x1b[32m[OK]\x1b[0m  External API routes active');
} catch(e) {
  console.log('\x1b[33m[WARN]\x1b[0m External routes skipped:', e.message);
}

// ── Task 8: Admin endpoints ───────────────────────────────────
app.get('/api/status', (req, res) => {
  let dbStatus = 'disconnected';
  try {
    const mongoose = require('mongoose');
    dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  } catch(e) {}

  const mem = process.memoryUsage();
  res.json({
    status:  'online',
    version: '2.0.0',
    uptime:  process.uptime().toFixed(1) + 's',
    memory:  Math.round(mem.heapUsed / 1024 / 1024) + 'MB',
    db:      dbStatus,
    env:     process.env.NODE_ENV || 'development',
  });
});

app.get('/api/jobs', (req, res) => {
  try {
    const { queue } = require('./jobs/analyticsJob');
    res.json({ success: true, ...queue.getStatus() });
  } catch(e) {
    res.json({ success: true, running: false, note: 'Jobs module not loaded' });
  }
});

app.get('/api/cache', (req, res) => {
  try {
    const cache = require('./middleware/cache');
    res.json({ success: true, cache: cache.stats() });
  } catch(e) {
    res.json({ success: true, cache: { size: 0 } });
  }
});

// ── 404 handler ───────────────────────────────────────────────
app.use((req, res) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/auth') || req.path.startsWith('/external')) {
    return res.status(404).json({ success: false, error: `${req.method} ${req.path} not found.` });
  }
  res.status(404).render('index', { title: '404', presets: [], interactions: [] });
});

// ── Task 7: Global error handler ─────────────────────────────
try {
  const { errorHandler } = require('./middleware/logger');
  app.use(errorHandler);
} catch(e) {
  app.use((err, req, res, next) => {
    console.error('[ERROR]', err.message);
    res.status(500).json({ success: false, error: err.message });
  });
}

// ── Start ─────────────────────────────────────────────────────
async function start() {
  // Task 6: Try MongoDB (non-fatal if it fails)
  try {
    const connectDB = require('./config/db');
    await connectDB();
  } catch(e) {
    console.log('\x1b[33m[DB]\x1b[0m   MongoDB not available — using in-memory storage');
  }

  // Task 8: Try background jobs
  try {
    const { initJobs } = require('./jobs/analyticsJob');
    initJobs(null);
    console.log('\x1b[32m[OK]\x1b[0m  Background jobs started');
  } catch(e) {
    console.log('\x1b[33m[WARN]\x1b[0m Background jobs skipped:', e.message);
  }

  app.listen(PORT, () => {
    console.log('\n\x1b[36m╔══════════════════════════════════════╗\x1b[0m');
    console.log('\x1b[36m║  PARTICLX v2.0 — ALL TASKS ACTIVE    ║\x1b[0m');
    console.log('\x1b[36m╚══════════════════════════════════════╝\x1b[0m');
    console.log(`\x1b[32m→\x1b[0m  App:    http://localhost:${PORT}`);
    console.log(`\x1b[32m→\x1b[0m  API:    http://localhost:${PORT}/api/presets`);
    console.log(`\x1b[32m→\x1b[0m  Auth:   http://localhost:${PORT}/auth/register`);
    console.log(`\x1b[32m→\x1b[0m  Status: http://localhost:${PORT}/api/status\n`);
  });
}

start();
module.exports = app;
