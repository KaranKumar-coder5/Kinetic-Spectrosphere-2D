(() => {
  'use strict';

  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const startBtn = document.getElementById('start-btn');
  const retryBtn = document.getElementById('retry-btn');
  const statusLine = document.getElementById('status-line');

  const state = {
    started: false,
    elapsed: 0,
    lastFrameMs: 0,
    rafId: 0,
  };

  function startGame() {
    state.started = true;
    statusLine.textContent = 'Running — Kinetic Spectroscope initialized.';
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

  function render() {
    ctx.fillStyle = '#0a1024';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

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
  }

  function frame(nowMs) {
    if (!state.lastFrameMs) state.lastFrameMs = nowMs;
    const dt = Math.min((nowMs - state.lastFrameMs) / 1000, 0.05);
    state.lastFrameMs = nowMs;

    update(dt);
    render();
    state.rafId = window.requestAnimationFrame(frame);
  }

  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', resetGame);

  state.rafId = window.requestAnimationFrame(frame);
})();
