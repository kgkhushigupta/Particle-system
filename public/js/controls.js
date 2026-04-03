/* ============================================================
   controls.js
   Task 2: Client-side validation + server-side validation sync
   Task 4: Complex form validation + dynamic DOM + client-side routing
   ============================================================ */

// ══════════════════════════════════════════════════════════════
//  TASK 4 — Client-Side Hash Router
//  Enables panel navigation via URL hash (#controls, #presets)
// ══════════════════════════════════════════════════════════════
const Router = {
  routes: {
    '#controls': () => openPanel('controlPanel'),
    '#presets':  () => openPanel('presetPanel'),
    '#home':     () => closeAllPanels(),
    '':          () => closeAllPanels(),
  },

  init() {
    // Handle back/forward + direct URL hash
    window.addEventListener('hashchange', () => this.resolve());
    // Resolve on page load
    this.resolve();
  },

  navigate(hash) {
    window.location.hash = hash;   // triggers hashchange automatically
  },

  resolve() {
    const hash    = window.location.hash || '';
    const handler = this.routes[hash];
    if (handler) handler();
    // Update nav buttons to reflect active route
    document.querySelectorAll('[data-route]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.route === hash);
    });
  },
};

// ── Panel helpers ─────────────────────────────────────────────
function openPanel(id) {
  document.querySelectorAll('.side-panel').forEach(p => p.classList.remove('open'));
  document.getElementById(id)?.classList.add('open');
}
function closeAllPanels() {
  document.querySelectorAll('.side-panel').forEach(p => p.classList.remove('open'));
}

// Keep old togglePanel for button onclick compatibility
function togglePanel(id) {
  const panel   = document.getElementById(id);
  const isOpen  = panel.classList.contains('open');
  closeAllPanels();
  if (!isOpen) {
    panel.classList.add('open');
    // Sync URL hash with panel state (Task 4: client-side routing)
    const hashMap = { controlPanel: '#controls', presetPanel: '#presets' };
    history.replaceState(null, '', hashMap[id] || '#home');
  } else {
    history.replaceState(null, '', '#home');
  }
}

// ── Template Switch ──────────────────────────────────────────
function switchTemplate(name) {
  document.querySelectorAll('.tmpl-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.template === name);
  });
  ParticleEngine.setTemplate(name);
}

// ── Sliders ───────────────────────────────────────────────────
function updateParticleCount(val) {
  document.getElementById('countDisplay').textContent = parseInt(val).toLocaleString();
  clearTimeout(updateParticleCount._t);
  updateParticleCount._t = setTimeout(() => ParticleEngine.setCount(val), 300);
}
function updateSpeed(val) {
  document.getElementById('speedDisplay').textContent = parseFloat(val).toFixed(1) + '×';
  ParticleEngine.setSpeed(val);
}
function updateSize(val) {
  document.getElementById('sizeDisplay').textContent = parseFloat(val).toFixed(1) + 'px';
  ParticleEngine.setSize(val);
}

// ── Color Mode ────────────────────────────────────────────────
function setColorMode(mode) {
  document.querySelectorAll('.mode-btn').forEach(b => {
    b.classList.toggle('active', b.textContent.toLowerCase().includes(mode));
  });
  ParticleEngine.setColorMode(mode);
}
function setCustomColor(hex) {
  ParticleEngine.setCustomColor(hex);
  ParticleEngine.setColorMode('mono');
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
}

// ── Actions ──────────────────────────────────────────────────
function triggerExplosion() { ParticleEngine.triggerExplosion(); }
function triggerCollapse()  { ParticleEngine.triggerCollapse();  }
function resetParticles()   { ParticleEngine.resetParticles();   }

// ══════════════════════════════════════════════════════════════
//  TASK 4 — Password Strength Validator (real-time DOM update)
// ══════════════════════════════════════════════════════════════
function checkPasswordStrength(pwd) {
  const rules = [
    { test: pwd.length >= 8,          label: '8+ chars' },
    { test: /[A-Z]/.test(pwd),        label: 'Uppercase' },
    { test: /[a-z]/.test(pwd),        label: 'Lowercase' },
    { test: /[0-9]/.test(pwd),        label: 'Number' },
    { test: /[^a-zA-Z0-9]/.test(pwd), label: 'Symbol' },
  ];
  const passed = rules.filter(r => r.test).length;
  const levels = ['', 'WEAK', 'FAIR', 'GOOD', 'STRONG', 'VERY STRONG'];
  const colors = ['', '#ff3060', '#ff8c00', '#ffd700', '#00e676', '#00ffc8'];
  return { rules, passed, label: levels[passed] || '', color: colors[passed] || '' };
}

