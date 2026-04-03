/* ============================================================
   particles.js — Three.js Particle Engine
   Handles all 6 templates: sphere, saturn, web, people, dna, galaxy
   ============================================================ */

const ParticleEngine = (() => {

  // ── State ──────────────────────────────────────────────────
  let scene, camera, renderer, particles, geometry, material;
  let animFrameId = null;
  let clock;

  const state = {
    count:       5000,
    template:    'sphere',
    colorMode:   'rainbow',
    customColor: '#00ffff',
    speed:       1.0,
    size:        2.0,
    exploding:   false,
    collapsing:  false,
  };

  // Positions: current | target | origin
  let posArr, targetArr, originArr, colorArr, velArr;
  let fpsTime = 0, fpsFrames = 0;

  // ── Init ───────────────────────────────────────────────────
  function init(canvasId) {
    const canvas = document.getElementById(canvasId);

    // Scene
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020408, 0.0018);

    // Camera
    camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 2000);
    camera.position.set(0, 0, 180);

    // Renderer
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.setClearColor(0x020408, 1);

    // Clock
    clock = new THREE.Clock();

    // Build particles
    buildParticles();

    // Ambient light (helps see colored particles)
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    // Resize
    window.addEventListener('resize', onResize);

    // Start loop
    animate();
  }

  // ── Build / Rebuild Particles ─────────────────────────────
  function buildParticles() {
    // Dispose old
    if (particles) {
      scene.remove(particles);
      geometry.dispose();
      material.dispose();
    }

    const n = state.count;
    posArr    = new Float32Array(n * 3);
    colorArr  = new Float32Array(n * 3);
    velArr    = new Float32Array(n * 3);
    targetArr = new Float32Array(n * 3);
    originArr = new Float32Array(n * 3);

    // Generate target positions based on template
    generateTemplate(state.template, targetArr, n);

    // Start from random cloud
    for (let i = 0; i < n * 3; i++) {
      posArr[i]    = (Math.random() - 0.5) * 300;
      originArr[i] = targetArr[i];
    }

    // Colors
    applyColorMode(colorArr, n);

    geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geometry.setAttribute('color',    new THREE.BufferAttribute(colorArr, 3));

    material = new THREE.PointsMaterial({
      size:           state.size,
      vertexColors:   true,
      transparent:    true,
      opacity:        0.88,
      sizeAttenuation: true,
      blending:       THREE.AdditiveBlending,
      depthWrite:     false,
    });

    particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Update HUD
    document.getElementById('hudCount').textContent = n.toLocaleString();
    document.getElementById('hudTemplate').textContent = state.template.toUpperCase();
  }

  // ── Template Generators ───────────────────────────────────
  function generateTemplate(name, arr, n) {
    const fns = { sphere, saturn, web, people, dna, galaxy };
    (fns[name] || fns.sphere)(arr, n);
  }

  function sphere(arr, n) {
    for (let i = 0; i < n; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      const r     = 60 + (Math.random() - 0.5) * 20;
      arr[i*3]   = r * Math.sin(phi) * Math.cos(theta);
      arr[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i*3+2] = r * Math.cos(phi);
    }
  }

  function saturn(arr, n) {
    const body = Math.floor(n * 0.4);
    const ring  = n - body;
    // Body sphere
    for (let i = 0; i < body; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      const r     = 35 + (Math.random() - 0.5) * 10;
      arr[i*3]   = r * Math.sin(phi) * Math.cos(theta);
      arr[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i*3+2] = r * Math.cos(phi);
    }
    // Ring disk
    for (let i = body; i < n; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r     = 55 + Math.random() * 45;
      arr[i*3]   = r * Math.cos(angle);
      arr[i*3+1] = (Math.random() - 0.5) * 4;
      arr[i*3+2] = r * Math.sin(angle);
    }
  }

  function web(arr, n) {
    const nodes = 24;
    const nodePos = [];
    for (let k = 0; k < nodes; k++) {
      const a = (k / nodes) * Math.PI * 2;
      const r = 40 + Math.random() * 40;
      nodePos.push([r * Math.cos(a), (Math.random() - 0.5) * 60, r * Math.sin(a)]);
    }
    for (let i = 0; i < n; i++) {
      const a = nodePos[Math.floor(Math.random() * nodes)];
      const b = nodePos[Math.floor(Math.random() * nodes)];
      const t = Math.random();
      arr[i*3]   = a[0] + (b[0]-a[0])*t + (Math.random()-0.5)*5;
      arr[i*3+1] = a[1] + (b[1]-a[1])*t + (Math.random()-0.5)*5;
      arr[i*3+2] = a[2] + (b[2]-a[2])*t + (Math.random()-0.5)*5;
    }
  }

  function people(arr, n) {
    const figures = 6;
    for (let f = 0; f < figures; f++) {
      const base = Math.floor(n / figures);
      const xOff = (f - figures/2) * 30;
      const pts  = Math.floor(base);
      const start = f * pts;
      for (let i = start; i < start + pts && i < n; i++) {
        // Simple humanoid: head, torso, arms, legs
        const r = Math.random();
        let x, y, z;
        if      (r < 0.15) { x=(Math.random()-0.5)*8;  y=32+(Math.random()-0.5)*8;  z=(Math.random()-0.5)*8; }  // head
        else if (r < 0.50) { x=(Math.random()-0.5)*10; y=10+(Math.random()-0.5)*20; z=(Math.random()-0.5)*6; }  // torso
        else if (r < 0.65) { x=-16+(Math.random()-0.5)*4; y=10+(Math.random()-0.5)*18; z=(Math.random()-0.5)*4; } // L arm
        else if (r < 0.80) { x=16+(Math.random()-0.5)*4;  y=10+(Math.random()-0.5)*18; z=(Math.random()-0.5)*4; } // R arm
        else if (r < 0.90) { x=-6+(Math.random()-0.5)*4;  y=-14+(Math.random()-0.5)*18; z=(Math.random()-0.5)*4; } // L leg
        else               { x=6+(Math.random()-0.5)*4;   y=-14+(Math.random()-0.5)*18; z=(Math.random()-0.5)*4; } // R leg
        arr[i*3]   = x + xOff;
        arr[i*3+1] = y;
        arr[i*3+2] = z;
      }
    }
  }

  function dna(arr, n) {
    for (let i = 0; i < n; i++) {
      const strand = Math.random() < 0.5 ? 0 : 1;
      const t      = (i / n) * Math.PI * 20 - Math.PI * 10;
      const offset = strand * Math.PI;
      const r      = 20;
      arr[i*3]   = r * Math.cos(t + offset) + (Math.random()-0.5)*4;
      arr[i*3+1] = t * 4 + (Math.random()-0.5)*3;
      arr[i*3+2] = r * Math.sin(t + offset) + (Math.random()-0.5)*4;
      // Rungs
      if (i % 60 === 0) {
        const rung = Math.floor(i / 60);
        for (let j = 0; j < 8 && i+j < n; j++) {
          const tt = rung * (Math.PI * 20 / (n/60));
          arr[(i+j)*3]   = (r - j*5) * Math.cos(tt) * (strand?-1:1) * 0.5;
          arr[(i+j)*3+1] = tt * 4;
          arr[(i+j)*3+2] = (r - j*5) * Math.sin(tt);
        }
      }
    }
  }

  function galaxy(arr, n) {
    const arms = 3;
    for (let i = 0; i < n; i++) {
      const arm   = Math.floor(Math.random() * arms);
      const dist  = Math.pow(Math.random(), 0.5) * 90;
      const angle = (arm / arms) * Math.PI * 2 + dist * 0.04 + (Math.random()-0.5)*0.6;
      arr[i*3]   = dist * Math.cos(angle) + (Math.random()-0.5)*6;
      arr[i*3+1] = (Math.random()-0.5) * (1 - dist/90) * 14;
      arr[i*3+2] = dist * Math.sin(angle) + (Math.random()-0.5)*6;
    }
  }

  // ── Color Modes ───────────────────────────────────────────
  function applyColorMode(arr, n) {
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      switch (state.colorMode) {
        case 'rainbow':
          c.setHSL(i / n, 1, 0.6);
          break;
        case 'mono':
          c.set(state.customColor);
          break;
        case 'fire':
          c.setHSL(Math.random() * 0.08, 1, 0.5 + Math.random() * 0.3);
          break;
        case 'ice':
          c.setHSL(0.55 + Math.random() * 0.1, 0.8, 0.6 + Math.random() * 0.2);
          break;
      }
      arr[i*3] = c.r; arr[i*3+1] = c.g; arr[i*3+2] = c.b;
    }
  }

  // ── Animation Loop ────────────────────────────────────────
  function animate() {
    animFrameId = requestAnimationFrame(animate);
    const delta = clock.getDelta();
    const elap  = clock.elapsedTime;

    updateParticlePositions(delta, elap);
    autoRotate(elap);
    updateFps(delta);

    renderer.render(scene, camera);
  }

  function updateParticlePositions(delta, elap) {
    const n   = state.count;
    const spd = state.speed * delta * 60 * 0.04;

    for (let i = 0; i < n; i++) {
      const ix = i*3, iy = i*3+1, iz = i*3+2;
      let tx = targetArr[ix], ty = targetArr[iy], tz = targetArr[iz];

      if (state.exploding) {
        tx = posArr[ix] + velArr[ix] * 80;
        ty = posArr[iy] + velArr[iy] * 80;
        tz = posArr[iz] + velArr[iz] * 80;
      }

      posArr[ix] += (tx - posArr[ix]) * spd;
      posArr[iy] += (ty - posArr[iy]) * spd;
      posArr[iz] += (tz - posArr[iz]) * spd;

      // Subtle noise drift
      posArr[ix] += Math.sin(elap + i * 0.1) * 0.04;
      posArr[iy] += Math.cos(elap + i * 0.13) * 0.04;
    }

    geometry.attributes.position.needsUpdate = true;
  }

  function autoRotate(elap) {
    if (particles) {
      particles.rotation.y = elap * 0.06 * state.speed;
      particles.rotation.x = Math.sin(elap * 0.03) * 0.15;
    }
  }

  function updateFps(delta) {
    fpsFrames++;
    fpsTime += delta;
    if (fpsTime >= 0.5) {
      document.getElementById('hudFps').textContent = Math.round(fpsFrames / fpsTime);
      fpsFrames = 0; fpsTime = 0;
    }
  }

  // ── Public API ────────────────────────────────────────────
  function setTemplate(name) {
    state.template = name;
    generateTemplate(name, targetArr, state.count);
    for (let i = 0; i < state.count; i++) originArr[i*3]=targetArr[i*3], originArr[i*3+1]=targetArr[i*3+1], originArr[i*3+2]=targetArr[i*3+2];
    document.getElementById('hudMode').textContent = 'MORPHING';
    document.getElementById('hudTemplate').textContent = name.toUpperCase();
    setTimeout(() => document.getElementById('hudMode').textContent = 'ACTIVE', 2000);
  }

  function setCount(n) {
    state.count = parseInt(n, 10);
    buildParticles();
  }

  function setSpeed(s) { state.speed = parseFloat(s); }

  function setSize(s) {
    state.size = parseFloat(s);
    if (material) material.size = state.size;
  }

  function setColorMode(mode) {
    state.colorMode = mode;
    if (colorArr) applyColorMode(colorArr, state.count);
    if (geometry) geometry.attributes.color.needsUpdate = true;
  }

  function setCustomColor(hex) {
    state.customColor = hex;
    if (state.colorMode === 'mono') setColorMode('mono');
  }

  function triggerExplosion() {
    // Pre-generate velocities
    for (let i = 0; i < state.count; i++) {
      velArr[i*3]   = (Math.random()-0.5);
      velArr[i*3+1] = (Math.random()-0.5);
      velArr[i*3+2] = (Math.random()-0.5);
    }
    state.exploding = true;
    document.getElementById('hudMode').textContent = 'EXPLODING';
    setTimeout(() => {
      state.exploding = false;
      generateTemplate(state.template, targetArr, state.count);
      document.getElementById('hudMode').textContent = 'REFORMING';
      setTimeout(() => document.getElementById('hudMode').textContent = 'ACTIVE', 2500);
    }, 1200);
  }

  function triggerCollapse() {
    generateTemplate('sphere', targetArr, state.count);
    // Shrink to center then reform
    const tiny = new Float32Array(state.count * 3); // all zeros
    const prev  = Float32Array.from(targetArr);
    for (let i = 0; i < state.count*3; i++) targetArr[i] = tiny[i];
    document.getElementById('hudMode').textContent = 'COLLAPSING';
    setTimeout(() => {
      for (let i = 0; i < state.count*3; i++) targetArr[i] = prev[i];
      generateTemplate(state.template, targetArr, state.count);
      document.getElementById('hudMode').textContent = 'REFORMING';
      setTimeout(() => document.getElementById('hudMode').textContent = 'ACTIVE', 2000);
    }, 1500);
  }

  function resetParticles() {
    for (let i = 0; i < state.count*3; i++) {
      posArr[i] = (Math.random()-0.5) * 300;
    }
    generateTemplate(state.template, targetArr, state.count);
    document.getElementById('hudMode').textContent = 'RESET';
    setTimeout(() => document.getElementById('hudMode').textContent = 'ACTIVE', 2000);
  }

  function applyGestureForce(x, y, strength = 1) {
    // Map screen coords to 3D space and push particles
    const nx = (x / innerWidth  - 0.5) * 200;
    const ny = -(y / innerHeight - 0.5) * 200;
    const n  = state.count;
    const r2 = 60 * 60;
    for (let i = 0; i < n; i++) {
      const dx = posArr[i*3] - nx;
      const dy = posArr[i*3+1] - ny;
      const d2 = dx*dx + dy*dy;
      if (d2 < r2) {
        const f = (1 - d2/r2) * strength * 8;
        targetArr[i*3]   += dx * f;
        targetArr[i*3+1] += dy * f;
      }
    }
  }

  function loadPresetState(preset) {
    state.count  = preset.count  || state.count;
    state.speed  = preset.speed  || state.speed;
    setColorMode(preset.colorMode || 'rainbow');
    buildParticles();
    setTemplate(preset.template || 'sphere');
  }

  function onResize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }

  return {
    init, setTemplate, setCount, setSpeed, setSize,
    setColorMode, setCustomColor,
    triggerExplosion, triggerCollapse, resetParticles,
    applyGestureForce, loadPresetState,
    getState: () => ({ ...state }),
  };

})();
