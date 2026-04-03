// ============================================================
//  routes/api.js
//  Task 5: RESTful CRUD API — works WITH or WITHOUT MongoDB
//  Task 6: Protected routes via JWT auth middleware
//  Task 7: Rate limiting + error handling
//  Task 8: Cache middleware on GET routes
// ============================================================

const express = require('express');
const router  = express.Router();

// ── Try to load MongoDB-dependent modules safely ─────────────
let Preset = null;
let User   = null;
let mongoose = null;

try {
  mongoose = require('mongoose');
  Preset   = require('../models/Preset');
  User     = require('../models/User');
} catch(e) {}

// ── In-memory fallback store ──────────────────────────────────
const memStore = {
  presets:      [],
  users:        [],
  interactions: [],
};

// ── Check if MongoDB is live ──────────────────────────────────
function dbReady() {
  return mongoose && mongoose.connection.readyState === 1;
}

// ── Try to load optional middleware safely ────────────────────
let cacheMiddleware = (s) => (req, res, next) => next();
let authMiddleware  = (req, res, next) => {
  // Fallback auth: accept Bearer token from header
  const header = req.headers['authorization'];
  if (header && header.startsWith('Bearer ')) {
    const token = header.split(' ')[1];
    try {
      const jwt = require('jsonwebtoken');
      const secret = process.env.JWT_SECRET || 'particlx-secret-change-in-prod';
      req.user = jwt.verify(token, secret);
    } catch(e) {
      return res.status(401).json({ success: false, error: 'Invalid token.' });
    }
  } else {
    return res.status(401).json({ success: false, error: 'Authentication required. Please log in.', code: 'AUTH_REQUIRED' });
  }
  next();
};

try { cacheMiddleware = require('../middleware/cache'); } catch(e) {}
try { authMiddleware  = require('../middleware/auth');  } catch(e) {}

// ── Validators ────────────────────────────────────────────────
function validatePresetData(data) {
  const errors = {};
  if (!data.name || data.name.trim().length < 2) errors.name = { msg: 'Name must be at least 2 characters.' };
  else if (data.name.trim().length > 30)          errors.name = { msg: 'Name must be 30 characters or fewer.' };
  else if (!/^[a-zA-Z0-9 _\-]+$/.test(data.name.trim())) errors.name = { msg: 'Name: letters, numbers, spaces, - _ only.' };

  const validTemplates = ['sphere','saturn','web','people','dna','galaxy'];
  if (!data.template) errors.template = { msg: 'Template is required.' };
  else if (!validTemplates.includes(data.template)) errors.template = { msg: 'Invalid template.' };

  const count = parseInt(data.count, 10);
  if (isNaN(count) || count < 100)  errors.count = { msg: 'Minimum count is 100.' };
  else if (count > 50000)           errors.count = { msg: 'Maximum count is 50,000.' };

  return { valid: Object.keys(errors).length === 0, errors };
}

// ════════════════════════════════════════════════════════════
//  TASK 5: CRUD ENDPOINTS
// ════════════════════════════════════════════════════════════