// Call this from the password input's oninput event
function updatePasswordStrength(val) {
  const result  = checkPasswordStrength(val);
  const bar     = document.getElementById('pwdStrengthBar');
  const label   = document.getElementById('pwdStrengthLabel');
  const rules   = document.getElementById('pwdRules');
  if (!bar) return;

  // Animate the strength bar (Task 4: dynamic DOM)
  bar.style.width      = `${(result.passed / 5) * 100}%`;
  bar.style.background = result.color;
  label.textContent    = result.label;
  label.style.color    = result.color;

  // Show which rules are met
  if (rules) {
    rules.innerHTML = result.rules.map(r =>
      `<span style="color:${r.test ? '#00ffc8' : '#4a7a9b'};margin-right:8px;font-size:10px;">
        ${r.test ? '✓' : '○'} ${r.label}
      </span>`
    ).join('');
  }
}

// ══════════════════════════════════════════════════════════════
//  TASK 2 — Client-Side Form Validation
// ══════════════════════════════════════════════════════════════
function validatePresetForm() {
  const name   = document.getElementById('presetName').value.trim();
  const count  = parseInt(document.getElementById('presetCount').value, 10);
  const errors = {};

  if (!name)                               errors.name  = 'Name is required.';
  else if (name.length < 2)               errors.name  = 'Name must be at least 2 characters.';
  else if (name.length > 30)              errors.name  = 'Name must be under 30 characters.';
  else if (!/^[a-zA-Z0-9 _\-]+$/.test(name)) errors.name = 'Only letters, numbers, spaces, - and _ allowed.';

  if (isNaN(count))                        errors.count = 'Count must be a number.';
  else if (count < 100)                    errors.count = 'Minimum is 100.';
  else if (count > 50000)                  errors.count = 'Maximum is 50,000.';

  return errors;
}

async function savePreset() {
  const errorEl = document.getElementById('presetError');
  errorEl.textContent = '';

  // Client-side check first (Task 2)
  const clientErrors = validatePresetForm();
  if (Object.keys(clientErrors).length) {
    errorEl.textContent = Object.values(clientErrors)[0];
    shakeElement('presetError');
    return;
  }

  const s       = ParticleEngine.getState();
  const payload = {
    name:      document.getElementById('presetName').value.trim(),
    template:  s.template,
    color:     document.getElementById('customColor').value,
    speed:     s.speed,
    count:     parseInt(document.getElementById('presetCount').value, 10),
    colorMode: s.colorMode,
  };

  try {
    // POST to server — Task 1 endpoint, Task 2 server validation runs there
    const res  = await fetch('/api/preset', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });
    const data = await res.json();

    if (!data.success) {
      // Show server-side validation errors (Task 2 requirement)
      const msg = typeof data.errors === 'object'
        ? Object.values(data.errors)[0]
        : (data.errors?.[0] || 'Server error.');
      errorEl.textContent = msg;
      return;
    }

    // Task 4: Dynamically update DOM without page reload
    appendPresetCard(data.preset);
    document.getElementById('presetName').value  = '';
    document.getElementById('presetCount').value = '5000';
    showFlash(`✓ Preset saved! (${data.totalStored} total on server)`, 'success');

    // Log interaction
    await fetch('/api/interaction', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ gesture: 'preset-saved', timestamp: Date.now() }),
    });

  } catch (err) {
    errorEl.textContent = 'Network error. Is the server running?';
  }
}

