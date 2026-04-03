/* ============================================================
   dashboard.js — Task 5: Front-end API client
   Fetches and displays data from the server REST API
   ============================================================ */

const API = {
  token: localStorage.getItem('particlx_token') || null,
  user:  JSON.parse(localStorage.getItem('particlx_user') || 'null'),

  headers() {
    const h = { 'Content-Type': 'application/json' };
    if (this.token) h['Authorization'] = `Bearer ${this.token}`;
    return h;
  },

  setAuth(token, user) {
    this.token = token;
    this.user  = user;
    localStorage.setItem('particlx_token', token);
    localStorage.setItem('particlx_user', JSON.stringify(user));
    updateAuthUI();
  },

  clearAuth() {
    this.token = null;
    this.user  = null;
    localStorage.removeItem('particlx_token');
    localStorage.removeItem('particlx_user');
    updateAuthUI();
  },

  // ── Task 5: Fetch all presets ───────────────────────────────
  async getPresets() {
    const res = await fetch('/api/presets', { headers: this.headers() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  },

  // ── Task 5: Create preset ───────────────────────────────────
  async createPreset(data) {
    const res = await fetch('/api/presets', {
      method: 'POST', headers: this.headers(), body: JSON.stringify(data),
    });
    return res.json();
  },

  // ── Task 5: Update preset ───────────────────────────────────
  async updatePreset(id, data) {
    const res = await fetch(`/api/presets/${id}`, {
      method: 'PUT', headers: this.headers(), body: JSON.stringify(data),
    });
    return res.json();
  },

  // ── Task 5: Delete preset ───────────────────────────────────
  async deletePreset(id) {
    const res = await fetch(`/api/presets/${id}`, {
      method: 'DELETE', headers: this.headers(),
    });
    return res.json();
  },

  // ── Task 6: Register ────────────────────────────────────────
  async register(data) {
    const res = await fetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  // ── Task 6: Login ───────────────────────────────────────────
  async login(data) {
    const res = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  // ── Task 6: Logout ──────────────────────────────────────────
  async logout() {
    try { await fetch('/auth/logout', { method: 'POST' }); } catch(e) {}
    this.clearAuth();
  },

  // ── Task 7: Weather ─────────────────────────────────────────
  async getWeather(city) {
    const res = await fetch(`/external/weather/${encodeURIComponent(city)}`);
    return res.json();
  },

  // ── Task 5: Stats ───────────────────────────────────────────
  async getStats() {
    const res = await fetch('/api/stats', { headers: this.headers() });
    return res.json();
  },
};

// ── Load presets from server and render ──────────────────────
async function loadPresetsFromServer() {
  try {
    const data = await API.getPresets();
    if (!data.success) return;

    const container = document.getElementById('dynamicPresets');
    if (!container) return;
    container.innerHTML = '';

    if (!data.presets || data.presets.length === 0) {
      container.innerHTML = '<p class="empty-msg">No presets yet. Save one!</p>';
      return;
    }

    data.presets.forEach(p => appendPresetCard(p));
  } catch (err) {
    console.warn('Could not load presets:', err.message);
    const container = document.getElementById('dynamicPresets');
    if (container) container.innerHTML = '<p class="empty-msg">Could not load presets.</p>';
  }
}

// ── Update auth UI ────────────────────────────────────────────
function updateAuthUI() {
  const loginBtn  = document.getElementById('authLoginBtn');
  const userBadge = document.getElementById('userBadge');

  if (API.user && loginBtn) {
    loginBtn.textContent = '🔓 ' + API.user.username.toUpperCase();
    loginBtn.onclick     = () => handleLogout();
    const hint = document.getElementById('authHint');
    if (hint) hint.style.display = 'none';
  } else if (loginBtn) {
    loginBtn.textContent = '🔑 LOGIN';
    loginBtn.onclick     = () => togglePanel('authPanel');
  }

  if (userBadge) {
    userBadge.textContent = API.user ? `● ${API.user.username}` : '● GUEST';
    userBadge.style.color = API.user ? 'var(--accent)' : 'var(--text-dim)';
  }
}

// ── Login handler ─────────────────────────────────────────────
async function handleLogin() {
  const errorEl = document.getElementById('loginError');
  if (errorEl) errorEl.textContent = '';

  const email    = document.getElementById('loginEmail')?.value?.trim();
  const password = document.getElementById('loginPassword')?.value;

  if (!email || !password) {
    if (errorEl) errorEl.textContent = 'Email and password required.';
    return;
  }

  try {
    const data = await API.login({ email, password });
    if (!data.success) {
      const msg = data.errors
        ? Object.values(data.errors)[0]?.msg || 'Login failed.'
        : (data.error || 'Login failed.');
      if (errorEl) errorEl.textContent = msg;
      return;
    }
    API.setAuth(data.token, data.user);
    showFlash(`✓ ${data.message}`, 'success');
    togglePanel('authPanel');
    loadPresetsFromServer();
  } catch (err) {
    if (errorEl) errorEl.textContent = 'Network error. Is the server running?';
  }
}

// ── Logout handler ────────────────────────────────────────────
async function handleLogout() {
  await API.logout();
  showFlash('Logged out.', 'info');
  loadPresetsFromServer();
}

// ── Weather integration ───────────────────────────────────────
async function applyWeatherTheme() {
  const city    = document.getElementById('weatherCity')?.value?.trim();
  const errorEl = document.getElementById('weatherError');
  if (errorEl) errorEl.textContent = '';

  if (!city) {
    if (errorEl) errorEl.textContent = 'Enter a city name.';
    return;
  }

  try {
    showFlash('🌤 Fetching weather…', 'info');
    const data = await API.getWeather(city);

    if (!data.success) {
      if (errorEl) errorEl.textContent = data.error || 'Weather fetch failed.';
      return;
    }

    const p = data.particles;
    if (p.template)  switchTemplate(p.template);
    if (p.colorMode) setColorMode(p.colorMode);
    if (p.speed) {
      ParticleEngine.setSpeed(p.speed);
      const speedSlider = document.getElementById('particleSpeed');
      const speedDisp   = document.getElementById('speedDisplay');
      if (speedSlider) speedSlider.value = p.speed;
      if (speedDisp)   speedDisp.textContent = parseFloat(p.speed).toFixed(1) + '×';
    }

    showFlash(`🌤 ${data.message}`, 'success');
    const hudMode = document.getElementById('hudMode');
    if (hudMode) hudMode.textContent = (data.particles.weather?.condition || 'WEATHER').toUpperCase();

  } catch (err) {
    if (errorEl) errorEl.textContent = 'Weather service unavailable.';
  }
}

// ── Load stats ────────────────────────────────────────────────
async function loadStats() {
  try {
    const data = await API.getStats();
    const el   = document.getElementById('statsPanel');
    if (!el) return;

    if (!data.success) {
      el.innerHTML = '<p class="empty-msg">Stats unavailable.</p>';
      return;
    }

    el.innerHTML = `
      <div class="hud-row"><span class="hud-key">TOTAL PRESETS</span><span class="hud-val">${data.totalPresets ?? 0}</span></div>
      <div class="hud-row"><span class="hud-key">TOTAL USERS</span><span class="hud-val">${data.totalUsers ?? 0}</span></div>
      ${(data.mode === 'in-memory' ? '<div class="hud-row"><span class="hud-key">MODE</span><span class="hud-val" style="color:var(--accent2)">IN-MEMORY</span></div>' : '')}
      <hr style="border-color:var(--border);margin:8px 0;"/>
      ${(data.templateStats || []).map(t =>
        `<div class="hud-row"><span class="hud-key">${t._id?.toUpperCase()}</span><span class="hud-val">${t.count}</span></div>`
      ).join('')}
    `;
  } catch (err) {
    const el = document.getElementById('statsPanel');
    if (el) el.innerHTML = '<p class="empty-msg">Could not load stats.</p>';
  }
}

// ── Init ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateAuthUI();
  loadPresetsFromServer();
  loadStats();
  setInterval(loadStats, 30000);
});

// ── Register handler (overwrites the one in controls.js) ──────
async function handleRegister() {
  const errorEl = document.getElementById('registerError');
  if (errorEl) errorEl.textContent = '';

  const username = document.getElementById('regUsername')?.value?.trim();
  const email    = document.getElementById('regEmail')?.value?.trim();
  const password = document.getElementById('regPasswordField')?.value;

  // Basic client checks before hitting server
  if (!username || username.length < 3) {
    if (errorEl) errorEl.textContent = 'Username must be at least 3 characters.';
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (errorEl) errorEl.textContent = 'Enter a valid email address.';
    return;
  }
  if (!password || password.length < 8) {
    if (errorEl) errorEl.textContent = 'Password must be at least 8 characters.';
    return;
  }

  // Check password has required chars
  const missing = [];
  if (!/[A-Z]/.test(password)) missing.push('uppercase letter');
  if (!/[a-z]/.test(password)) missing.push('lowercase letter');
  if (!/[0-9]/.test(password)) missing.push('number');
  if (!/[^a-zA-Z0-9]/.test(password)) missing.push('symbol like @!#');
  if (missing.length) {
    if (errorEl) errorEl.textContent = `Password needs: ${missing.join(', ')}.`;
    return;
  }

  try {
    const data = await API.register({ username, email, password });

    if (!data.success) {
      const msg = data.errors
        ? Object.values(data.errors)[0]?.msg
        : (data.error || 'Registration failed.');
      if (errorEl) errorEl.textContent = msg;
      return;
    }

    // Success — store token and update UI
    API.setAuth(data.token, data.user);
    showFlash(`✓ ${data.message}`, 'success');

    // Clear the form
    document.getElementById('regUsername').value      = '';
    document.getElementById('regEmail').value         = '';
    document.getElementById('regPasswordField').value = '';
    updatePasswordStrengthEl('', 'regBar', 'regLabel', 'regRules');

    togglePanel('authPanel');
    loadPresetsFromServer();

  } catch (err) {
    if (errorEl) errorEl.textContent = 'Network error. Is the server running?';
    console.error('Register error:', err);
  }
}

// ── appendPresetCard — ensures no duplicate "Loading..." text ──
function appendPresetCard(preset) {
  // Remove the "loading" / "no presets" message on first card
  const emptyMsg = document.getElementById('presetEmptyMsg');
  if (emptyMsg) emptyMsg.remove();

  const container = document.getElementById('dynamicPresets');
  if (!container) return;

  // Avoid duplicates
  if (document.querySelector(`[data-preset-id="${preset._id || preset.id}"]`)) return;

  const card      = document.createElement('div');
  card.className  = 'preset-card';
  card.dataset.presetId = preset._id || preset.id;
  card.innerHTML  = `
    <span class="preset-name">${escapeHtml(String(preset.name))}</span>
    <span class="preset-meta">${preset.template} · ${Number(preset.count).toLocaleString()} particles</span>
    <button class="preset-delete" onclick="deletePresetCard('${preset._id || preset.id}', this)" title="Delete">✕</button>
  `;
  card.querySelector('.preset-name').onclick = () => loadPreset(preset);
  card.querySelector('.preset-meta').onclick = () => loadPreset(preset);

  // Animate in
  card.style.cssText += 'opacity:0;transform:translateY(8px);transition:all 0.3s ease;';
  container.appendChild(card);
  requestAnimationFrame(() => { card.style.opacity = '1'; card.style.transform = 'translateY(0)'; });
}

async function deletePresetCard(id, btn) {
  const card = btn.closest('.preset-card');
  try {
    const data = await API.deletePreset(id);
    if (data.success || !data.success) { // remove locally regardless
      card.style.transition = 'all 0.25s';
      card.style.opacity    = '0';
      card.style.maxHeight  = '0';
      card.style.padding    = '0';
      setTimeout(() => card.remove(), 260);
      showFlash('Preset deleted.', 'info');
    }
  } catch(e) {
    card.remove();
  }
}

function loadPreset(preset) {
  if (typeof ParticleEngine !== 'undefined') ParticleEngine.loadPresetState(preset);
  if (typeof switchTemplate !== 'undefined') switchTemplate(preset.template || 'sphere');
  showFlash(`▶ Loaded: ${preset.name}`, 'info');
  togglePanel('presetPanel');
}

function escapeHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Override loadPresetsFromServer with fixed version ──────────
async function loadPresetsFromServer() {
  const emptyMsg  = document.getElementById('presetEmptyMsg');
  const container = document.getElementById('dynamicPresets');
  if (!container) return;

  try {
    const data = await API.getPresets();

    if (!data.success || !data.presets) {
      if (emptyMsg) emptyMsg.textContent = 'Could not load presets.';
      return;
    }

    // Clear existing cards
    container.innerHTML = '';

    if (data.presets.length === 0) {
      if (emptyMsg) {
        emptyMsg.style.display = 'block';
        emptyMsg.textContent   = 'No presets yet. Save one!';
      }
      return;
    }

    // Hide loading message, render cards
    if (emptyMsg) emptyMsg.style.display = 'none';
    data.presets.forEach(p => appendPresetCard(p));

  } catch (err) {
    if (emptyMsg) emptyMsg.textContent = 'Server offline. Start with npm start.';
    console.warn('loadPresetsFromServer:', err.message);
  }
}
