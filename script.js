import { SoundEngine } from "./sound.js";
import { loadBestScore, saveBestScore } from "./storage.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const ROOF_Y = HEIGHT - 92;

const scoreEl = document.getElementById("scoreVal");
const bestEl = document.getElementById("bestVal");
const comboEl = document.getElementById("comboVal");
const livesEl = document.getElementById("livesVal");
const muteBtn = document.getElementById("muteBtn");
const pauseBtn = document.getElementById("pauseBtn");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayDesc = document.getElementById("overlayDesc");
const finalScoreText = document.getElementById("finalScoreText");
const startBtn = document.getElementById("startBtn");

const sound = new SoundEngine();
const GIFT_COLORS = ["#ff5964", "#4be3ac", "#ffd166", "#5bc0eb", "#c77dff"];

const state = {
  mode: "title", // "title" | "playing" | "paused" | "gameover"
  score: 0,
  bestScore: loadBestScore(),
  combo: 1,
  lives: 3,
  dropCooldown: 0,
  shakeTimer: 0,
  shakeIntensity: 0,
  sleigh: {
    x: WIDTH / 2,
    y: 92,
    vx: 0,
    width: 76,
    height: 28
  },
  parcels: [],
  chimneys: [],
  particles: [],
  popups: [],
  stars: Array.from({ length: 48 }, (_, i) => ({
    x: (i * 173) % WIDTH,
    y: (i * 97) % (ROOF_Y - 40),
    r: i % 3 === 0 ? 2 : 1.2,
    phase: i * 0.7
  })),
  snow: Array.from({ length: 55 }, (_, i) => ({
    x: (i * 131) % WIDTH,
    y: (i * 89) % HEIGHT,
    r: 1.5 + (i % 3),
    vy: 28 + (i % 4) * 14,
    drift: ((i % 5) - 2) * 8
  })),
  keys: {
    left: false,
    right: false
  },
  pointerActive: false,
  pointerTargetX: null,
  elapsed: 0
};

function createChimneys() {
  const specs = [
    { x: 140, w: 68, vx: 78, dir: 1 },
    { x: 400, w: 64, vx: -95, dir: -1 },
    { x: 650, w: 68, vx: 84, dir: 1 }
  ];
  return specs.map((s) => ({
    x: s.x,
    w: s.w,
    h: 54,
    baseVx: s.vx,
    dir: s.dir,
    pulse: 0
  }));
}

function syncHud() {
  scoreEl.textContent = String(state.score);
  bestEl.textContent = String(state.bestScore);
  comboEl.textContent = `x${state.combo}`;
  livesEl.textContent = String(state.lives);
  pauseBtn.textContent = state.mode === "paused" ? "Resume" : "Pause";
  muteBtn.textContent = sound.muted ? "Sound: OFF" : "Sound: ON";
}

function resetGame() {
  state.score = 0;
  state.combo = 1;
  state.lives = 3;
  state.dropCooldown = 0;
  state.shakeTimer = 0;
  state.shakeIntensity = 0;
  state.elapsed = 0;
  state.sleigh.x = WIDTH / 2;
  state.sleigh.vx = 0;
  state.parcels = [];
  state.chimneys = createChimneys();
  state.particles = [];
  state.popups = [];
  syncHud();
}

function startGame() {
  resetGame();
  state.mode = "playing";
  overlay.classList.add("hidden");
  finalScoreText.classList.add("hidden");
  sound.ensureContext();
  syncHud();
}

function triggerGameOver() {
  state.mode = "gameover";
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    saveBestScore(state.bestScore);
  }
  syncHud();
  overlayTitle.textContent = "Shift Complete!";
  overlayDesc.textContent = "All parcels delivered or missed. Ready for another run?";
  finalScoreText.textContent = `Final Score: ${state.score}   	  Best: ${state.bestScore}`;
  finalScoreText.classList.remove("hidden");
  startBtn.textContent = "Play Again";
  overlay.classList.remove("hidden");
}
	 
function togglePause() {
  if (state.mode === "playing") {
    state.mode = "paused";
    overlayTitle.textContent = "Paused";
    overlayDesc.textContent = "Take a breather. Press P or click Resume to keep delivering.";
    finalScoreText.classList.add("hidden");
    startBtn.textContent = "Resume";
    overlay.classList.remove("hidden");				
    syncHud();
  } else if (state.mode === "paused") {
    state.mode = "playing";
    overlay.classList.add("hidden");
    syncHud();
  }
}

function spawnParticles(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = 60 + Math.random() * 150;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      size: 3 + Math.random() * 4,
      color,
      life: 0.45 + Math.random() * 0.25,
      maxLife: 0.7
    });
  }
}

function spawnPopup(x, y, text, color) {
  state.popups.push({
    x,
    y,
    vy: -55,
    text,
    color,
    life: 0.85
  });
}

function triggerShake(intensity, duration) {
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
  state.shakeTimer = Math.max(state.shakeTimer, duration);
}