// Task 4: Dynamically inject preset card into DOM
function appendPresetCard(preset) {
  const container = document.getElementById('dynamicPresets');
  const card      = document.createElement('div');
  card.className  = 'preset-card';
  card.dataset.id = preset.id;
  card.innerHTML  = `
    <span class="preset-name">${escapeHtml(preset.name)}</span>
    <span class="preset-meta">${preset.template} · ${preset.count.toLocaleString()} particles</span>
    <button class="preset-delete" onclick="deletePreset(${preset.id}, this)" title="Delete">✕</button>
  `;
  card.querySelector('.preset-name').onclick = () => loadPreset(preset);
  card.querySelector('.preset-meta').onclick = () => loadPreset(preset);
  // Animate in (Task 4: DOM manipulation)
  card.style.cssText = 'opacity:0;transform:translateY(10px);transition:all 0.35s ease;';
  container.appendChild(card);
  requestAnimationFrame(() => { card.style.opacity = '1'; card.style.transform = 'translateY(0)'; });

  document.getElementById('presetPanel').classList.add('open');
  document.getElementById('controlPanel').classList.remove('open');
  history.replaceState(null, '', '#presets');
}

function loadPreset(preset) {
  ParticleEngine.loadPresetState(preset);
  if (preset.count) {
    document.getElementById('particleCount').value = preset.count;
    document.getElementById('countDisplay').textContent = preset.count.toLocaleString();
  }
  if (preset.speed) {
    document.getElementById('particleSpeed').value = preset.speed;
    document.getElementById('speedDisplay').textContent = preset.speed.toFixed(1) + '×';
  }
  switchTemplate(preset.template || 'sphere');
  showFlash(`▶ Loaded: ${preset.name}`, 'info');
  togglePanel('presetPanel');
}

async function deletePreset(id, btn) {
  const card = btn.closest('.preset-card');
  try {
    const res = await fetch(`/api/preset/${id}`, { method: 'DELETE' });
    if (res.ok) {
      card.style.transition = 'all 0.3s ease';
      card.style.opacity    = '0';
      card.style.height     = '0';
      card.style.padding    = '0';
      setTimeout(() => card.remove(), 310);
    }
  } catch (_) {
    card.remove(); // remove locally if server offline
  }
}

// ── Register User (Task 2: server-side validation demo) ───────
async function registerUser() {
  const errorEl = document.getElementById('regError');
  errorEl.textContent = '';

  const payload = {
    username: document.getElementById('regUsername').value.trim(),
    email:    document.getElementById('regEmail').value.trim(),
    password: document.getElementById('regPassword').value,
  };

  // Client-side password strength check (Task 4)
  const strength = checkPasswordStrength(payload.password);
  if (strength.passed < 3) {
    errorEl.textContent = 'Password too weak. Meet at least 3 requirements.';
    shakeElement('regError');
    return;
  }

  try {
    const res  = await fetch('/api/register', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });
    const data = await res.json();

    if (!data.success) {
      // Show server-side field errors (Task 2: server validation)
      const msg = typeof data.errors === 'object'
        ? Object.values(data.errors)[0]
        : 'Registration failed.';
      errorEl.textContent = msg;
      return;
    }

    // Task 4: Dynamic DOM update on success
    document.getElementById('regUsername').value = '';
    document.getElementById('regEmail').value    = '';
    document.getElementById('regPassword').value = '';
    updatePasswordStrength('');
    showFlash(`✓ ${data.message}`, 'success');

  } catch (err) {
    errorEl.textContent = 'Network error. Is the server running?';
  }
}

// ── Utilities ─────────────────────────────────────────────────
function shakeElement(id) {
  const el = document.getElementById(id);
  el.style.animation = 'none'; void el.offsetWidth;
  el.style.animation = 'shake 0.3s ease';
  setTimeout(() => el.style.animation = '', 300);
}

