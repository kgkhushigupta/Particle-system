// ============================================================
//  routes/index.js — EJS page render ONLY
//  All API routes moved to routes/api.js
//  All auth routes moved to routes/auth.js
// ============================================================

const express = require('express');
const router  = express.Router();

// In-memory fallback store (used when MongoDB is not connected)
const tempStorage = {
  presets:      [],
  interactions: [],
  users:        [],
};

// Expose tempStorage so routes/api.js can use it as fallback
module.exports.tempStorage = tempStorage;

// ── GET / — Render main EJS page ─────────────────────────────
router.get('/', (req, res) => {
  res.render('index', {
    title:        '3D Particle System',
    presets:      tempStorage.presets,
    interactions: tempStorage.interactions,
  });
});

module.exports = router;
module.exports.tempStorage = tempStorage;
