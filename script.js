import { Foley } from "./sound.js";
import { readHighScore, writeHighScore } from "./storage.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const ROOF_Y = H - 86;
const GRAVITY = 650;
const MAX_ACTIVE_PARCELS = 4;

const ui = {
  score: document.getElementById("score"),
  best: document.getElementById("best"),
  chain: document.getElementById("chain"),
  lives: document.getElementById("lives"),
  audioBtn: document.getElementById("audio-btn"),
  pauseBtn: document.getElementById("pause-btn"),
  sheet: document.getElementById("sheet"),
  sheetTitle: document.getElementById("sheet-title"),
  sheetCopy: document.getElementById("sheet-copy"),
  sheetScore: document.getElementById("sheet-score"),
  playBtn: document.getElementById("play-btn"),
};

const WRAPS = [
  { body: "#b83a2d", ribbon: "#ecc27a" },
  { body: "#4b7f5a", ribbon: "#f2e8d5" },
  { body: "#c49a52", ribbon: "#7a2c24" },
  { body: "#496a81", ribbon: "#ecc27a" },
  { body: "#7f4f63", ribbon: "#f2e8d5" },
];

const sfx = new Foley();

// Fixed background village geometry so it never flickers
const skyline = [
  { x: 0, w: 120, h: 118, gable: true, wins: [[26, 40], [72, 40]] },
  { x: 116, w: 96, h: 86, gable: false, wins: [[24, 30], [58, 30]] },
  { x: 208, w: 132, h: 132, gable: true, wins: [[34, 46], [80, 46], [56, 86]] },
  { x: 336, w: 110, h: 98, gable: false, wins: [[26, 36], [68, 36]] },
  { x: 444, w: 140, h: 140, gable: true, wins: [[34, 52], [86, 52]] },
  { x: 580, w: 108, h: 92, gable: false, wins: [[26, 32], [68, 32]] },
  { x: 684, w: 118, h: 124, gable: true, wins: [[30, 42], [74, 42]] },
];

const stars = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 197 + 23) % W,
  y: (i * 79 + 15) % (ROOF_Y - 120),
  r: i % 5 === 0 ? 1.8 : 1.1,
  twinkle: i * 1.13,
}));

const snow = Array.from({ length: 60 }, (_, i) => ({
  x: (i * 149) % W,
  y: (i * 93) % H,
  r: 1.1 + (i % 3) * 0.9,
  vy: 24 + (i % 4) * 11,
  sway: 0.6 + (i % 3) * 0.4,
  phase: i * 0.85,
}));

const game = {
  phase: "title", // title | running | paused | over
  score: 0,
  best: readHighScore(),
  chain: 1,
  lives: 3,
  clock: 0,
  dropDelay: 0,
  shake: 0,
  sleigh: { x: W / 2, y: 88, vx: 0, w: 80, h: 28 },
  parcels: [],
  flues: [],
  sparks: [],
  smoke: [],
  popups: [],
  keys: { left: false, right: false },
  dragging: false,
  targetX: null,
};

function makeFlues() {
  return [
    { x: 150, w: 66, h: 58, speed: 74, dir: 1, bounce: 0, smokeCd: 0.2 },
    { x: 400, w: 62, h: 66, speed: 92, dir: -1, bounce: 0, smokeCd: 0.5 },
    { x: 645, w: 66, h: 56, speed: 80, dir: 1, bounce: 0, smokeCd: 0.1 },
  ];
}

function padScore(n) {
  return String(Math.floor(n)).padStart(4, "0");
}

function updateHud() {
  ui.score.textContent = padScore(game.score);
  ui.best.textContent = padScore(game.best);
  ui.chain.textContent = `${game.chain}x`;
  ui.lives.textContent = game.lives > 0 ? Array(game.lives).fill("♦").join(" ") : "—";
  ui.lives.setAttribute("aria-label", `${game.lives} lives remaining`);
  ui.audioBtn.textContent = sfx.muted ? "SFX OFF" : "SFX ON";
  ui.pauseBtn.textContent = game.phase === "paused" ? "RESUME" : "PAUSE";
}