function showFlash(msg, type) {
  let f = document.getElementById('flashMsg');
  if (!f) {
    f = document.createElement('div'); f.id = 'flashMsg';
    f.style.cssText = `position:fixed;bottom:90px;left:50%;transform:translateX(-50%);
      font-family:'Orbitron',monospace;font-size:10px;letter-spacing:2px;
      padding:8px 20px;border-radius:3px;z-index:999;transition:opacity 0.4s;pointer-events:none;`;
    document.body.appendChild(f);
  }
  const isSuccess = type === 'success';
  f.textContent        = msg;
  f.style.background   = isSuccess ? 'rgba(0,255,200,0.15)' : 'rgba(0,150,255,0.15)';
  f.style.border       = `1px solid ${isSuccess ? '#00ffc8' : '#0096ff'}`;
  f.style.color        = isSuccess ? '#00ffc8' : '#0096ff';
  f.style.opacity      = '1';
  clearTimeout(showFlash._t);
  showFlash._t = setTimeout(() => { f.style.opacity = '0'; }, 3000);
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Add CSS for shake + delete button
const _style = document.createElement('style');
_style.textContent = `
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.preset-delete{background:transparent;border:none;color:var(--text-dim,#4a7a9b);cursor:pointer;font-size:10px;
  position:absolute;top:8px;right:10px;transition:color 0.2s;}
.preset-delete:hover{color:#ff3060;}
.preset-card{position:relative;}
`;
document.head.appendChild(_style);

// ── Template Switch ──────────────────────────────────────────
function switchTemplate(name) {
  // Update active button (Task 4: DOM manipulation)
  document.querySelectorAll('.tmpl-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.template === name);
  });
  ParticleEngine.setTemplate(name);
}

// ── Particle Count Slider ─────────────────────────────────────
function updateParticleCount(val) {
  document.getElementById('countDisplay').textContent = parseInt(val).toLocaleString();
  // Debounce expensive rebuild
  clearTimeout(updateParticleCount._t);
  updateParticleCount._t = setTimeout(() => ParticleEngine.setCount(val), 300);
}

// ── Speed Slider ──────────────────────────────────────────────
function updateSpeed(val) {
  document.getElementById('speedDisplay').textContent = parseFloat(val).toFixed(1) + '×';
  ParticleEngine.setSpeed(val);
}

// ── Size Slider ───────────────────────────────────────────────
function updateSize(val) {
  document.getElementById('sizeDisplay').textContent = parseFloat(val).toFixed(1) + 'px';
  ParticleEngine.setSize(val);
}

// ── Color Mode ────────────────────────────────────────────────
function setColorMode(mode) {
  document.querySelectorAll('.mode-btn').forEach(b => {
    b.classList.toggle('active', b.textContent.toLowerCase().includes(mode));
  });
  ParticleEngine.setColorMode(mode);
}

function setCustomColor(hex) {
  ParticleEngine.setCustomColor(hex);
  ParticleEngine.setColorMode('mono');
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
}

// ── Actions ──────────────────────────────────────────────────
function triggerExplosion() { ParticleEngine.triggerExplosion(); }
function triggerCollapse()  { ParticleEngine.triggerCollapse();  }
function resetParticles()   { ParticleEngine.resetParticles();   }

// ══════════════════════════════════════════════════════════════
//  TASK 2 + 4 — Form Validation (client-side)
// ══════════════════════════════════════════════════════════════
function validatePresetForm() {
  const name    = document.getElementById('presetName').value.trim();
  const count   = parseInt(document.getElementById('presetCount').value, 10);
  const errors  = [];

  // Name validation (Task 4: complex rules)
  if (!name)                          errors.push('Name is required.');
  else if (name.length < 2)           errors.push('Name must be at least 2 characters.');
  else if (name.length > 30)          errors.push('Name must be under 30 characters.');
  else if (!/^[a-zA-Z0-9 _-]+$/.test(name))
                                      errors.push('Name: only letters, numbers, spaces, - and _ allowed.');

  // Count validation
  if (isNaN(count))                   errors.push('Particle count must be a number.');
  else if (count < 100)               errors.push('Minimum count is 100.');
  else if (count > 50000)             errors.push('Maximum count is 50,000.');

  return errors;
}

