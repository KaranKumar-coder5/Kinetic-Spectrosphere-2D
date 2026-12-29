(() => {
  'use strict';

  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;
  const ASPECT = LOGICAL_WIDTH / LOGICAL_HEIGHT;

  const canvas = document.getElementById('game-canvas');
  const stageWrap = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const startBtn = document.getElementById('start-btn');
  const retryBtn = document.getElementById('retry-btn');
  const statusLine = document.getElementById('status-line');

  const STARS = Array.from({ length: 64 }, (_, i) => {
    const a = (i * 16807) % 2147483647;
    const b = ((i + 17) * 48271) % 2147483647;
    return {
      x: (a % LOGICAL_WIDTH),
      y: (b % 390),
      r: 0.7 + ((i * 13) % 10) * 0.14,
      phase: i * 0.73,
    };
  });

  const state = {
    started: false,
    elapsed: 0,
    lastFrameMs: 0,
    rafId: 0,
    dpr: 1,
    hintDismissed: false,
    lullsActive: false, // Later hazard kept inactive during tutorial
    pointer: { x: LOGICAL_WIDTH / 2, y: LOGICAL_HEIGHT / 2, inside: false },
  };

  function fitCanvasToWindow() {
    const availW = Math.max(240, stageWrap.clientWidth);
    const availH = Math.max(135, stageWrap.clientHeight);
    let cssW = availW;
    let cssH = cssW / ASPECT;
    if (cssH > availH) {
      cssH = availH;
      cssW = cssH * ASPECT;
    }

    canvas.style.width = `${Math.floor(cssW)}px`;
    canvas.style.height = `${Math.floor(cssH)}px`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.dpr = dpr;
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function mapPointerToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? LOGICAL_WIDTH / rect.width : 1;
    const scaleY = rect.height > 0 ? LOGICAL_HEIGHT / rect.height : 1;
    return {
      x: Math.max(0, Math.min(LOGICAL_WIDTH, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(LOGICAL_HEIGHT, (clientY - rect.top) * scaleY)),
    };
  }

  function startGame() {
    state.started = true;
    statusLine.textContent = 'Tutorial Room — align absorption lines. Gust lulls remain inactive.';
  }

  function resetGame() {
    state.elapsed = 0;
    state.hintDismissed = false;
    statusLine.textContent = state.started
      ? 'Reset to opening arrangement.'
      : 'Press Start to enter the tutorial observatory.';
  }

  function drawBackground() {
    // Low-contrast deep indigo twilight observatory wall & dome
    const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    sky.addColorStop(0, '#070b1a');
    sky.addColorStop(0.6, '#0d1530');
    sky.addColorStop(1, '#121b38');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle dome glow behind central spectroscope bench
    const bloom = ctx.createRadialGradient(480, 260, 20, 480, 260, 390);
    bloom.addColorStop(0, 'rgba(65, 96, 170, 0.22)');
    bloom.addColorStop(1, 'rgba(7, 11, 26, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Faint stars
    for (const s of STARS) {
      const alpha = 0.16 + 0.16 * Math.sin(state.elapsed * 1.4 + s.phase);
      ctx.fillStyle = `rgba(214, 229, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant low-contrast astrolabe circles
    ctx.strokeStyle = 'rgba(78, 102, 158, 0.14)';
    ctx.lineWidth = 1;
    for (const r of [125, 195, 270, 355]) {
      ctx.beginPath();
      ctx.arc(480, 265, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Observatory stone floor silhouette
    ctx.fillStyle = '#090e1f';
    ctx.fillRect(0, 442, LOGICAL_WIDTH, LOGICAL_HEIGHT - 442);
    ctx.strokeStyle = 'rgba(130, 150, 195, 0.18)';
    ctx.beginPath();
    ctx.moveTo(0, 442);
    ctx.lineTo(LOGICAL_WIDTH, 442);
    ctx.stroke();
  }

  function drawObservatoryFixtures() {
    // High-contrast brass bench & stanchion separating usable objects from backdrop
    ctx.fillStyle = '#1d2745';
    ctx.fillRect(140, 412, 680, 32);
    ctx.strokeStyle = '#c89b4e';
    ctx.lineWidth = 2;
    ctx.strokeRect(140, 412, 680, 32);

    // Left Solar-Wind Aperture emitter housing
    ctx.fillStyle = '#253257';
    ctx.fillRect(42, 228, 76, 74);
    ctx.strokeStyle = '#e5be70';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 228, 76, 74);

    // Glowing slit lens
    ctx.fillStyle = '#fff3cf';
    ctx.fillRect(112, 250, 8, 30);

    // Incoming starlight beam toward central spectroscope axis
    const beamGrad = ctx.createLinearGradient(120, 265, 340, 265);
    beamGrad.addColorStop(0, 'rgba(255, 246, 214, 0.85)');
    beamGrad.addColorStop(1, 'rgba(255, 246, 214, 0.25)');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(120, 265);
    ctx.lineTo(340, 265);
    ctx.stroke();

    // Central prism mount pedestal (high-contrast silhouette)
    ctx.fillStyle = '#1a233d';
    ctx.fillRect(284, 290, 24, 122);
    ctx.strokeStyle = '#c89b4e';
    ctx.strokeRect(284, 290, 24, 122);

    // Glass spectroscope prism silhouette
    ctx.fillStyle = 'rgba(130, 206, 255, 0.25)';
    ctx.strokeStyle = '#d9f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(316, 232);
    ctx.lineTo(352, 296);
    ctx.lineTo(280, 296);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Reference Fraunhofer bench backdrop
    ctx.fillStyle = '#101830';
    ctx.fillRect(420, 120, 420, 90);
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(420, 120, 420, 90);
  }

  function drawBadgesAndHint() {
    // Tutorial room label
    ctx.fillStyle = '#e6be6c';
    ctx.font = 'bold 12px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TUTORIAL CHAMBER  •  CONTROLLED ALIGNMENT', 24, 30);

    // Dormant hazard pill (explicitly inactive during tutorial)
    ctx.fillStyle = 'rgba(18, 28, 56, 0.85)';
    ctx.fillRect(LOGICAL_WIDTH - 246, 14, 222, 26);
    ctx.strokeStyle = 'rgba(122, 148, 199, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(LOGICAL_WIDTH - 246, 14, 222, 26);
    ctx.fillStyle = '#9db4e0';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GUST LULLS: STANDBY (INACTIVE)', LOGICAL_WIDTH - 135, 31);

    // Short first-interaction hint near the crank zone
    if (state.started && !state.hintDismissed) {
      const pulse = 0.78 + 0.2 * Math.sin(state.elapsed * 3.5);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(12, 18, 38, 0.92)';
      ctx.fillRect(190, 138, 200, 34);
      ctx.strokeStyle = '#f0ca7b';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(190, 138, 200, 34);
      ctx.fillStyle = '#ffeab8';
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Slide band: D / → or drag crank', 290, 159);
      ctx.restore();
    }
  }

  function update(dt) {
    if (state.started) {
      state.elapsed += dt;
    }
  }

  function render() {
    drawBackground();
    drawObservatoryFixtures();
    drawBadgesAndHint();

    if (!state.started) {
      ctx.fillStyle = 'rgba(6, 10, 24, 0.6)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.fillStyle = '#f6ebd2';
      ctx.font = 'bold 30px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('G0848 — Kinetic Spectroscope', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 14);
      ctx.fillStyle = '#e6be6c';
      ctx.font = '15px Segoe UI, sans-serif';
      ctx.fillText('Click Start above to begin the controlled tutorial room.', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 20);
    }

    if (state.pointer.inside) {
      ctx.fillStyle = 'rgba(230, 190, 108, 0.72)';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `(${Math.round(state.pointer.x)}, ${Math.round(state.pointer.y)})`,
        LOGICAL_WIDTH - 16,
        LOGICAL_HEIGHT - 14,
      );
    }
  }

  function frame(nowMs) {
    if (!state.lastFrameMs) state.lastFrameMs = nowMs;
    const dt = Math.min((nowMs - state.lastFrameMs) / 1000, 0.05);
    state.lastFrameMs = nowMs;

    update(dt);
    render();
    state.rafId = window.requestAnimationFrame(frame);
  }

  canvas.addEventListener('pointermove', (e) => {
    const pt = mapPointerToLogical(e.clientX, e.clientY);
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;
    state.pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    state.pointer.inside = false;
  });
  window.addEventListener('resize', fitCanvasToWindow);
  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', resetGame);

  fitCanvasToWindow();
  state.rafId = window.requestAnimationFrame(frame);
})();