function resetRun() {
  game.score = 0;
  game.chain = 1;
  game.lives = 3;
  game.dropDelay = 0;
  game.shake = 0;
  game.sleigh.x = W / 2;
  game.sleigh.vx = 0;
  game.parcels = [];
  game.flues = makeFlues();
  game.sparks = [];
  game.smoke = [];
  game.popups = [];
  updateHud();
}

function startRun() {
  resetRun();
  game.phase = "running";
  ui.sheet.hidden = true;
  sfx.unlock();
}

function finishRun() {
  game.phase = "over";
  if (game.score > game.best) {
    game.best = game.score;
    writeHighScore(game.best);
  }
  updateHud();
  ui.sheetTitle.textContent = "Dawn Broke";
  ui.sheetCopy.textContent = "The sleigh is empty and the village is waking. Ready for another pass?";
  ui.sheetScore.textContent = `Delivered: ${game.score}  ·  Best: ${game.best}`;
  ui.sheetScore.hidden = false;
  ui.playBtn.textContent = "Fly Again";
  ui.sheet.hidden = false;
}

function togglePause() {
  if (game.phase === "running") {
    game.phase = "paused";
    ui.sheetTitle.textContent = "Paused";
    ui.sheetCopy.textContent = "Press P or click Resume when you're ready to continue.";
    ui.sheetScore.hidden = true;
    ui.playBtn.textContent = "Resume";
    ui.sheet.hidden = false;
    updateHud();
  } else if (game.phase === "paused") {
    game.phase = "running";
    ui.sheet.hidden = true;
    updateHud();
  }
}

function emitSparks(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * Math.random() + (Math.random() - 0.5) * 0.4;
    const spd = 70 + Math.random() * 140;
    game.sparks.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 30,
      size: 2.5 + Math.random() * 3.5,
      color,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
    });
  }
}

function floatText(x, y, text, color) {
  game.popups.push({ x, y, text, color, vy: -48, life: 0.9 });
}

function releaseParcel() {
  if (game.phase !== "running" || game.dropDelay > 0) return;
  if (game.parcels.length >= MAX_ACTIVE_PARCELS) return;

  const wrap = WRAPS[Math.floor(Math.random() * WRAPS.length)];
  game.parcels.push({
    x: game.sleigh.x,
    y: game.sleigh.y + 18,
    vx: game.sleigh.vx * 0.32,
    vy: 130,
    size: 22,
    rot: 0,
    spin: (Math.random() - 0.5) * 3.6,
    body: wrap.body,
    ribbon: wrap.ribbon,
  });

  game.dropDelay = 0.28;
  sfx.drop();
}

function loseLife(x, y, label) {
  game.chain = 1;
  game.lives -= 1;
  game.shake = 0.22;
  sfx.thud();
  emitSparks(x, y, "#d97a68", 10);
  floatText(x, y - 14, label, "#e58975");
  updateHud();
  if (game.lives <= 0) finishRun();
}