async function savePreset() {
  const errorEl = document.getElementById('presetError');
  errorEl.textContent = '';

  // Client-side validation first (Task 2)
  const errors = validatePresetForm();
  if (errors.length) {
    errorEl.textContent = errors[0];
    shakeElement('presetError');
    return;
  }

  const s = ParticleEngine.getState();
  const payload = {
    name:      document.getElementById('presetName').value.trim(),
    template:  s.template,
    color:     document.getElementById('customColor').value,
    speed:     s.speed,
    count:     parseInt(document.getElementById('presetCount').value, 10),
    colorMode: s.colorMode,
  };

  try {
    // POST to server (Task 1: server endpoint)
    const res  = await fetch('/api/preset', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });
    const data = await res.json();

    if (!data.success) {
      errorEl.textContent = data.errors ? data.errors[0] : 'Server error.';
      return;
    }

    // Task 4: Dynamically update DOM (no page reload)
    appendPresetCard(data.preset);
    document.getElementById('presetName').value  = '';
    document.getElementById('presetCount').value = '5000';
    showFlash('✓ Preset saved!', 'success');

    // Log interaction to server
    await fetch('/api/interaction', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ gesture: 'preset-saved', timestamp: Date.now() }),
    });

  } catch (err) {
    errorEl.textContent = 'Network error. Is the server running?';
  }
}

// Task 4: Dynamically inject preset card into DOM
function appendPresetCard(preset) {
  const container = document.getElementById('dynamicPresets');
  const card = document.createElement('div');
  card.className = 'preset-card';
  card.innerHTML = `
    <span class="preset-name">${escapeHtml(preset.name)}</span>
    <span class="preset-meta">${preset.template} · ${preset.count.toLocaleString()} particles</span>
  `;
  card.onclick = () => loadPreset(preset);
  // Animate in
  card.style.opacity = '0'; card.style.transform = 'translateY(10px)';
  container.appendChild(card);
  requestAnimationFrame(() => {
    card.style.transition = 'all 0.4s ease';
    card.style.opacity = '1'; card.style.transform = 'translateY(0)';
  });

  // Auto-open preset panel
  document.getElementById('presetPanel').classList.add('open');
  document.getElementById('controlPanel').classList.remove('open');
}

function loadPreset(preset) {
  ParticleEngine.loadPresetState(preset);
  // Update all UI controls to reflect loaded preset
  if (preset.count) {
    document.getElementById('particleCount').value = preset.count;
    document.getElementById('countDisplay').textContent = preset.count.toLocaleString();
  }
  if (preset.speed) {
    document.getElementById('particleSpeed').value = preset.speed;
    document.getElementById('speedDisplay').textContent = preset.speed.toFixed(1) + '×';
  }
  switchTemplate(preset.template || 'sphere');
  showFlash(`▶ Loaded: ${preset.name}`, 'info');
  togglePanel('presetPanel');
}

// ── Utility ──────────────────────────────────────────────────
function shakeElement(id) {
  const el = document.getElementById(id);
  el.style.animation = 'none';
  void el.offsetWidth; // reflow
  el.style.animation = 'shake 0.3s ease';
  setTimeout(() => el.style.animation = '', 300);
}

