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

  const state = {
    started: false,
    elapsed: 0,
    lastFrameMs: 0,
    rafId: 0,
    dpr: 1,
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
    statusLine.textContent = 'Running — 960×540 logical canvas mapped through bounding rect.';
  }

  function resetGame() {
    state.elapsed = 0;
    statusLine.textContent = state.started
      ? 'Reset to opening arrangement.'
      : 'Press Start to enter the tutorial observatory.';
  }

  function update(dt) {
    if (state.started) {
      state.elapsed += dt;
    }
  }

  function renderCornerMarkers() {
    const pad = 12;
    const len = 24;
    ctx.strokeStyle = 'rgba(230, 190, 108, 0.55)';
    ctx.lineWidth = 2;

    const corners = [
      [pad, pad, 1, 1],
      [LOGICAL_WIDTH - pad, pad, -1, 1],
      [pad, LOGICAL_HEIGHT - pad, 1, -1],
      [LOGICAL_WIDTH - pad, LOGICAL_HEIGHT - pad, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * len);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * len, cy);
      ctx.stroke();
    }
  }

  function render() {
    ctx.fillStyle = '#0a1024';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle layout grid & safe playfield zone
    ctx.strokeStyle = 'rgba(84, 112, 174, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 80; x < LOGICAL_WIDTH; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.stroke();
    }
    for (let y = 60; y < LOGICAL_HEIGHT; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }

    renderCornerMarkers();

    ctx.fillStyle = '#f6ebd2';
    ctx.font = 'bold 28px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('G0848 — Kinetic Spectroscope', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 20);

    ctx.fillStyle = '#9fb2db';
    ctx.font = '15px Segoe UI, sans-serif';
    const msg = state.started
      ? `Observatory active (${state.elapsed.toFixed(1)}s)`
      : 'Click Start to launch the tutorial chamber.';
    ctx.fillText(msg, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 18);

    // Subtle pointer coordinate readout for bounding-rect verification
    if (state.pointer.inside) {
      ctx.fillStyle = 'rgba(230, 190, 108, 0.85)';
      ctx.font = '12px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `(${Math.round(state.pointer.x)}, ${Math.round(state.pointer.y)})`,
        LOGICAL_WIDTH - 20,
        LOGICAL_HEIGHT - 18,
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