function step(dt) {
  game.clock += dt;

  // Ambient snow keeps drifting even on title/pause
  for (const f of snow) {
    f.y += f.vy * dt;
    f.x += Math.sin(game.clock * f.sway + f.phase) * 14 * dt;
    if (f.y > H) {
      f.y = -6;
      f.x = Math.random() * W;
    }
    if (f.x < 0) f.x += W;
    if (f.x > W) f.x -= W;
  }

  if (game.phase !== "running") return;

  if (game.dropDelay > 0) game.dropDelay = Math.max(0, game.dropDelay - dt);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt);

  // Sleigh steering
  const accel = 2300;
  const maxVx = 460;
  const dir = (game.keys.right ? 1 : 0) - (game.keys.left ? 1 : 0);

  if (dir !== 0) {
    game.sleigh.vx = Math.max(-maxVx, Math.min(maxVx, game.sleigh.vx + dir * accel * dt));
  } else if (game.dragging && game.targetX !== null) {
    const delta = game.targetX - game.sleigh.x;
    game.sleigh.vx = Math.max(-maxVx, Math.min(maxVx, delta * 9.5));
  } else {
    game.sleigh.vx *= Math.pow(0.0018, dt);
    if (Math.abs(game.sleigh.vx) < 3) game.sleigh.vx = 0;
  }

  game.sleigh.x += game.sleigh.vx * dt;
  const pad = game.sleigh.w * 0.5 + 18;
  if (game.sleigh.x < pad) {
    game.sleigh.x = pad;
    game.sleigh.vx = 0;
  } else if (game.sleigh.x > W - pad) {
    game.sleigh.x = W - pad;
    game.sleigh.vx = 0;
  }

  // Chimney patrol + rising smoke
  const pace = 1 + Math.min(game.score / 2600, 1.05);
  for (const fl of game.flues) {
    fl.x += fl.speed * fl.dir * pace * dt;
    const hw = fl.w * 0.5;
    if (fl.x - hw < 26) {
      fl.x = 26 + hw;
      fl.dir = 1;
    } else if (fl.x + hw > W - 26) {
      fl.x = W - 26 - hw;
      fl.dir = -1;
    }
    if (fl.bounce > 0) fl.bounce = Math.max(0, fl.bounce - dt * 4);

    fl.smokeCd -= dt;
    if (fl.smokeCd <= 0) {
      fl.smokeCd = 0.28 + Math.random() * 0.22;
      game.smoke.push({
        x: fl.x + (Math.random() - 0.5) * 14,
        y: ROOF_Y - fl.h - 4,
        r: 5 + Math.random() * 4,
        vy: -22 - Math.random() * 14,
        vx: 10 + Math.random() * 10,
        life: 1.4,
        maxLife: 1.4,
      });
    }
  }

  // Falling parcels & collision checks
  for (let i = game.parcels.length - 1; i >= 0; i--) {
    const p = game.parcels[i];
    p.vy += GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;

    const half = p.size * 0.5;
    if (p.x - half < 10) {
      p.x = 10 + half;
      p.vx = Math.abs(p.vx) * 0.4;
    } else if (p.x + half > W - 10) {
      p.x = W - 10 - half;
      p.vx = -Math.abs(p.vx) * 0.4;
    }

    let scored = false;
    for (const fl of game.flues) {
      const top = ROOF_Y - fl.h;
      const inY = p.y + half >= top && p.y - half <= top + 28;
      const inX = p.x + half * 0.6 >= fl.x - fl.w * 0.5 && p.x - half * 0.6 <= fl.x + fl.w * 0.5;
      if (inY && inX) {
        const pts = 100 * game.chain;
        game.score += pts;
        if (game.score > game.best) {
          game.best = game.score;
          writeHighScore(game.best);
        }
        fl.bounce = 1;
        sfx.chime(game.chain);
        emitSparks(fl.x, top + 2, "#ecc27a", 15);
        floatText(fl.x, top - 16, `+${pts}`, "#f2e8d5");
        game.chain = Math.min(game.chain + 1, 8);
        updateHud();
        game.parcels.splice(i, 1);
        scored = true;
        break;
      }
    }

    if (scored) continue;

    if (p.y + half >= ROOF_Y) {
      game.parcels.splice(i, 1);
      loseLife(p.x, ROOF_Y, "MISS");
    }
  }

  // Particles
  for (let i = game.sparks.length - 1; i >= 0; i--) {
    const s = game.sparks[i];
    s.life -= dt;
    if (s.life <= 0) {
      game.sparks.splice(i, 1);
      continue;
    }
    s.vy += 280 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }

  for (let i = game.smoke.length - 1; i >= 0; i--) {
    const sm = game.smoke[i];
    sm.life -= dt;
    if (sm.life <= 0) {
      game.smoke.splice(i, 1);
      continue;
    }
    sm.x += sm.vx * dt;
    sm.y += sm.vy * dt;
    sm.r += 8 * dt;
  }

  for (let i = game.popups.length - 1; i >= 0; i--) {
    const pop = game.popups[i];
    pop.life -= dt;
    if (pop.life <= 0) {
      game.popups.splice(i, 1);
      continue;
    }
    pop.y += pop.vy * dt;
  }
}