function showFlash(msg, type) {
  let flash = document.getElementById('flashMsg');
  if (!flash) {
    flash = document.createElement('div');
    flash.id = 'flashMsg';
    flash.style.cssText = `
      position:fixed; bottom:90px; left:50%; transform:translateX(-50%);
      font-family:'Orbitron',monospace; font-size:10px; letter-spacing:2px;
      padding:8px 20px; border-radius:3px; z-index:999;
      transition:opacity 0.4s; pointer-events:none;
    `;
    document.body.appendChild(flash);
  }
  flash.textContent = msg;
  flash.style.background = type === 'success' ? 'rgba(0,255,200,0.15)' : 'rgba(0,150,255,0.15)';
  flash.style.border      = `1px solid ${type === 'success' ? '#00ffc8' : '#0096ff'}`;
  flash.style.color       = type === 'success' ? '#00ffc8' : '#0096ff';
  flash.style.opacity     = '1';
  clearTimeout(showFlash._t);
  showFlash._t = setTimeout(() => { flash.style.opacity = '0'; }, 2500);
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Add shake keyframe dynamically
const style = document.createElement('style');
style.textContent = `
@keyframes shake {
  0%,100%{transform:translateX(0)} 25%{transform:translateX(-6px)} 75%{transform:translateX(6px)}
}`;
document.head.appendChild(style);

// ── Auth tab switcher ─────────────────────────────────────────
function switchAuthTab(tab) {
  const loginForm    = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginBtn     = document.getElementById('tabLoginBtn');
  const registerBtn  = document.getElementById('tabRegisterBtn');
  if (tab === 'login') {
    loginForm.style.display    = '';
    registerForm.style.display = 'none';
    loginBtn.classList.add('active');
    registerBtn.classList.remove('active');
  } else {
    loginForm.style.display    = 'none';
    registerForm.style.display = '';
    loginBtn.classList.remove('active');
    registerBtn.classList.add('active');
  }
}

// ── Register handler ─────────────────────────────────────────
async function handleRegister() {
  const errorEl  = document.getElementById('registerError');
  errorEl.textContent = '';

  const payload = {
    username: document.getElementById('regUsername')?.value?.trim(),
    email:    document.getElementById('regEmail')?.value?.trim(),
    password: document.getElementById('regPasswordField')?.value,
  };

  // Client-side strength check
  const strength = checkPasswordStrength(payload.password || '');
  if (strength.passed < 3) {
    errorEl.textContent = 'Password too weak — meet at least 3 requirements.';
    return;
  }

  try {
    const data = await API.register(payload);
    if (!data.success) {
      const msg = typeof data.errors === 'object' ? Object.values(data.errors)[0]?.msg : data.error;
      errorEl.textContent = msg || 'Registration failed.';
      return;
    }
    API.setAuth(data.token, data.user);
    showFlash(`✓ ${data.message}`, 'success');
    togglePanel('authPanel');
    loadPresetsFromServer();
  } catch (err) {
    errorEl.textContent = 'Network error.';
  }
}

// ── Password strength — named element version ─────────────────
// Called from EJS with specific bar/label/rules element IDs
function updatePasswordStrengthEl(val, barId, labelId, rulesId) {
  const result = checkPasswordStrength(val || '');
  const bar    = document.getElementById(barId);
  const label  = document.getElementById(labelId);
  const rules  = document.getElementById(rulesId);
  if (bar)   { bar.style.width = `${(result.passed / 5) * 100}%`; bar.style.background = result.color; }
  if (label) { label.textContent = result.label; label.style.color = result.color; }
  if (rules) {
    rules.innerHTML = result.rules.map(r =>
      `<span style="color:${r.test ? '#00ffc8' : '#4a7a9b'};margin-right:6px;">
        ${r.test ? '✓' : '○'} ${r.label}
      </span>`
    ).join('');
  }
}

// ── savePreset: checks login, posts to /api/presets ───────────
// Overrides the version from phase 1 that posted to /api/preset
async function savePreset() {
  const errorEl = document.getElementById('presetError');
  if (errorEl) errorEl.textContent = '';

  // Must be logged in
  if (!API || !API.token) {
    if (errorEl) errorEl.textContent = 'Please login first to save presets.';
    togglePanel('authPanel');
    return;
  }

  // Client-side validation
  const name   = document.getElementById('presetName')?.value?.trim();
  const count  = parseInt(document.getElementById('presetCount')?.value, 10);
  if (!name || name.length < 2) {
    if (errorEl) errorEl.textContent = 'Name must be at least 2 characters.';
    return;
  }
  if (isNaN(count) || count < 100 || count > 50000) {
    if (errorEl) errorEl.textContent = 'Count must be between 100 and 50,000.';
    return;
  }

  const s = ParticleEngine.getState();
  const payload = {
    name,
    template:  s.template  || 'sphere',
    color:     document.getElementById('customColor')?.value || '#00ffcc',
    speed:     s.speed     || 1.0,
    count,
    colorMode: s.colorMode || 'rainbow',
  };

  try {
    const data = await API.createPreset(payload);

    if (!data.success) {
      const msg = data.errors
        ? Object.values(data.errors)[0]?.msg || 'Validation error.'
        : (data.error || 'Server error.');
      if (errorEl) errorEl.textContent = msg;
      return;
    }

    // Task 4: Dynamically add to DOM
    appendPresetCard(data.preset);
    document.getElementById('presetName').value  = '';
    document.getElementById('presetCount').value = '5000';
    showFlash(`✓ Preset "${data.preset.name}" saved!`, 'success');

  } catch (err) {
    if (errorEl) errorEl.textContent = 'Network error. Is the server running?';
  }
}