function dropParcel() {
  if (state.mode !== "playing") return;
  if (state.dropCooldown > 0) return;
  if (state.parcels.length >= 4) return;

  const color = GIFT_COLORS[Math.floor(Math.random() * GIFT_COLORS.length)];
  state.parcels.push({
    x: state.sleigh.x,
    y: state.sleigh.y + 18,
    vx: state.sleigh.vx * 0.35,
    vy: 140,
    size: 22,
    rotation: 0,
    vRot: (Math.random() - 0.5) * 4,
    color,
    ribbon: color === "#ffd166" ? "#ff5964" : "#ffd166"
  });

  state.dropCooldown = 0.28;
  sound.drop();
}

function registerMiss(x, y, label = "MISS!") {
  state.combo = 1;
  state.lives -= 1;
  sound.miss();
  triggerShake(7, 0.22);
  spawnParticles(x, y, "#ff5964", 12);
  spawnPopup(x, y - 10, label, "#ff5964");
  syncHud();

  if (state.lives <= 0) {
    triggerGameOver();
  }
}

function update(dt) {
  state.elapsed += dt;

  for (const flake of state.snow) {
    flake.y += flake.vy * dt;
    flake.x += (flake.drift + Math.sin(state.elapsed * 1.5 + flake.y * 0.02) * 12) * dt;
    if (flake.y > HEIGHT) {
      flake.y = -6;
      flake.x = (flake.x + WIDTH) % WIDTH;
    }
    if (flake.x < 0) flake.x += WIDTH;
    if (flake.x >= WIDTH) flake.x -= WIDTH;
  }

  if (state.mode !== "playing") return;

  if (state.dropCooldown > 0) {
    state.dropCooldown = Math.max(0, state.dropCooldown - dt);
  }

  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }
	
  const accel = 2200;
  const maxSpeed = 460;
  let moveDir = 0;
  if (state.keys.left) moveDir -= 1;
  if (state.keys.right) moveDir += 1;

  if (moveDir !== 0) {
    state.sleigh.vx += moveDir * accel * dt;
    state.sleigh.vx = Math.max(-maxSpeed, Math.min(maxSpeed, state.sleigh.vx));
  } else  if (state.pointerActive && state.pointerTargetX !== null) {
    const diff = state.pointerTargetX - state.sleigh.x;
    state.sleigh.vx = Math.max(-maxSpeed, Math.min(maxSpeed, diff * 10));
  } else { 
    const damping = Math.pow(0.0015, dt);
    state.sleigh.vx *= damping;
    if (Math.abs(state.sleigh.vx) < 4) state.sleigh.vx = 0;
  }

  state.sleigh.x += state.sleigh.vx * dt;
  const margin = state.sleigh.width * 0.5 + 18;
  if (state.sleigh.x < margin) {
    state.sleigh.x = margin;
    state.sleigh.vx = 0;
  } else if (state.sleigh.x > WIDTH - margin) {
    state.sleigh.x = WIDTH - margin;
    state.sleigh.vx = 0;
  }

  const speedMultiplier = 1 + Math.min(state.score / 2500, 1.1);
  for (const ch of state.chimneys) {
    ch.x += ch.baseVx * ch.dir * speedMultiplier * dt;
    const halfW = ch.w * 0.5;
    if (ch.x - halfW < 24) {
      ch.x = 24 + halfW;
      ch.dir = 1;
    } else if (ch.x + halfW > WIDTH - 24) {
      ch.x = WIDTH - 24 - halfW;
      ch.dir = -1;
    }
    if (ch.pulse > 0) {
      ch.pulse = Math.max(0, ch.pulse - dt * 3);
    }
  }

  const gravity = 640;
  for (let i = state.parcels.length - 1; i >= 0; i--) {
    const p = state.parcels[i];
    p.vy += gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rotation += p.vRot * dt;

    const halfP = p.size * 0.5;
    if (p.x - halfP < 12) {
      p.x = 12 + halfP;
      p.vx = Math.abs(p.vx) * 0.4;
    } else if (p.x + halfP > WIDTH - 12) {
      p.x = WIDTH - 12 - halfP;
      p.vx = -Math.abs(p.vx) * 0.4;
    }

    let handled = false;
    const parcelBottom = p.y + halfP;
    const chimneyTop = ROOF_Y - state.chimneys[0].h;

    if (parcelBottom >= chimneyTop && p.y - halfP <= ROOF_Y) {
      for (const ch of state.chimneys) {
        const chLeft = ch.x - ch.w * 0.5;
        const chRight = ch.x + ch.w * 0.5;
        const overlapsX = p.x + halfP * 0.65 >= chLeft && p.x - halfP * 0.65 <= chRight;
        if (overlapsX) {
          const earned = 100 * state.combo;
          state.score += earned;
          if (state.score > state.bestScore) {
            state.bestScore = state.score;
            saveBestScore(state.bestScore);
          }
          ch.pulse = 1;
          sound.score(state.combo);
          spawnParticles(ch.x, chimneyTop + 4, "#4be3ac", 16);
          spawnPopup(ch.x, chimneyTop - 12, `+${earned} (x${state.combo})`, "#ffd166");
          state.combo = Math.min(state.combo + 1, 8);
          syncHud();
          state.parcels.splice(i, 1);
          handled = true;
          break;
        }
      }
    }

    if (handled) continue;

    if (parcelBottom >= ROOF_Y) {
      state.parcels.splice(i, 1);
      registerMiss(p.x, ROOF_Y, "ROOF MISS");
    } else if (p.y - halfP > HEIGHT) {
      state.parcels.splice(i, 1);
      registerMiss(p.x, HEIGHT - 20, "MISSED");
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    pt.vy += 260 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life -= dt;
    if (pop.life <= 0) {
      state.popups.splice(i, 1);
      continue;
    }
    pop.y += pop.vy * dt;
  }
}