function drawSkyline() {
  for (const b of skyline) {
    const top = ROOF_Y - b.h;
    ctx.fillStyle = "#161b26";
    ctx.fillRect(b.x, top, b.w, b.h);

    if (b.gable) {
      ctx.beginPath();
      ctx.moveTo(b.x - 6, top);
      ctx.lineTo(b.x + b.w / 2, top - 28);
      ctx.lineTo(b.x + b.w + 6, top);
      ctx.closePath();
      ctx.fill();
    }

    // Warm lit windows
    ctx.fillStyle = "rgba(232, 178, 95, 0.55)";
    for (const [wx, wy] of b.wins) {
      ctx.fillRect(b.x + wx, top + wy, 14, 18);
    }
  }
}

function drawFlue(fl) {
  const squish = Math.sin(fl.bounce * Math.PI) * 5;
  const h = fl.h - squish;
  const left = fl.x - fl.w * 0.5;
  const top = ROOF_Y - h;

  // Brick shaft
  ctx.fillStyle = "#7a3228";
  ctx.fillRect(left, top, fl.w, h);

  // Subtle mortar stripes
  ctx.fillStyle = "rgba(24, 12, 10, 0.28)";
  for (let y = top + 12; y < ROOF_Y - 4; y += 11) {
    ctx.fillRect(left, y, fl.w, 2);
  }

  // Warm rim glow inside the flue opening
  ctx.fillStyle = fl.bounce > 0 ? "#ecc27a" : "#d9924c";
  ctx.fillRect(left + 6, top + 2, fl.w - 12, 5);

  // Snow-draped cap
  ctx.fillStyle = "#e6eef5";
  ctx.fillRect(left - 5, top - 6, fl.w + 10, 9);
  ctx.fillStyle = "#b8c7d6";
  ctx.fillRect(left - 5, top + 2, fl.w + 10, 2);
}

function drawSleigh() {
  const sl = game.sleigh;
  ctx.save();
  ctx.translate(sl.x, sl.y);

  // Gentle pitch when steering
  ctx.rotate(sl.vx * 0.00018);

  // Fluttering scarf behind sleigh
  ctx.strokeStyle = "#b83a2d";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-24, -10);
  const trail = -Math.max(12, Math.abs(sl.vx) * 0.07) * (sl.vx >= 0 ? 1 : -1);
  ctx.quadraticCurveTo(-24 + trail * 0.6, -10 + Math.sin(game.clock * 12) * 5, -24 + trail, -6);
  ctx.stroke();

  // Brass runners
  ctx.strokeStyle = "#d4a359";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-38, 16);
  ctx.lineTo(36, 16);
  ctx.quadraticCurveTo(48, 16, 46, 5);
  ctx.stroke();

  // Runner struts
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, 10);
  ctx.lineTo(-20, 16);
  ctx.moveTo(18, 10);
  ctx.lineTo(18, 16);
  ctx.stroke();

  // Sleigh hull
  ctx.fillStyle = "#9e2d24";
  ctx.beginPath();
  ctx.moveTo(-34, -4);
  ctx.lineTo(32, -4);
  ctx.quadraticCurveTo(38, 10, 24, 12);
  ctx.lineTo(-28, 12);
  ctx.quadraticCurveTo(-36, 10, -34, -4);
  ctx.closePath();
  ctx.fill();

  // Trim
  ctx.strokeStyle = "#ecc27a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-33, -3);
  ctx.lineTo(31, -3);
  ctx.stroke();

  // Stacked gift silhouette inside
  ctx.fillStyle = "#4b7f5a";
  ctx.fillRect(-14, -16, 18, 12);
  ctx.fillStyle = "#ecc27a";
  ctx.fillRect(-6, -16, 3, 12);

  ctx.restore();
}

