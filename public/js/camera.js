/* ============================================================
   camera.js — Webcam access + gesture detection
   Uses brightness/motion heuristics (MediaPipe in next phase)
   ============================================================ */

const GestureTracker = (() => {

  let videoEl, overlayCanvas, overlayCtx;
  let stream = null;
  let isActive = false;
  let lastFrame = null;
  let animId  = null;

  function init() {
    videoEl       = document.getElementById('videoEl');
    overlayCanvas = document.getElementById('gestureCanvas');
    overlayCtx    = overlayCanvas.getContext('2d');
  }

  async function start() {
    if (isActive) return;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoEl.srcObject = stream;
      await videoEl.play();
      isActive = true;
      document.getElementById('cameraFeed').classList.add('active');
      document.getElementById('statusBadge').textContent = '● TRACKING';
      loop();
    } catch (e) {
      console.warn('Camera access denied:', e);
      document.getElementById('statusBadge').textContent = '● CAM DENIED';
    }
  }

  function stop() {
    if (!isActive) return;
    isActive = false;
    if (stream) stream.getTracks().forEach(t => t.stop());
    document.getElementById('cameraFeed').classList.remove('active');
    document.getElementById('statusBadge').textContent = '● OFFLINE';
    cancelAnimationFrame(animId);
  }

  function loop() {
    if (!isActive) return;
    animId = requestAnimationFrame(loop);

    const w = overlayCanvas.width  = videoEl.videoWidth  || 220;
    const h = overlayCanvas.height = videoEl.videoHeight || 155;

    overlayCtx.drawImage(videoEl, 0, 0, w, h);
    const frame = overlayCtx.getImageData(0, 0, w, h);

    detectMotion(frame, w, h);
    lastFrame = frame;
  }

  function detectMotion(frame, w, h) {
    if (!lastFrame) return;

    let totalDiff = 0, sumX = 0, sumY = 0, count = 0;
    const step = 4; // sample every 4th pixel

    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const idx = (y * w + x) * 4;
        const dr = Math.abs(frame.data[idx]   - lastFrame.data[idx]);
        const dg = Math.abs(frame.data[idx+1] - lastFrame.data[idx+1]);
        const db = Math.abs(frame.data[idx+2] - lastFrame.data[idx+2]);
        const diff = (dr + dg + db) / 3;
        if (diff > 30) {
          totalDiff += diff;
          sumX += x; sumY += y; count++;
        }
      }
    }

    if (count > 100) {
      const cx = (sumX / count) / w;
      const cy = (sumY / count) / h;

      // Draw motion indicator on overlay
      overlayCtx.beginPath();
      overlayCtx.arc(cx * w, cy * h, 12, 0, Math.PI * 2);
      overlayCtx.strokeStyle = '#00ffc8';
      overlayCtx.lineWidth = 2;
      overlayCtx.stroke();

      // Map motion to screen space and push particles
      const screenX = cx * innerWidth;
      const screenY = cy * innerHeight;
      const strength = Math.min(totalDiff / 5000, 3);

      ParticleEngine.applyGestureForce(screenX, screenY, strength);
      updateGestureUI(strength, screenX, screenY);

      // Log significant gestures
      if (strength > 1.5) {
        logGesture(strength > 2.5 ? 'strong-wave' : 'wave');
      }
    } else {
      // Clear gesture UI when no motion
      document.getElementById('gestureOverlay').classList.remove('active');
    }
  }

  function updateGestureUI(strength, x, y) {
    const overlay = document.getElementById('gestureOverlay');
    const label   = document.getElementById('gestureLabel');
    overlay.classList.add('active');

    const labels = ['GENTLE WAVE', 'PUSH', 'STRONG PUSH', 'EXPLOSION'];
    const idx = Math.min(Math.floor(strength), labels.length - 1);
    label.textContent = labels[idx];

    // Change color mode based on gesture strength (Task 4: dynamic DOM)
    if (strength > 2.8) {
      ParticleEngine.setColorMode('fire');
    } else if (strength < 0.5) {
      ParticleEngine.setColorMode('ice');
    }
  }

  async function logGesture(name) {
    try {
      await fetch('/api/interaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gesture: name, timestamp: Date.now() }),
      });
    } catch (_) {}
  }

  return { init, start, stop, isActive: () => isActive };

})();
