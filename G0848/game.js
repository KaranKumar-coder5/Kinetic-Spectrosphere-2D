(() => {
  'use strict';

  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;
  const ASPECT = LOGICAL_WIDTH / LOGICAL_HEIGHT;
  const BAND_MIN = -6;
  const BAND_MAX = 6;
  const BAND_STEP_PX = 24;
  const CRANK_STEP_RAD = 0.42;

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
      x: a % LOGICAL_WIDTH,
      y: b % 390,
      r: 0.7 + ((i * 13) % 10) * 0.14,
      phase: i * 0.73,
    };
  });

  function createParts() {
    return [
      {
        id: 'crank',
        label: 'Momentum Crank',
        x: 365,
        y: 318,
        shape: { type: 'circle', r: 58 },
        state: 'idle',
        angle: -0.6,
        reset: { x: 365, y: 318, state: 'idle', angle: -0.6 },
      },
      {
        id: 'neighborGear',
        label: 'Coupled Gear Ring',
        x: 500,
        y: 318,
        shape: { type: 'circle', r: 46 },
        state: 'idle',
        angle: 0.3,
        reset: { x: 500, y: 318, state: 'idle', angle: 0.3 },
      },
      {
        id: 'clutch',
        label: 'Gear Clutch',
        x: 594,
        y: 318,
        shape: { type: 'rect', w: 96, h: 36 },
        state: 'idle',
        engaged: true,
        reset: { x: 594, y: 318, state: 'idle', engaged: true },
      },
      {
        id: 'stepLeft',
        label: 'Step Left (-1)',
        x: 422,
        y: 165,
        shape: { type: 'rect', w: 34, h: 42 },
        state: 'idle',
        reset: { x: 422, y: 165, state: 'idle' },
      },
      {
        id: 'bandSlider',
        label: 'Spectral Band',
        x: 630,
        y: 165,
        shape: { type: 'rect', w: 360, h: 56 },
        state: 'idle',
        notch: -3,
        reset: { x: 630, y: 165, state: 'idle', notch: -3 },
      },
      {
        id: 'stepRight',
        label: 'Step Right (+1)',
        x: 838,
        y: 165,
        shape: { type: 'rect', w: 34, h: 42 },
        state: 'idle',
        reset: { x: 838, y: 165, state: 'idle' },
      },
      {
        id: 'lockAmber',
        label: 'Na-D Amber Lock',
        x: 630 + 2 * BAND_STEP_PX,
        y: 238,
        shape: { type: 'rect', w: 72, h: 28 },
        state: 'idle',
        targetNotch: 2,
        color: '#ffc845',
        reset: { x: 630 + 2 * BAND_STEP_PX, y: 238, state: 'idle' },
      },
      {
        id: 'lockCrimson',
        label: 'H-α Crimson Lock',
        x: 630 + 4 * BAND_STEP_PX,
        y: 238,
        shape: { type: 'rect', w: 72, h: 28 },
        state: 'idle',
        targetNotch: 4,
        color: '#ff4b6e',
        reset: { x: 630 + 4 * BAND_STEP_PX, y: 238, state: 'idle' },
      },
    ];
  }

  const heldKeys = new Set();

  const pointerDrag = {
    active: false,
    partId: null,
    anchorX: 0,
    pointerId: null,
  };

  const state = {
    started: false,
    elapsed: 0,
    lastFrameMs: 0,
    rafId: 0,
    dpr: 1,
    hintDismissed: false,
    lullsActive: false,
    selectedId: null,
    lastActionText: 'None',
    parts: createParts(),
    pointer: { x: LOGICAL_WIDTH / 2, y: LOGICAL_HEIGHT / 2, inside: false },
  };

  function getPart(id) {
    return state.parts.find((p) => p.id === id);
  }

  function clearHeldInput() {
    heldKeys.clear();
    pointerDrag.active = false;
    pointerDrag.partId = null;
    pointerDrag.pointerId = null;
  }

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

  function hitTestPart(part, px, py) {
    if (part.shape.type === 'circle') {
      return Math.hypot(px - part.x, py - part.y) <= part.shape.r;
    }
    return (
      px >= part.x - part.shape.w / 2 &&
      px <= part.x + part.shape.w / 2 &&
      py >= part.y - part.shape.h / 2 &&
      py <= part.y + part.shape.h / 2
    );
  }

  function selectPart(id) {
    state.selectedId = id;
    for (const part of state.parts) {
      if (part.state === 'completed') continue;
      part.state = part.id === id ? 'selected' : 'idle';
    }
  }

  function evaluateLocks() {
    const slider = getPart('bandSlider');
    const locks = [getPart('lockAmber'), getPart('lockCrimson')];
    for (const lock of locks) {
      if (slider.notch === lock.targetNotch) {
        lock.state = 'completed';
      }
    }
  }

  // Unified action: keyboard & pointer produce the EXACT same notch delta
  function slideBand(deltaNotches, sourceLabel) {
    if (!state.started || deltaNotches === 0) return;

    const slider = getPart('bandSlider');
    const crank = getPart('crank');
    const neighbor = getPart('neighborGear');
    const clutch = getPart('clutch');

    const prev = slider.notch;
    slider.notch = Math.max(BAND_MIN, Math.min(BAND_MAX, slider.notch + deltaNotches));
    const applied = slider.notch - prev;

    if (applied !== 0) {
      crank.angle += applied * CRANK_STEP_RAD;
      if (clutch.engaged) {
        neighbor.angle -= applied * CRANK_STEP_RAD * (58 / 46);
      }
      state.hintDismissed = true;
      evaluateLocks();
      selectPart('bandSlider');
      state.lastActionText = `${sourceLabel}: band ${applied > 0 ? '+' : ''}${applied} → ${slider.notch}`;
      const lockedCount = ['lockAmber', 'lockCrimson'].filter((id) => getPart(id).state === 'completed').length;
      statusLine.textContent =
        lockedCount === 2
          ? 'Both tutorial locks aligned! Gust lulls remain on standby.'
          : `${state.lastActionText}  |  Locks matched: ${lockedCount}/2`;
    }
  }

  function toggleClutch(sourceLabel) {
    if (!state.started) return;
    const clutch = getPart('clutch');
    clutch.engaged = !clutch.engaged;
    selectPart('clutch');
    state.hintDismissed = true;
    state.lastActionText = `${sourceLabel}: clutch ${clutch.engaged ? 'ON' : 'OFF'}`;
    statusLine.textContent = state.lastActionText;
  }

  function cycleSelection() {
    if (!state.started) return;
    const selectable = ['crank', 'bandSlider', 'clutch', 'neighborGear'];
    const idx = selectable.indexOf(state.selectedId);
    const nextId = selectable[(idx + 1) % selectable.length];
    selectPart(nextId);
    const part = getPart(nextId);
    statusLine.textContent = `Selected: ${part.label} (${part.state})`;
  }

  function startGame() {
    state.started = true;
    selectPart('crank');
    statusLine.textContent = 'Tutorial Room active. Use A/D, ←/→, or drag crank/slider.';
  }

  function resetGame() {
    clearHeldInput();
    state.elapsed = 0;
    state.hintDismissed = false;
    state.lastActionText = 'Reset';
    state.selectedId = state.started ? 'crank' : null;
    for (const part of state.parts) {
      part.x = part.reset.x;
      part.y = part.reset.y;
      part.state = part.reset.state;
      if ('angle' in part.reset) part.angle = part.reset.angle;
      if ('engaged' in part.reset) part.engaged = part.reset.engaged;
      if ('notch' in part.reset) part.notch = part.reset.notch;
    }
    if (state.started) selectPart('crank');
    statusLine.textContent = state.started
      ? 'Reset: every object restored to its opening arrangement.'
      : 'Press Start to enter the tutorial observatory.';
  }

  function stateBorderColor(part) {
    if (part.state === 'completed') return '#35e69a';
    if (part.state === 'selected') return '#ffd978';
    return '#b58d46';
  }

  function drawGear(part, teeth) {
    const { x, y, angle } = part;
    const r = part.shape.r;
    const border = stateBorderColor(part);
    const step = (Math.PI * 2) / teeth;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      const rIn = r - 7;
      const rOut = r + 5;
      if (i === 0) ctx.moveTo(Math.cos(a - step * 0.25) * rIn, Math.sin(a - step * 0.25) * rIn);
      ctx.lineTo(Math.cos(a - step * 0.14) * rOut, Math.sin(a - step * 0.14) * rOut);
      ctx.lineTo(Math.cos(a + step * 0.14) * rOut, Math.sin(a + step * 0.14) * rOut);
      ctx.lineTo(Math.cos(a + step * 0.25) * rIn, Math.sin(a + step * 0.25) * rIn);
    }
    ctx.closePath();

    ctx.fillStyle = part.state === 'selected' ? '#3d4c70' : part.state === 'completed' ? '#1c4f44' : '#2a334e';
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = part.state === 'selected' ? 2.6 : 1.8;
    ctx.stroke();

    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    for (let s = 0; s < 4; s++) {
      const a = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 12), Math.sin(a) * (r - 12));
      ctx.stroke();
    }
    ctx.fillStyle = '#0d152c';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (part.id === 'crank') {
      ctx.fillStyle = '#8b2f2f';
      ctx.strokeStyle = '#ffe5a3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r - 18, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    if (part.state === 'selected' || part.state === 'completed') {
      ctx.strokeStyle = part.state === 'completed' ? 'rgba(53,230,154,0.55)' : 'rgba(255,217,120,0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash(part.state === 'selected' ? [6, 4] : []);
      ctx.beginPath();
      ctx.arc(x, y, r + 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = part.state === 'completed' ? '#6af0b6' : part.state === 'selected' ? '#ffe399' : '#9fb2db';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(part.label, x, y + r + 24);
  }

  function drawClutch(part) {
    const { x, y, engaged } = part;
    const { w, h } = part.shape;
    const border = stateBorderColor(part);

    ctx.fillStyle = engaged ? '#102a46' : '#3a2410';
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = part.state === 'selected' ? border : engaged ? '#57d4ff' : '#f59e0b';
    ctx.lineWidth = part.state === 'selected' ? 2.6 : 1.8;
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);

    ctx.fillStyle = engaged ? '#9be8ff' : '#ffd166';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(engaged ? 'CLUTCH: ON' : 'CLUTCH: OFF', x, y + 4);
  }

  function drawStepper(part, symbol) {
    const { x, y } = part;
    const { w, h } = part.shape;
    ctx.fillStyle = part.state === 'selected' ? '#2c3d69' : '#182342';
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = part.state === 'selected' ? '#ffd978' : '#8ea4d2';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);

    ctx.fillStyle = '#f7ebd2';
    ctx.font = 'bold 20px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(symbol, x, y + 7);
  }

  function drawBandSlider(part) {
    const { x, y, notch } = part;
    const { w, h } = part.shape;
    const border = stateBorderColor(part);

    ctx.fillStyle = '#0e162e';
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = part.state === 'selected' ? 2.4 : 1.6;
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);

    for (let n = BAND_MIN; n <= BAND_MAX; n++) {
      const tx = x + n * BAND_STEP_PX;
      const major = n === 0 || n === 2 || n === 4;
      ctx.strokeStyle = major ? 'rgba(240, 202, 123, 0.7)' : 'rgba(130, 152, 198, 0.35)';
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(tx, y - h / 2 + 6);
      ctx.lineTo(tx, y + h / 2 - 6);
      ctx.stroke();
    }

    const bandX = x + notch * BAND_STEP_PX;
    const bandGrad = ctx.createLinearGradient(bandX - 66, y, bandX + 66, y);
    bandGrad.addColorStop(0, '#ff4b6e');
    bandGrad.addColorStop(0.28, '#ffc845');
    bandGrad.addColorStop(0.55, '#35e69a');
    bandGrad.addColorStop(0.8, '#38d2ff');
    bandGrad.addColorStop(1, '#b178ff');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(bandX - 66, y - 13, 132, 26);

    ctx.fillStyle = '#070b1a';
    for (const off of [-34, -4, 18, 42]) {
      ctx.fillRect(bandX + off, y - 14, 4, 28);
    }

    ctx.strokeStyle = '#fff5d6';
    ctx.lineWidth = 2;
    ctx.strokeRect(bandX - 3, y - 18, 6, 36);

    ctx.fillStyle = '#c8d6f5';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SPECTRAL BAND  (pos ${notch >= 0 ? '+' : ''}${notch})`, x - w / 2, y - h / 2 - 8);
  }

  function drawLock(part) {
    const { x, y, color } = part;
    const { w, h } = part.shape;
    const border = stateBorderColor(part);

    ctx.fillStyle = part.state === 'completed' ? 'rgba(53,230,154,0.22)' : '#121a35';
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = part.state === 'completed' ? '#35e69a' : part.state === 'selected' ? border : color;
    ctx.lineWidth = part.state === 'selected' ? 2.5 : 1.7;
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);

    ctx.fillStyle = part.state === 'completed' ? '#8ef5c8' : '#e8eefc';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const tag = part.state === 'completed' ? 'LOCKED' : `TGT ${part.targetNotch >= 0 ? '+' : ''}${part.targetNotch}`;
    ctx.fillText(tag, x, y + 4);
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    sky.addColorStop(0, '#070b1a');
    sky.addColorStop(0.6, '#0d1530');
    sky.addColorStop(1, '#121b38');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const bloom = ctx.createRadialGradient(480, 260, 20, 480, 260, 390);
    bloom.addColorStop(0, 'rgba(65, 96, 170, 0.22)');
    bloom.addColorStop(1, 'rgba(7, 11, 26, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    for (const s of STARS) {
      const alpha = 0.16 + 0.16 * Math.sin(state.elapsed * 1.4 + s.phase);
      ctx.fillStyle = `rgba(214, 229, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(78, 102, 158, 0.14)';
    ctx.lineWidth = 1;
    for (const r of [125, 195, 270, 355]) {
      ctx.beginPath();
      ctx.arc(480, 265, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#090e1f';
    ctx.fillRect(0, 442, LOGICAL_WIDTH, LOGICAL_HEIGHT - 442);
    ctx.strokeStyle = 'rgba(130, 150, 195, 0.18)';
    ctx.beginPath();
    ctx.moveTo(0, 442);
    ctx.lineTo(LOGICAL_WIDTH, 442);
    ctx.stroke();
  }

  function drawObservatoryFixtures() {
    ctx.fillStyle = '#1d2745';
    ctx.fillRect(140, 412, 680, 32);
    ctx.strokeStyle = '#c89b4e';
    ctx.lineWidth = 2;
    ctx.strokeRect(140, 412, 680, 32);

    ctx.fillStyle = '#253257';
    ctx.fillRect(42, 228, 76, 74);
    ctx.strokeStyle = '#e5be70';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 228, 76, 74);

    ctx.fillStyle = '#fff3cf';
    ctx.fillRect(112, 250, 8, 30);

    const beamGrad = ctx.createLinearGradient(120, 265, 286, 265);
    beamGrad.addColorStop(0, 'rgba(255, 246, 214, 0.85)');
    beamGrad.addColorStop(1, 'rgba(255, 246, 214, 0.35)');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(120, 265);
    ctx.lineTo(286, 265);
    ctx.stroke();

    ctx.fillStyle = 'rgba(130, 206, 255, 0.24)';
    ctx.strokeStyle = '#d9f0ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(286, 232);
    ctx.lineTo(318, 294);
    ctx.lineTo(254, 294);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const fan = ctx.createLinearGradient(300, 262, 450, 165);
    fan.addColorStop(0, 'rgba(255, 246, 214, 0.28)');
    fan.addColorStop(1, 'rgba(100, 200, 255, 0.06)');
    ctx.fillStyle = fan;
    ctx.beginPath();
    ctx.moveTo(300, 258);
    ctx.lineTo(450, 138);
    ctx.lineTo(450, 192);
    ctx.closePath();
    ctx.fill();
  }

  function drawBadgesAndHint() {
    ctx.fillStyle = '#e6be6c';
    ctx.font = 'bold 12px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TUTORIAL CHAMBER  •  CONTROLLED ALIGNMENT', 24, 30);

    ctx.fillStyle = 'rgba(18, 28, 56, 0.85)';
    ctx.fillRect(LOGICAL_WIDTH - 246, 14, 222, 26);
    ctx.strokeStyle = 'rgba(122, 148, 199, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(LOGICAL_WIDTH - 246, 14, 222, 26);
    ctx.fillStyle = '#9db4e0';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GUST LULLS: STANDBY (INACTIVE)', LOGICAL_WIDTH - 135, 31);

    if (state.started && !state.hintDismissed) {
      const pulse = 0.78 + 0.2 * Math.sin(state.elapsed * 3.5);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(12, 18, 38, 0.92)';
      ctx.fillRect(184, 138, 214, 34);
      ctx.strokeStyle = '#f0ca7b';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(184, 138, 214, 34);
      ctx.fillStyle = '#ffeab8';
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press D / → or click + to slide', 291, 159);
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

    drawGear(getPart('crank'), 14);
    drawGear(getPart('neighborGear'), 12);
    drawClutch(getPart('clutch'));
    drawStepper(getPart('stepLeft'), '−');
    drawBandSlider(getPart('bandSlider'));
    drawStepper(getPart('stepRight'), '+');
    drawLock(getPart('lockAmber'));
    drawLock(getPart('lockCrimson'));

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
      ctx.fillText('Click Start or press Enter to begin the controlled tutorial room.', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 20);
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

  // Pointer input mapped to exact same actions as keyboard
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.started) return;
    const pt = mapPointerToLogical(e.clientX, e.clientY);

    if (hitTestPart(getPart('stepLeft'), pt.x, pt.y)) {
      slideBand(-1, 'Pointer (-)');
      return;
    }
    if (hitTestPart(getPart('stepRight'), pt.x, pt.y)) {
      slideBand(1, 'Pointer (+)');
      return;
    }
    if (hitTestPart(getPart('clutch'), pt.x, pt.y)) {
      toggleClutch('Pointer');
      return;
    }

    for (const part of state.parts) {
      if (hitTestPart(part, pt.x, pt.y)) {
        selectPart(part.id);
        if (part.id === 'bandSlider' || part.id === 'crank') {
          pointerDrag.active = true;
          pointerDrag.partId = part.id;
          pointerDrag.anchorX = pt.x;
          pointerDrag.pointerId = e.pointerId;
          canvas.setPointerCapture?.(e.pointerId);
        } else {
          statusLine.textContent = `Selected: ${part.label} (${part.state})`;
        }
        return;
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = mapPointerToLogical(e.clientX, e.clientY);
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;
    state.pointer.inside = true;

    if (pointerDrag.active && pointerDrag.pointerId === e.pointerId) {
      const dx = pt.x - pointerDrag.anchorX;
      if (Math.abs(dx) >= BAND_STEP_PX) {
        const steps = dx > 0 ? 1 : -1;
        slideBand(steps, 'Pointer drag');
        pointerDrag.anchorX += steps * BAND_STEP_PX;
      }
    }
  });

  canvas.addEventListener('pointerup', () => clearHeldInput());
  canvas.addEventListener('pointercancel', () => clearHeldInput());
  canvas.addEventListener('pointerleave', () => {
    state.pointer.inside = false;
  });

  // Keyboard input mapped to exact same actions as pointer
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return; // One press = exactly one notch step
    heldKeys.add(e.code);

    if (e.code === 'Enter' && !state.started) {
      e.preventDefault();
      startGame();
      return;
    }
    if (!state.started) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      slideBand(-1, 'Key');
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      slideBand(1, 'Key');
    } else if (e.code === 'Space' || e.code === 'KeyC') {
      e.preventDefault();
      toggleClutch('Key');
    } else if (e.code === 'Tab') {
      e.preventDefault();
      cycleSelection();
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      resetGame();
    }
  });

  window.addEventListener('keyup', (e) => {
    heldKeys.delete(e.code);
  });

  // Clear ALL held input when focus is lost or tab hidden
  window.addEventListener('blur', clearHeldInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearHeldInput();
  });

  window.addEventListener('resize', fitCanvasToWindow);
  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', resetGame);

  fitCanvasToWindow();
  state.rafId = window.requestAnimationFrame(frame);
})();