function drawParcel(p) {
  const h = p.size * 0.5;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);

  ctx.fillStyle = p.body;
  ctx.fillRect(-h, -h, p.size, p.size);

  ctx.fillStyle = p.ribbon;
  ctx.fillRect(-2.5, -h, 5, p.size);
  ctx.fillRect(-h, -2.5, p.size, 5);

  // Small bow on top
  ctx.beginPath();
  ctx.arc(-4, -h - 2, 3, 0, Math.PI * 2);
  ctx.arc(4, -h - 2, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function render() {
  ctx.save();

  if (game.shake > 0) {
    const mag = game.shake * 28;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  // Deep winter sky
  const sky = ctx.createLinearGradient(0, 0, 0, ROOF_Y);
  sky.addColorStop(0, "#101726");
  sky.addColorStop(0.65, "#1d2b44");
  sky.addColorStop(1, "#2f3a52");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Twinkling stars
  for (const st of stars) {
    const a = 0.35 + 0.5 * Math.sin(game.clock * 2.1 + st.twinkle);
    ctx.fillStyle = `rgba(242, 232, 213, ${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm harvest-winter moon with soft halo
  const moonX = W - 118;
  const moonY = 82;
  const halo = ctx.createRadialGradient(moonX, moonY, 14, moonX, moonY, 72);
  halo.addColorStop(0, "rgba(242, 224, 178, 0.32)");
  halo.addColorStop(1, "rgba(242, 224, 178, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 72, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f2e4c2";
  ctx.beginPath();
  ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
  ctx.fill();

  drawSkyline();

  // Rising smoke puffs
  for (const sm of game.smoke) {
    const alpha = Math.max(0, (sm.life / sm.maxLife) * 0.28);
    ctx.fillStyle = `rgba(218, 226, 235, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Foreground snow drifts
  ctx.fillStyle = "rgba(235, 242, 248, 0.65)";
  for (const f of snow) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle aiming plumb line while playing
  if (game.phase === "running") {
    ctx.save();
    ctx.setLineDash([4, 8]);
    ctx.strokeStyle = "rgba(236, 194, 122, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(game.sleigh.x, game.sleigh.y + 20);
    ctx.lineTo(game.sleigh.x, ROOF_Y - 12);
    ctx.stroke();
    ctx.restore();
  }

  // Rooftop ledge
  ctx.fillStyle = "#1c1816";
  ctx.fillRect(0, ROOF_Y, W, H - ROOF_Y);
  ctx.fillStyle = "#dde7f0";
  ctx.fillRect(0, ROOF_Y - 5, W, 9);
  ctx.fillStyle = "#b0c0cf";
  ctx.fillRect(0, ROOF_Y + 3, W, 3);

  for (const fl of game.flues) drawFlue(fl);
  for (const p of game.parcels) drawParcel(p);
  drawSleigh();

  // Sparks
  for (const s of game.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Score popups
  ctx.font = '700 16px "Courier New", Courier, monospace';
  ctx.textAlign = "center";
  for (const pop of game.popups) {
    ctx.globalAlpha = Math.min(1, pop.life * 1.4);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

let prev = performance.now();
function loop(now) {
  const dt = Math.min((now - prev) / 1000, 0.05);
  prev = now;
  step(dt);
  render();
  requestAnimationFrame(loop);
}

// Input handlers
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
    game.keys.left = true;
    game.dragging = false;
  } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
    game.keys.right = true;
    game.dragging = false;
  } else if (e.code === "Space" || e.key === "ArrowDown") {
    e.preventDefault();
    releaseParcel();
  } else if (e.key === "p" || e.key === "P") {
    togglePause();
  } else if (e.key === "m" || e.key === "M") {
    sfx.toggleMute();
    updateHud();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") game.keys.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") game.keys.right = false;
});

function toCanvasX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return rect.width > 0 ? ((clientX - rect.left) / rect.width) * W : W / 2;
}

canvas.addEventListener("pointerdown", (e) => {
  if (game.phase !== "running") return;
  game.dragging = true;
  game.targetX = toCanvasX(e.clientX);
  releaseParcel();
});

canvas.addEventListener("pointermove", (e) => {
  if (!game.dragging || game.phase !== "running") return;
  game.targetX = toCanvasX(e.clientX);
});

window.addEventListener("pointerup", () => {
  game.dragging = false;
});

ui.playBtn.addEventListener("click", () => {
  if (game.phase === "paused") togglePause();
  else startRun();
});

ui.pauseBtn.addEventListener("click", togglePause);

ui.audioBtn.addEventListener("click", () => {
  sfx.toggleMute();
  updateHud();
});

updateHud();
requestAnimationFrame(loop);