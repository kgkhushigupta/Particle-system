// ============================================================
//  routes/auth.js
//  Task 6: Login / Register / Logout — works WITH or WITHOUT MongoDB
// ============================================================

const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');

const JWT_SECRET  = process.env.JWT_SECRET  || 'particlx-secret-change-in-prod';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d';

// ── Try MongoDB models — fall back to in-memory ───────────────
let User     = null;
let bcrypt   = null;
let mongoose = null;

try { mongoose = require('mongoose'); } catch(e) {}
try { User    = require('../models/User'); } catch(e) {}
try { bcrypt  = require('bcryptjs'); } catch(e) {}

// In-memory user store (fallback when MongoDB not connected)
const memUsers = [];

function dbReady() {
  return mongoose && mongoose.connection.readyState === 1;
}

// ── Password validation helper ────────────────────────────────
function validatePassword(pwd) {
  const errors = [];
  if (!pwd || pwd.length < 8)       errors.push('at least 8 characters');
  if (!/[A-Z]/.test(pwd))           errors.push('one uppercase letter');
  if (!/[a-z]/.test(pwd))           errors.push('one lowercase letter');
  if (!/[0-9]/.test(pwd))           errors.push('one number');
  if (!/[^a-zA-Z0-9]/.test(pwd))   errors.push('one special character');
  return errors;
}

// ── POST /auth/register ──────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const errors = {};

    if (!username || username.trim().length < 3) errors.username = { msg: 'Username must be at least 3 characters.' };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = { msg: 'Valid email required.' };
    const pwdErrors = validatePassword(password);
    if (pwdErrors.length) errors.password = { msg: `Password needs: ${pwdErrors.join(', ')}.` };

    if (Object.keys(errors).length) return res.status(400).json({ success: false, errors });

    if (dbReady() && User && bcrypt) {
      // MongoDB path
      const existingEmail    = await User.findOne({ email: email.toLowerCase() });
      const existingUsername = await User.findOne({ username: username.trim() });
      if (existingEmail)    return res.status(409).json({ success: false, errors: { email:    { msg: 'Email already registered.' } } });
      if (existingUsername) return res.status(409).json({ success: false, errors: { username: { msg: 'Username already taken.' } } });

      const passwordHash = await bcrypt.hash(password, 12);
      const user = new User({ username: username.trim(), email: email.toLowerCase(), passwordHash });
      await user.save();

      const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
      res.cookie('token', token, { httpOnly: true, maxAge: 7*24*60*60*1000, sameSite: 'strict' });
      return res.status(201).json({ success: true, message: `Welcome, ${username}!`, user: { id: user._id, username: user.username, email: user.email }, token });
    } else {
      // In-memory fallback
      const existingEmail    = memUsers.find(u => u.email    === email.toLowerCase());
      const existingUsername = memUsers.find(u => u.username === username.trim());
      if (existingEmail)    return res.status(409).json({ success: false, errors: { email:    { msg: 'Email already registered.' } } });
      if (existingUsername) return res.status(409).json({ success: false, errors: { username: { msg: 'Username already taken.' } } });

      // Simple hash fallback (not for production!)
      const passwordHash = bcrypt ? await bcrypt.hash(password, 12) : Buffer.from(password).toString('base64');
      const user = { id: Date.now().toString(), username: username.trim(), email: email.toLowerCase(), passwordHash, createdAt: new Date().toISOString() };
      memUsers.push(user);

      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
      res.cookie('token', token, { httpOnly: true, maxAge: 7*24*60*60*1000, sameSite: 'strict' });
      return res.status(201).json({ success: true, message: `Welcome, ${username}! (in-memory mode)`, user: { id: user.id, username: user.username, email: user.email }, token });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── POST /auth/login ─────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, errors: { email: { msg: 'Email and password required.' } } });

    if (dbReady() && User && bcrypt) {
      // MongoDB path
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) return res.status(401).json({ success: false, errors: { email: { msg: 'No account found with this email.' } } });

      const match = await bcrypt.compare(password, user.passwordHash);
      if (!match)  return res.status(401).json({ success: false, errors: { password: { msg: 'Incorrect password.' } } });

      user.lastLogin = new Date();
      await user.save();

      const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
      res.cookie('token', token, { httpOnly: true, maxAge: 7*24*60*60*1000, sameSite: 'strict' });
      return res.json({ success: true, message: `Welcome back, ${user.username}!`, user: { id: user._id, username: user.username, email: user.email }, token });
    } else {
      // In-memory fallback
      const user = memUsers.find(u => u.email === email.toLowerCase());
      if (!user) return res.status(401).json({ success: false, errors: { email: { msg: 'No account found with this email.' } } });

      let match = false;
      if (bcrypt) {
        match = await bcrypt.compare(password, user.passwordHash);
      } else {
        match = Buffer.from(password).toString('base64') === user.passwordHash;
      }
      if (!match) return res.status(401).json({ success: false, errors: { password: { msg: 'Incorrect password.' } } });

      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
      res.cookie('token', token, { httpOnly: true, maxAge: 7*24*60*60*1000, sameSite: 'strict' });
      return res.json({ success: true, message: `Welcome back, ${user.username}!`, user: { id: user.id, username: user.username, email: user.email }, token });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── POST /auth/logout ────────────────────────────────────────
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out.' });
});

// ── GET /auth/me ─────────────────────────────────────────────
router.get('/me', (req, res) => {
  const header = req.headers['authorization'];
  const cookieToken = req.cookies?.token;
  const token = (header && header.startsWith('Bearer ') ? header.split(' ')[1] : null) || cookieToken;
  if (!token) return res.status(401).json({ success: false, error: 'Not authenticated.' });
  try {
    const user = jwt.verify(token, JWT_SECRET);
    res.json({ success: true, user });
  } catch(e) {
    res.status(401).json({ success: false, error: 'Invalid token.' });
  }
});

module.exports = router;