// ── GET /api/presets ─────────────────────────────────────────
router.get('/presets', cacheMiddleware(30), async (req, res) => {
  try {
    let presets;
    if (dbReady()) {
      const { template, sort = 'createdAt', order = 'desc', limit = 20, page = 1 } = req.query;
      const filter  = template ? { template } : {};
      const sortObj = { [sort]: order === 'asc' ? 1 : -1 };
      const skip    = (parseInt(page) - 1) * parseInt(limit);
      presets = await Preset.find(filter).sort(sortObj).skip(skip).limit(parseInt(limit));
      const total = await Preset.countDocuments(filter);
      return res.json({ success: true, presets, pagination: { total, page: parseInt(page), limit: parseInt(limit) } });
    } else {
      // In-memory fallback
      presets = memStore.presets;
      return res.json({ success: true, presets, pagination: { total: presets.length, page: 1, limit: 20 } });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/presets/:id ──────────────────────────────────────
router.get('/presets/:id', async (req, res) => {
  try {
    if (dbReady()) {
      const preset = await Preset.findById(req.params.id);
      if (!preset) return res.status(404).json({ success: false, error: 'Preset not found.' });
      return res.json({ success: true, preset });
    } else {
      const preset = memStore.presets.find(p => String(p.id) === req.params.id);
      if (!preset) return res.status(404).json({ success: false, error: 'Preset not found.' });
      return res.json({ success: true, preset });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── POST /api/presets — Create (auth required) ───────────────
router.post('/presets', authMiddleware, async (req, res) => {
  const { valid, errors } = validatePresetData(req.body);
  if (!valid) return res.status(400).json({ success: false, errors });

  try {
    if (dbReady()) {
      const exists = await Preset.findOne({ name: req.body.name.trim(), userId: req.user.id });
      if (exists) return res.status(409).json({ success: false, errors: { name: { msg: 'Preset name already exists.' } } });
      const preset = new Preset({
        name:      req.body.name.trim(),
        template:  req.body.template,
        color:     req.body.color     || '#00ffcc',
        speed:     parseFloat(req.body.speed) || 1.0,
        count:     parseInt(req.body.count, 10),
        colorMode: req.body.colorMode || 'rainbow',
        userId:    req.user.id,
      });
      await preset.save();
      return res.status(201).json({ success: true, preset });
    } else {
      // In-memory fallback
      const duplicate = memStore.presets.find(
        p => p.name.toLowerCase() === req.body.name.trim().toLowerCase()
      );
      if (duplicate) return res.status(409).json({ success: false, errors: { name: { msg: 'Preset name already exists.' } } });

      const preset = {
        id:        Date.now(),
        name:      req.body.name.trim(),
        template:  req.body.template,
        color:     req.body.color     || '#00ffcc',
        speed:     parseFloat(req.body.speed) || 1.0,
        count:     parseInt(req.body.count, 10),
        colorMode: req.body.colorMode || 'rainbow',
        userId:    req.user?.id || 'guest',
        createdAt: new Date().toISOString(),
      };
      memStore.presets.push(preset);
      return res.status(201).json({ success: true, preset });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── PUT /api/presets/:id — Update (auth required) ────────────
router.put('/presets/:id', authMiddleware, async (req, res) => {
  try {
    if (dbReady()) {
      const preset = await Preset.findOne({ _id: req.params.id, userId: req.user.id });
      if (!preset) return res.status(404).json({ success: false, error: 'Preset not found or not yours.' });
      const allowed = ['name','template','color','speed','count','colorMode'];
      allowed.forEach(k => { if (req.body[k] !== undefined) preset[k] = req.body[k]; });
      await preset.save();
      return res.json({ success: true, preset });
    } else {
      const idx = memStore.presets.findIndex(p => String(p.id) === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'Preset not found.' });
      memStore.presets[idx] = { ...memStore.presets[idx], ...req.body };
      return res.json({ success: true, preset: memStore.presets[idx] });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── DELETE /api/presets/:id — Delete (auth required) ─────────
router.delete('/presets/:id', authMiddleware, async (req, res) => {
  try {
    if (dbReady()) {
      const preset = await Preset.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
      if (!preset) return res.status(404).json({ success: false, error: 'Preset not found.' });
      return res.json({ success: true, message: `"${preset.name}" deleted.` });
    } else {
      const idx = memStore.presets.findIndex(p => String(p.id) === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'Preset not found.' });
      const [removed] = memStore.presets.splice(idx, 1);
      return res.json({ success: true, message: `"${removed.name}" deleted.` });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/stats ────────────────────────────────────────────
router.get('/stats', cacheMiddleware(60), async (req, res) => {
  try {
    if (dbReady()) {
      const [templateStats, totalPresets, totalUsers] = await Promise.all([
        Preset.aggregate([{ $group: { _id: '$template', count: { $sum: 1 } } }]),
        Preset.countDocuments(),
        User.countDocuments(),
      ]);
      return res.json({ success: true, templateStats, totalPresets, totalUsers });
    } else {
      // In-memory fallback stats
      const templateStats = Object.entries(
        memStore.presets.reduce((acc, p) => { acc[p.template] = (acc[p.template] || 0) + 1; return acc; }, {})
      ).map(([_id, count]) => ({ _id, count }));
      return res.json({
        success: true,
        templateStats,
        totalPresets: memStore.presets.length,
        totalUsers:   memStore.users.length,
        mode:         'in-memory',
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── POST /api/interaction — Log gesture ──────────────────────
router.post('/interaction', (req, res) => {
  const { gesture, timestamp } = req.body;
  if (!gesture) return res.status(400).json({ success: false, error: 'Gesture required.' });
  const log = { id: Date.now(), gesture: gesture.trim(), timestamp: timestamp || Date.now() };
  memStore.interactions.push(log);
  if (memStore.interactions.length > 100) memStore.interactions.shift();
  res.json({ success: true, log });
});

module.exports = router;