function draw() {
  ctx.save();

  if (state.shakeTimer > 0) {
    const dx = (Math.random() - 0.5) * state.shakeIntensity * 2;
    const dy = (Math.random() - 0.5) * state.shakeIntensity * 2;
    ctx.translate(dx, dy);
  }

  const skyGrad = ctx.createLinearGradient(0, 0, 0, ROOF_Y);
  skyGrad.addColorStop(0, "#071124");
  skyGrad.addColorStop(1, "#142c4f");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (const st of state.stars) {
    const alpha = 0.4 + 0.5 * Math.sin(state.elapsed * 2.2 + st.phase);
    ctx.fillStyle = `rgba(235, 246, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255, 244, 204, 0.88)";
  ctx.beginPath();
  ctx.arc(WIDTH - 110, 86, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(240, 248, 255, 0.72)";
  for (const flake of state.snow) {
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#1a2438";
  ctx.fillRect(0, ROOF_Y, WIDTH, HEIGHT - ROOF_Y);
  ctx.fillStyle = "#dceeff";
  ctx.fillRect(0, ROOF_Y - 6, WIDTH, 10);

  for (const ch of state.chimneys) {
    const left = ch.x - ch.w * 0.5;
    const top = ROOF_Y - ch.h;

    ctx.fillStyle = ch.pulse > 0 ? "#e05a47" : "#9e3b33";
    ctx.fillRect(left, top, ch.w, ch.h);

    ctx.fillStyle = "#eef7ff";
    ctx.fillRect(left - 4, top - 5, ch.w + 8, 8);

    ctx.fillStyle = ch.pulse > 0 ? "#4be3ac" : "#ffd166";
    ctx.fillRect(left + 6, top + 3, ch.w - 12, 4);
  }

  const sl = state.sleigh;
  ctx.save();
  ctx.translate(sl.x, sl.y);

  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-sl.width * 0.45, sl.height * 0.55);
  ctx.lineTo(sl.width * 0.48, sl.height * 0.55);
  ctx.quadraticCurveTo(sl.width * 0.58, sl.height * 0.55, sl.width * 0.56, sl.height * 0.25);
  ctx.stroke();

  ctx.fillStyle = "#ff5964";
  ctx.beginPath();
  ctx.moveTo(-sl.width * 0.45, -4);
  ctx.lineTo(sl.width * 0.45, -4);
  ctx.lineTo(sl.width * 0.32, sl.height * 0.42);
  ctx.lineTo(-sl.width * 0.35, sl.height * 0.42);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#4be3ac";
  ctx.fillRect(-10, -16, 20, 12);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(-2, -16, 4, 12);

  ctx.restore();

  for (const p of state.parcels) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    const half = p.size * 0.5;
    ctx.fillStyle = p.color;
    ctx.fillRect(-half, -half, p.size, p.size);
    ctx.fillStyle = p.ribbon;
    ctx.fillRect(-3, -half, 6, p.size);
    ctx.fillRect(-half, -3, p.size, 6);
    ctx.restore();
  }

  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = "700 15px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.min(1, pop.life * 1.4);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
    state.keys.left = true;
    state.pointerActive = false;
  } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
    state.keys.right = true;
    state.pointerActive = false;
  } else if (e.code === "Space" || e.key === "ArrowDown") {
    e.preventDefault();
    if (state.mode === "playing") {
      dropParcel();
    }
  } else if (e.key === "p" || e.key === "P") {
    togglePause();
  } else if (e.key === "m" || e.key === "M") {
    sound.muted = !sound.muted;
    syncHud();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
    state.keys.left = false;
  } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
    state.keys.right = false;
  }
});

function clientXToCanvasX(clientX) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0) return WIDTH / 2;
  return ((clientX - rect.left) / rect.width) * WIDTH;
}

canvas.addEventListener("pointerdown", (e) => {
  if (state.mode !== "playing") return;
  state.pointerActive = true;
  state.pointerTargetX = clientXToCanvasX(e.clientX);
  dropParcel();
});

canvas.addEventListener("pointermove", (e) => {
  if (!state.pointerActive || state.mode !== "playing") return;
  state.pointerTargetX = clientXToCanvasX(e.clientX);
});

window.addEventListener("pointerup", () => {
  state.pointerActive = false;
});

startBtn.addEventListener("click", () => {
  if (state.mode === "paused") {
    togglePause();
  } else {
    startGame();
  }
});

pauseBtn.addEventListener("click", togglePause);

muteBtn.addEventListener("click", () => {
  sound.muted = !sound.muted;
  syncHud();
});

syncHud();
requestAnimationFrame(loop);


