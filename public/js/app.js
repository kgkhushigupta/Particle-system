/* ============================================================
   app.js — Bootstrap everything on DOMContentLoaded
   ============================================================ */

let cameraOn = false;

document.addEventListener('DOMContentLoaded', async () => {

  // 1. Init Three.js
  ParticleEngine.init('particleCanvas');

  // 2. Init gesture tracker
  GestureTracker.init();

  // 3. Task 4: Boot client-side hash router
  Router.init();

  // 4. Check server status
  checkServerStatus();

  // 5. Mouse interaction
  const canvas = document.getElementById('particleCanvas');
  if (canvas) {
    canvas.addEventListener('mousemove', (e) => {
      ParticleEngine.applyGestureForce(e.clientX, e.clientY, 0.3);
    });
    canvas.addEventListener('click', (e) => {
      ParticleEngine.applyGestureForce(e.clientX, e.clientY, 2.5);
      showClickRipple(e.clientX, e.clientY);
    });
  }

  console.log('%c PARTICLX v2.0 ONLINE ', 'background:#00ffc8;color:#020408;font-family:monospace;font-size:14px;padding:6px;');
});

// ── Server status ─────────────────────────────────────────────
async function checkServerStatus() {
  try {
    const res  = await fetch('/api/status');
    const data = await res.json();
    const badge = document.getElementById('statusBadge');
    if (badge) {
      badge.textContent = `● ONLINE · ${data.db === 'connected' ? 'DB ✓' : 'IN-MEMORY'}`;
      badge.style.color = '#00ffc8';
    }
  } catch (_) {
    const badge = document.getElementById('statusBadge');
    if (badge) { badge.textContent = '● SERVER OFFLINE'; badge.style.color = '#ff3060'; }
  }
}

// ── Camera toggle ─────────────────────────────────────────────
function toggleCamera() {
  const btn = document.querySelector('[onclick="toggleCamera()"]');
  if (!cameraOn) {
    GestureTracker.start();
    cameraOn = true;
    if (btn) btn.textContent = '🔴 CAMERA';
  } else {
    GestureTracker.stop();
    cameraOn = false;
    if (btn) btn.textContent = '📷 CAMERA';
  }
}

// ── Click ripple effect ───────────────────────────────────────
function showClickRipple(x, y) {
  const ripple = document.createElement('div');
  ripple.style.cssText = `
    position:fixed;left:${x}px;top:${y}px;
    width:4px;height:4px;border-radius:50%;
    border:2px solid #00ffc8;
    transform:translate(-50%,-50%) scale(1);
    pointer-events:none;z-index:9998;
    animation:rippleOut 0.6s ease-out forwards;
  `;
  document.body.appendChild(ripple);
  setTimeout(() => ripple.remove(), 700);
}

const _appStyle = document.createElement('style');
_appStyle.textContent = `@keyframes rippleOut { to { transform:translate(-50%,-50%) scale(20); opacity:0; } }`;
document.head.appendChild(_appStyle);
