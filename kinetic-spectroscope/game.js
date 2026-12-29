(() => {
  'use strict';

  /* -------------------------------------------------------------------------- */
  /*  Constants & Spectral Colour Bitmask System                                */
  /* -------------------------------------------------------------------------- */
  const LOGICAL_W = 960;
  const LOGICAL_H = 580;
  const COLS = 11;
  const ROWS = 7;
  const CELL = 76;
  const BOARD_X = (LOGICAL_W - COLS * CELL) / 2;
  const BOARD_Y = (LOGICAL_H - ROWS * CELL) / 2;

  const DIR = {
    E: { dx: 1, dy: 0 },
    W: { dx: -1, dy: 0 },
    N: { dx: 0, dy: -1 },
    S: { dx: 0, dy: 1 },
  };

  // RGB Bitmask: R=1, G=2, B=4
  const COLOR = {
    R: 1,
    G: 2,
    B: 4,
    Y: 3, // R + G
    M: 5, // R + B
    C: 6, // G + B
    W: 7, // R + G + B
  };

  const COLOR_META = {
    1: { name: 'Red', hex: '#ff3b5c', glow: '#ff708a', lines: [0.3] },
    2: { name: 'Green', hex: '#2ef08a', glow: '#85ffbd', lines: [0.5] },
    4: { name: 'Blue', hex: '#38b6ff', glow: '#8fd5ff', lines: [0.72] },
    3: { name: 'Yellow', hex: '#ffe14d', glow: '#fff199', lines: [0.3, 0.5] },
    5: { name: 'Magenta', hex: '#ff4fe8', glow: '#ff9cf3', lines: [0.3, 0.72] },
    6: { name: 'Cyan', hex: '#3df5ff', glow: '#a6fbff', lines: [0.5, 0.72] },
    7: { name: 'White', hex: '#fff8e8', glow: '#ffffff', lines: [0.28, 0.5, 0.72] },
  };

  // Reflection tables for '/' (ori=0) and '\' (ori=1)
  const REFLECT_SLASH = { E: 'N', N: 'E', W: 'S', S: 'W' };
  const REFLECT_BACK = { E: 'S', S: 'E', W: 'N', N: 'W' };

  const STORAGE_KEY = 'kinetic_spectroscope_best_v1';

  /* -------------------------------------------------------------------------- */
  /*  5 Handcrafted, Mathematically Verified Solvable Levels                    */
  /* -------------------------------------------------------------------------- */
  const LEVELS = [
    {
      name: 'First Refraction',
      timeLimit: 60,
      parMoves: 2,
      hint: 'Click both brass mirrors to bend the Red laser into the target receptor.',
      emitters: [{ x: 1, y: 3, dir: 'E', color: COLOR.R }],
      mirrors: [
        { x: 5, y: 3, ori: 1 }, // solve -> 0 ('/')
        { x: 5, y: 1, ori: 1 }, // solve -> 0 ('/')
      ],
      splitters: [],
      walls: [
        { x: 7, y: 3 },
        { x: 7, y: 4 },
      ],
      targets: [{ x: 9, y: 1, color: COLOR.R }],
    },
    {
      name: 'Chromatic Cross',
      timeLimit: 75,
      parMoves: 3,
      hint: 'Overlap the Red and Blue rays inside the detector to forge Magenta!',
      emitters: [
        { x: 1, y: 1, dir: 'E', color: COLOR.R },
        { x: 1, y: 5, dir: 'E', color: COLOR.B },
      ],
      mirrors: [
        { x: 6, y: 1, ori: 0 }, // solve -> 1 ('\')
        { x: 3, y: 5, ori: 1 }, // solve -> 0 ('/')
        { x: 3, y: 3, ori: 1 }, // solve -> 0 ('/')
      ],
      splitters: [],
      walls: [{ x: 8, y: 1 }],
      targets: [{ x: 6, y: 3, color: COLOR.M }],
    },
    {
      name: 'Prism Split',
      timeLimit: 90,
      parMoves: 3,
      hint: 'Beam Splitters let light pass straight through AND reflect a copy at 90°.',
      emitters: [{ x: 0, y: 3, dir: 'E', color: COLOR.G }],
      mirrors: [
        { x: 4, y: 1, ori: 1 }, // solve -> 0 ('/')
        { x: 8, y: 3, ori: 0 }, // solve -> 1 ('\')
      ],
      splitters: [{ x: 4, y: 3, ori: 1 }], // solve -> 0 ('/')
      walls: [
        { x: 6, y: 2 },
        { x: 6, y: 5 },
      ],
      targets: [
        { x: 9, y: 1, color: COLOR.G },
        { x: 8, y: 5, color: COLOR.G },
      ],
    },
    {
      name: 'Spectral Synthesis',
      timeLimit: 105,
      parMoves: 5,
      hint: 'Split the Green beam to mix Yellow (R+G) above and Cyan (G+B) below.',
      emitters: [
        { x: 0, y: 3, dir: 'E', color: COLOR.G },
        { x: 1, y: 0, dir: 'E', color: COLOR.R },
        { x: 2, y: 6, dir: 'N', color: COLOR.B },
      ],
      mirrors: [
        { x: 5, y: 1, ori: 1 }, // solve -> 0 ('/')
        { x: 8, y: 3, ori: 0 }, // solve -> 1 ('\')
        { x: 8, y: 0, ori: 0 }, // solve -> 1 ('\')
        { x: 2, y: 5, ori: 1 }, // solve -> 0 ('/')
      ],
      splitters: [{ x: 5, y: 3, ori: 1 }], // solve -> 0 ('/')
      walls: [
        { x: 4, y: 6 },
        { x: 6, y: 2 },
      ],
      targets: [
        { x: 8, y: 1, color: COLOR.Y },
        { x: 8, y: 5, color: COLOR.C },
      ],
    },
    {
      name: 'Grand Spectroscope',
      timeLimit: 120,
      parMoves: 6,
      hint: 'Synthesize White (R+G+B) and Magenta (R+B) simultaneously!',
      emitters: [
        { x: 0, y: 3, dir: 'E', color: COLOR.R },
        { x: 10, y: 1, dir: 'W', color: COLOR.G },
        { x: 10, y: 5, dir: 'W', color: COLOR.B },
      ],
      mirrors: [
        { x: 3, y: 5, ori: 0 }, // solve -> 1 ('\')
        { x: 7, y: 1, ori: 1 }, // solve -> 0 ('/')
        { x: 9, y: 3, ori: 0 }, // solve -> 1 ('\')
      ],
      splitters: [
        { x: 3, y: 3, ori: 0 }, // solve -> 1 ('\')
        { x: 9, y: 5, ori: 0 }, // solve -> 1 ('\')
      ],
      walls: [
        { x: 1, y: 5 },
        { x: 5, y: 1 },
        { x: 7, y: 4 },
      ],
      targets: [
        { x: 7, y: 3, color: COLOR.W },
        { x: 7, y: 5, color: COLOR.M },
      ],
    },
  ];

  /* -------------------------------------------------------------------------- */
  /*  Procedural Web Audio Synthesizer (Zero External Files)                    */
  /* -------------------------------------------------------------------------- */
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', gainPeak = 0.08, delay = 0) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxRotate() {
    playTone(460, 0.075, 'triangle', 0.06);
    playTone(690, 0.05, 'sine', 0.03, 0.02);
  }

  function sfxLockTarget() {
    playTone(587.33, 0.22, 'sine', 0.09);
    playTone(880, 0.28, 'triangle', 0.07, 0.06);
  }

  function sfxLevelClear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, 0.34, 'triangle', 0.085, i * 0.09);
    });
  }

  function sfxGameOver() {
    [320, 260, 200].forEach((f, i) => {
      playTone(f, 0.28, 'sawtooth', 0.045, i * 0.14);
    });
  }

  function sfxTick() {
    playTone(980, 0.045, 'square', 0.025);
  }

  /* -------------------------------------------------------------------------- */
  /*  DOM References                                                            */
  /* -------------------------------------------------------------------------- */
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const stageContainer = document.querySelector('.stage-container');

  const levelLabel = document.getElementById('level-label');
  const scoreVal = document.getElementById('score-val');
  const movesVal = document.getElementById('moves-val');
  const timerVal = document.getElementById('timer-val');
  const timerBox = document.getElementById('timer-box');
  const hintText = document.getElementById('hint-text');
  const bestScoreNote = document.getElementById('best-score-note');
  const levelPills = document.getElementById('level-pills');

  const overlays = {
    start: document.getElementById('start-overlay'),
    help: document.getElementById('help-overlay'),
    clear: document.getElementById('clear-overlay'),
    gameover: document.getElementById('gameover-overlay'),
    victory: document.getElementById('victory-overlay'),
  };

  /* -------------------------------------------------------------------------- */
  /*  Game State                                                                */
  /* -------------------------------------------------------------------------- */
  const state = {
    mode: 'menu', // 'menu' | 'playing' | 'clear' | 'gameover' | 'victory'
    levelIndex: 0,
    score: 0,
    bestScore: Number(localStorage.getItem(STORAGE_KEY) || 0) || 0,
    moves: 0,
    timeLeft: 60,
    lastTickSec: -1,
    elapsed: 0,
    lastFrameMs: 0,
    clearDelay: 0,
    hoverCell: null,
    selectedLevelFromMenu: 0,

    emitters: [],
    mirrors: [],
    splitters: [],
    walls: [],
    targets: [],
    segments: [],
    particles: [],
    motes: [],
  };

  // Seed atmospheric dust motes
  for (let i = 0; i < 42; i++) {
    state.motes.push({
      x: Math.random() * LOGICAL_W,
      y: Math.random() * LOGICAL_H,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 10,
      r: 0.8 + Math.random() * 1.8,
      a: 0.14 + Math.random() * 0.25,
    });
  }

  function showOverlay(name) {
    for (const [k, el] of Object.entries(overlays)) {
      el.classList.toggle('visible', k === name);
    }
  }

  function cellCenter(cx, cy) {
    return {
      x: BOARD_X + cx * CELL + CELL / 2,
      y: BOARD_Y + cy * CELL + CELL / 2,
    };
  }

  function oriToAngle(ori) {
    // 0 -> '/' (-45 deg), 1 -> '\' (+45 deg)
    return ori === 0 ? -Math.PI / 4 : Math.PI / 4;
  }

  function buildLevelPills() {
    levelPills.innerHTML = '';
    LEVELS.forEach((_, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill${i === state.selectedLevelFromMenu ? ' active' : ''}`;
      btn.textContent = String(i + 1);
      btn.addEventListener('click', () => {
        state.selectedLevelFromMenu = i;
        buildLevelPills();
      });
      levelPills.appendChild(btn);
    });
    bestScoreNote.textContent = `Best Score: ${state.bestScore}`;
  }

  function loadLevel(index, keepScore = true) {
    const def = LEVELS[index];
    state.levelIndex = index;
    state.mode = 'playing';
    if (!keepScore) state.score = 0;
    state.moves = 0;
    state.timeLeft = def.timeLimit;
    state.lastTickSec = -1;
    state.clearDelay = 0;
    state.particles = [];

    state.emitters = def.emitters.map((e) => ({ ...e }));
    state.mirrors = def.mirrors.map((m) => ({
      ...m,
      visualAngle: oriToAngle(m.ori),
      targetAngle: oriToAngle(m.ori),
      pulse: 0,
    }));
    state.splitters = def.splitters.map((s) => ({
      ...s,
      visualAngle: oriToAngle(s.ori),
      targetAngle: oriToAngle(s.ori),
      pulse: 0,
    }));
    state.walls = def.walls.map((w) => ({ ...w }));
    state.targets = def.targets.map((t) => ({
      ...t,
      received: 0,
      charge: 0,
      locked: false,
    }));

    levelLabel.textContent = `Level ${index + 1} / ${LEVELS.length} • ${def.name}`;
    hintText.textContent = def.hint;
    showOverlay(null);
    updateHud();
    traceBeams();
  }

  function updateHud() {
    scoreVal.textContent = String(state.score);
    movesVal.textContent = String(state.moves);
    const sec = Math.max(0, Math.ceil(state.timeLeft));
    timerVal.textContent = `${sec}s`;
    timerBox.classList.toggle('warn', state.mode === 'playing' && sec <= 20 && sec > 10);
    timerBox.classList.toggle('danger', state.mode === 'playing' && sec <= 10);
  }

  /* -------------------------------------------------------------------------- */
  /*  Optical Ray Tracing Engine                                                */
  /* -------------------------------------------------------------------------- */
  function traceBeams() {
    state.segments = [];
    for (const t of state.targets) t.received = 0;

    const queue = state.emitters.map((e) => ({
      x: e.x,
      y: e.y,
      dir: e.dir,
      color: e.color,
      depth: 0,
    }));

    const visited = new Set();
    const maxBounces = 28;

    while (queue.length > 0) {
      const ray = queue.shift();
      if (ray.depth > maxBounces) continue;

      const key = `${ray.x},${ray.y},${ray.dir},${ray.color}`;
      if (visited.has(key)) continue;
      visited.add(key);

      const vec = DIR[ray.dir];
      const nextX = ray.x + vec.dx;
      const nextY = ray.y + vec.dy;

      // Record segment reaching board edge if outside
      if (nextX < 0 || nextX >= COLS || nextY < 0 || nextY >= ROWS) {
        const start = cellCenter(ray.x, ray.y);
        const end = {
          x: start.x + vec.dx * (CELL * 0.54),
          y: start.y + vec.dy * (CELL * 0.54),
        };
        state.segments.push({ x1: start.x, y1: start.y, x2: end.x, y2: end.y, color: ray.color });
        continue;
      }

      const start = cellCenter(ray.x, ray.y);
      const end = cellCenter(nextX, nextY);
      state.segments.push({ x1: start.x, y1: start.y, x2: end.x, y2: end.y, color: ray.color });

      // Wall stops beam
      if (state.walls.some((w) => w.x === nextX && w.y === nextY)) {
        continue;
      }

      // Target absorbs light colour (and lets beam pass cleanly through!)
      const target = state.targets.find((t) => t.x === nextX && t.y === nextY);
      if (target) {
        target.received |= ray.color;
      }

      // Mirror bends ray 90°
      const mirror = state.mirrors.find((m) => m.x === nextX && m.y === nextY);
      if (mirror) {
        const newDir = mirror.ori === 0 ? REFLECT_SLASH[ray.dir] : REFLECT_BACK[ray.dir];
        queue.push({ x: nextX, y: nextY, dir: newDir, color: ray.color, depth: ray.depth + 1 });
        continue;
      }

      // Splitter passes straight AND reflects 90° copy
      const splitter = state.splitters.find((s) => s.x === nextX && s.y === nextY);
      if (splitter) {
        const newDir = splitter.ori === 0 ? REFLECT_SLASH[ray.dir] : REFLECT_BACK[ray.dir];
        queue.push({ x: nextX, y: nextY, dir: ray.dir, color: ray.color, depth: ray.depth + 1 });
        queue.push({ x: nextX, y: nextY, dir: newDir, color: ray.color, depth: ray.depth + 1 });
        continue;
      }

      // Otherwise continue straight
      queue.push({ x: nextX, y: nextY, dir: ray.dir, color: ray.color, depth: ray.depth + 1 });
    }
  }

  function spawnBurst(x, y, hexColor, count = 22) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const sp = 60 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        r: 2 + Math.random() * 2.8,
        color: hexColor,
      });
    }
  }

  function saveBestScore() {
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      localStorage.setItem(STORAGE_KEY, String(state.bestScore));
    }
  }

  function triggerLevelClear() {
    const def = LEVELS[state.levelIndex];
    const timeBonus = Math.round(state.timeLeft) * 15;
    const parBonus = state.moves <= def.parMoves ? 300 : Math.max(50, 260 - (state.moves - def.parMoves) * 35);
    const levelBonus = 400 + timeBonus + parBonus;
    state.score += levelBonus;
    saveBestScore();
    sfxLevelClear();
    updateHud();

    if (state.levelIndex >= LEVELS.length - 1) {
      state.mode = 'victory';
      document.getElementById('victory-score').textContent = String(state.score);
      document.getElementById('victory-best').textContent = String(state.bestScore);
      showOverlay('victory');
    } else {
      state.mode = 'clear';
      document.getElementById('clear-title').textContent = `${def.name} Complete!`;
      document.getElementById('clear-time').textContent = `${Math.ceil(state.timeLeft)}s`;
      document.getElementById('clear-moves').textContent = String(state.moves);
      document.getElementById('clear-bonus').textContent = `+${levelBonus}`;
      document.getElementById('clear-score').textContent = String(state.score);
      showOverlay('clear');
    }
  }

  function triggerGameOver() {
    state.mode = 'gameover';
    saveBestScore();
    sfxGameOver();
    document.getElementById('over-level').textContent = String(state.levelIndex + 1);
    document.getElementById('over-score').textContent = String(state.score);
    showOverlay('gameover');
  }

  /* -------------------------------------------------------------------------- */
  /*  Update Loop                                                               */
  /* -------------------------------------------------------------------------- */
  function update(dt) {
    state.elapsed += dt;

    // Ambient floating dust motes
    for (const m of state.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < 0) m.x = LOGICAL_W;
      if (m.x > LOGICAL_W) m.x = 0;
      if (m.y < 0) m.y = LOGICAL_H;
      if (m.y > LOGICAL_H) m.y = 0;
    }

    // Spring-interpolate mirrors & splitters
    const lerp = 1 - Math.exp(-16 * dt);
    for (const item of [...state.mirrors, ...state.splitters]) {
      item.visualAngle += (item.targetAngle - item.visualAngle) * lerp;
      item.pulse = Math.max(0, item.pulse - dt * 3.5);
    }

    // Update celebration particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-2.8 * dt);
      p.vy *= Math.exp(-2.8 * dt);
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    if (state.mode !== 'playing') return;

    // Countdown timer
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    const sec = Math.ceil(state.timeLeft);
    if (sec <= 10 && sec > 0 && sec !== state.lastTickSec) {
      state.lastTickSec = sec;
      sfxTick();
    }
    updateHud();

    if (state.timeLeft <= 0) {
      triggerGameOver();
      return;
    }

    // Charge target receptors when receiving exact matching colour
    let allLocked = state.targets.length > 0;
    for (const t of state.targets) {
      const matched = t.received === t.color;
      if (matched) {
        t.charge = Math.min(1, t.charge + dt * 2.1);
        if (t.charge >= 1 && !t.locked) {
          t.locked = true;
          const pos = cellCenter(t.x, t.y);
          spawnBurst(pos.x, pos.y, COLOR_META[t.color].hex, 26);
          sfxLockTarget();
        }
      } else {
        t.locked = false;
        t.charge = Math.max(0, t.charge - dt * 1.4);
      }
      if (!t.locked) allLocked = false;
    }

    if (allLocked) {
      state.clearDelay += dt;
      if (state.clearDelay >= 0.45) {
        triggerLevelClear();
      }
    } else {
      state.clearDelay = 0;
    }
  }

  /* -------------------------------------------------------------------------- */
  /*  Rendering Engine                                                          */
  /* -------------------------------------------------------------------------- */
  function drawBackground() {
    const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    bg.addColorStop(0, '#070b1a');
    bg.addColorStop(0.55, '#0c1430');
    bg.addColorStop(1, '#101a3a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle radial optical bloom
    const glow = ctx.createRadialGradient(LOGICAL_W / 2, LOGICAL_H / 2, 40, LOGICAL_W / 2, LOGICAL_H / 2, 520);
    glow.addColorStop(0, 'rgba(64, 108, 210, 0.16)');
    glow.addColorStop(1, 'rgba(7, 11, 26, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Optical breadboard plate
    ctx.fillStyle = 'rgba(12, 18, 38, 0.88)';
    ctx.fillRect(BOARD_X - 8, BOARD_Y - 8, COLS * CELL + 16, ROWS * CELL + 16);
    ctx.strokeStyle = 'rgba(240, 198, 108, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X - 8, BOARD_Y - 8, COLS * CELL + 16, ROWS * CELL + 16);

    // Grid lines + mounting screw holes
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const px = BOARD_X + x * CELL;
        const py = BOARD_Y + y * CELL;
        ctx.strokeStyle = 'rgba(104, 134, 200, 0.13)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, CELL, CELL);

        // Hover highlight for clickable optics
        if (state.hoverCell && state.hoverCell.x === x && state.hoverCell.y === y) {
          const isInteractive =
            state.mirrors.some((m) => m.x === x && m.y === y) ||
            state.splitters.some((s) => s.x === x && s.y === y);
          if (isInteractive) {
            ctx.fillStyle = 'rgba(240, 198, 108, 0.11)';
            ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
            ctx.strokeStyle = 'rgba(240, 198, 108, 0.6)';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(px + 3, py + 3, CELL - 6, CELL - 6);
          }
        }

        // Optical bench threaded mounting dot
        ctx.fillStyle = 'rgba(150, 178, 232, 0.14)';
        ctx.beginPath();
        ctx.arc(px + CELL / 2, py + CELL / 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating dust motes
    for (const m of state.motes) {
      ctx.fillStyle = `rgba(210, 228, 255, ${m.a})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBeams() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (const seg of state.segments) {
      const meta = COLOR_META[seg.color];

      // Outer wide atmospheric bloom
      ctx.strokeStyle = meta.hex;
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Mid vivid beam
      ctx.strokeStyle = meta.hex;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Bright core filament
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Traveling photon pulse along segment
      const t = (state.elapsed * 2.1) % 1;
      const px = seg.x1 + (seg.x2 - seg.x1) * t;
      const py = seg.y1 + (seg.y2 - seg.y1) * t;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawWalls() {
    for (const w of state.walls) {
      const c = cellCenter(w.x, w.y);
      const sz = 52;
      ctx.fillStyle = '#1b243f';
      ctx.strokeStyle = '#4e6394';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(c.x - sz / 2, c.y - sz / 2, sz, sz, 7);
      ctx.fill();
      ctx.stroke();

      // Diagonal hazard/obsidian hatch
      ctx.strokeStyle = 'rgba(130, 156, 210, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x - 16, c.y + 16);
      ctx.lineTo(c.x + 16, c.y - 16);
      ctx.moveTo(c.x - 16, c.y);
      ctx.lineTo(c.x, c.y - 16);
      ctx.moveTo(c.x, c.y + 16);
      ctx.lineTo(c.x + 16, c.y);
      ctx.stroke();
    }
  }

  function drawEmitters() {
    for (const e of state.emitters) {
      const c = cellCenter(e.x, e.y);
      const meta = COLOR_META[e.color];
      const ang = Math.atan2(DIR[e.dir].dy, DIR[e.dir].dx);

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(ang);

      // Soft aperture halo
      const halo = ctx.createRadialGradient(14, 0, 2, 14, 0, 32);
      halo.addColorStop(0, meta.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.globalAlpha = 0.5 + 0.15 * Math.sin(state.elapsed * 5);
      ctx.beginPath();
      ctx.arc(14, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Brushed brass housing
      ctx.fillStyle = '#263255';
      ctx.strokeStyle = '#e8be6c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-22, -20, 38, 40, 8);
      ctx.fill();
      ctx.stroke();

      // Nozzle barrel
      ctx.fillStyle = '#18213d';
      ctx.fillRect(10, -10, 14, 20);
      ctx.strokeStyle = meta.hex;
      ctx.lineWidth = 2;
      ctx.strokeRect(10, -10, 14, 20);

      // Coloured crystal core
      ctx.fillStyle = meta.hex;
      ctx.beginPath();
      ctx.arc(-2, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-4, -2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawMirrorsAndSplitters() {
    // Standard reflective brass mirrors
    for (const m of state.mirrors) {
      const c = cellCenter(m.x, m.y);
      ctx.save();
      ctx.translate(c.x, c.y);

      // Base brass mounting ring
      ctx.fillStyle = 'rgba(18, 27, 52, 0.9)';
      ctx.strokeStyle = `rgba(240, 198, 108, ${0.42 + m.pulse * 0.5})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + m.pulse * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(m.visualAngle);

      // Backing plate
      ctx.fillStyle = '#8b682c';
      ctx.fillRect(-26, -5.5, 52, 11);

      // Reflective silver-blue mirror face
      ctx.fillStyle = '#d7efff';
      ctx.fillRect(-25, -2.5, 50, 5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-24, -1.5);
      ctx.lineTo(24, -1.5);
      ctx.stroke();

      ctx.restore();
    }

    // Semi-silvered crystalline beam splitters
    for (const s of state.splitters) {
      const c = cellCenter(s.x, s.y);
      ctx.save();
      ctx.translate(c.x, c.y);

      ctx.fillStyle = 'rgba(18, 29, 58, 0.85)';
      ctx.strokeStyle = `rgba(92, 218, 255, ${0.55 + s.pulse * 0.45})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 27 + s.pulse * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(s.visualAngle);

      // Translucent glass prism plate
      ctx.fillStyle = 'rgba(116, 224, 255, 0.34)';
      ctx.strokeStyle = '#b8f3ff';
      ctx.lineWidth = 2;
      ctx.fillRect(-26, -6, 52, 12);
      ctx.strokeRect(-26, -6, 52, 12);

      // Dashed semi-silvered midline
      ctx.strokeStyle = '#ffffff';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    }
  }

  function drawTargets() {
    for (const t of state.targets) {
      const c = cellCenter(t.x, t.y);
      const meta = COLOR_META[t.color];
      const wrongHit = t.received !== 0 && t.received !== t.color;

      // Ambient glow when matched
      if (t.charge > 0.01) {
        const g = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 42);
        g.addColorStop(0, meta.glow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.25 + t.charge * 0.45;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Outer housing ring
      ctx.fillStyle = '#0e162e';
      ctx.strokeStyle = t.locked ? '#35e69a' : wrongHit ? '#ff647e' : meta.hex;
      ctx.lineWidth = t.locked ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Charge progress arc
      if (t.charge > 0) {
        ctx.strokeStyle = t.locked ? '#6ef5be' : '#fff5d6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 31, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t.charge);
        ctx.stroke();
      }

      // Target colour gem core + absorption line pattern pips
      ctx.fillStyle = meta.hex;
      ctx.globalAlpha = t.locked ? 1 : 0.35 + t.charge * 0.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Crisp colour letter badge for colour-blind accessibility
      const shortTag = meta.name[0];
      ctx.fillStyle = '#050814';
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(shortTag, c.x, c.y + 0.5);

      // Tiny absorption pattern label under target
      ctx.fillStyle = t.locked ? '#6ef5be' : '#cddaf5';
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(t.locked ? 'LOCKED' : meta.name.toUpperCase(), c.x, c.y + 42);
    }
  }

  function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    drawBackground();
    drawBeams();
    drawWalls();
    drawEmitters();
    drawMirrorsAndSplitters();
    drawTargets();
    drawParticles();
  }

  /* -------------------------------------------------------------------------- */
  /*  Responsive Canvas & Pointer Coordinate Mapping                            */
  /* -------------------------------------------------------------------------- */
  function resizeCanvas() {
    const availW = Math.max(280, stageContainer.clientWidth);
    const availH = Math.max(180, stageContainer.clientHeight);
    const aspect = LOGICAL_W / LOGICAL_H;

    let cssW = availW;
    let cssH = cssW / aspect;
    if (cssH > availH) {
      cssH = availH;
      cssW = cssH * aspect;
    }

    canvas.style.width = `${Math.floor(cssW)}px`;
    canvas.style.height = `${Math.floor(cssH)}px`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_W * dpr);
    canvas.height = Math.round(LOGICAL_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function pointerToCell(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    const ly = ((clientY - rect.top) / rect.height) * LOGICAL_H;
    const gx = Math.floor((lx - BOARD_X) / CELL);
    const gy = Math.floor((ly - BOARD_Y) / CELL);
    if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return null;
    return { x: gx, y: gy };
  }

  function handleBoardClick(e) {
    if (state.mode !== 'playing') return;
    ensureAudio();
    const cell = pointerToCell(e.clientX, e.clientY);
    if (!cell) return;

    const mirror = state.mirrors.find((m) => m.x === cell.x && m.y === cell.y);
    if (mirror) {
      mirror.ori = mirror.ori === 0 ? 1 : 0;
      mirror.targetAngle = oriToAngle(mirror.ori);
      mirror.pulse = 1;
      state.moves += 1;
      sfxRotate();
      traceBeams();
      updateHud();
      return;
    }

    const splitter = state.splitters.find((s) => s.x === cell.x && s.y === cell.y);
    if (splitter) {
      splitter.ori = splitter.ori === 0 ? 1 : 0;
      splitter.targetAngle = oriToAngle(splitter.ori);
      splitter.pulse = 1;
      state.moves += 1;
      sfxRotate();
      traceBeams();
      updateHud();
    }
  }

  /* -------------------------------------------------------------------------- */
  /*  Main Animation Loop                                                       */
  /* -------------------------------------------------------------------------- */
  function frame(nowMs) {
    if (!state.lastFrameMs) state.lastFrameMs = nowMs;
    const dt = Math.min((nowMs - state.lastFrameMs) / 1000, 0.05);
    state.lastFrameMs = nowMs;

    update(dt);
    render();
    window.requestAnimationFrame(frame);
  }

  /* -------------------------------------------------------------------------- */
  /*  Event Wiring                                                              */
  /* -------------------------------------------------------------------------- */
  canvas.addEventListener('pointerdown', handleBoardClick);
  canvas.addEventListener('pointermove', (e) => {
    state.hoverCell = pointerToCell(e.clientX, e.clientY);
    const overInteractive =
      state.mode === 'playing' &&
      state.hoverCell &&
      (state.mirrors.some((m) => m.x === state.hoverCell.x && m.y === state.hoverCell.y) ||
        state.splitters.some((s) => s.x === state.hoverCell.x && s.y === state.hoverCell.y));
    canvas.style.cursor = overInteractive ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerleave', () => {
    state.hoverCell = null;
  });

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && state.mode === 'playing') {
      loadLevel(state.levelIndex, true);
    } else if (e.code === 'KeyM') {
      muted = !muted;
      document.getElementById('mute-btn').textContent = muted ? '🔇' : '🔊';
    } else if (e.code === 'Escape' && overlays.help.classList.contains('visible')) {
      showOverlay(state.mode === 'menu' ? 'start' : null);
    }
  });

  document.getElementById('play-btn').addEventListener('click', () => {
    ensureAudio();
    loadLevel(state.selectedLevelFromMenu, false);
  });
  document.getElementById('start-help-btn').addEventListener('click', () => showOverlay('help'));
  document.getElementById('help-btn').addEventListener('click', () => showOverlay('help'));
  document.getElementById('close-help-btn').addEventListener('click', () => {
    showOverlay(state.mode === 'menu' ? 'start' : null);
  });
  document.getElementById('restart-btn').addEventListener('click', () => {
    if (state.mode !== 'menu') loadLevel(state.levelIndex, true);
  });
  document.getElementById('menu-btn').addEventListener('click', () => {
    state.mode = 'menu';
    buildLevelPills();
    showOverlay('start');
  });
  document.getElementById('next-level-btn').addEventListener('click', () => {
    loadLevel(state.levelIndex + 1, true);
  });
  document.getElementById('replay-level-btn').addEventListener('click', () => {
    loadLevel(state.levelIndex, true);
  });
  document.getElementById('over-retry-btn').addEventListener('click', () => {
    loadLevel(state.levelIndex, true);
  });
  document.getElementById('over-menu-btn').addEventListener('click', () => {
    state.mode = 'menu';
    buildLevelPills();
    showOverlay('start');
  });
  document.getElementById('play-again-btn').addEventListener('click', () => {
    loadLevel(0, false);
  });
  document.getElementById('victory-menu-btn').addEventListener('click', () => {
    state.mode = 'menu';
    buildLevelPills();
    showOverlay('start');
  });
  document.getElementById('mute-btn').addEventListener('click', () => {
    muted = !muted;
    document.getElementById('mute-btn').textContent = muted ? '🔇' : '🔊';
  });

  // Boot with live animated optics board visible behind the Start Menu
  buildLevelPills();
  resizeCanvas();
  loadLevel(0, false);
  state.mode = 'menu';
  showOverlay('start');
  window.requestAnimationFrame(frame);
})();
