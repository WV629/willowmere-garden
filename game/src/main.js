// Willowmere Garden — boot and the one loop: input every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens: title, play,
// day summary, year summary. ?seed=N fixes the weather; ?shot=cover|spring|autumn|
// winter stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { CANVAS_WIDTH, CANVAS_HEIGHT, BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, endDay, startNewYear, saveGame, loadGame } from './state.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_YEAR } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage off: the best lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, seed);
  const game = staged.game;
  game.best = readBest();
  const view = { screen: SCREEN_PLAY, mouse: staged.mouse, hoverPlot: -1, t: 1.6 };
  let painted = 0;
  function paint() {
    drawGame(ctx, game, view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      window.__gameReady = true;
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const audio = createAudio();
  const saved = loadGame();
  const game = saved ?? createGame(seed);
  game.best = readBest();
  const input = createInput(canvas, game, {
    get screen() { return screen; },
    start() {
      screen = SCREEN_PLAY;
      audio.play('day');
      announce('Playing. Plant seeds with the trowel, water with the can.');
    },
    endDay() {
      if (screen !== SCREEN_PLAY) return;
      endDay(game);
      audio.play('day');
      if (game.over) {
        screen = SCREEN_YEAR;
        if (game.earned > game.best) {
          game.best = game.earned;
          saveBest(game.best);
        }
      } else {
        screen = SCREEN_SUMMARY;
      }
      saveGame(game);
      announce(`Day ${game.day - 1} done.`);
    },
    closeSummary() {
      screen = SCREEN_PLAY;
      announce(`Day ${game.day}.`);
    },
    newYear() {
      startNewYear(game);
      screen = SCREEN_PLAY;
      saveGame(game);
      announce('Year 2 begins.');
    },
    note(message) {
      game.message = message;
      game.messageTimer = 3;
      announce(message);
    },
    sound(name) { audio.play(name); },
    toggleMute() {
      game.muted = audio.toggleMute();
      announce(game.muted ? 'Sound off.' : 'Sound on.');
    },
  });

  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function step(dt) {
    // Particles drift and fade; the bee wanders toward its target.
    for (let i = game.particles.length - 1; i >= 0; i -= 1) {
      const p = game.particles[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      if (p.t >= p.life) game.particles.splice(i, 1);
    }
    const bee = game.bee;
    bee.t += dt;
    if (bee.t > 2.5) {
      bee.t = 0;
      const rng = createRandom(Math.floor(Math.random() * 1e9));
      bee.tx = 300 + rng() * 500;
      bee.ty = 140 + rng() * 280;
    }
    bee.x += (bee.tx - bee.x) * dt * 1.2;
    bee.y += (bee.ty - bee.y) * dt * 1.2;
    if (game.messageTimer > 0) game.messageTimer -= dt;
  }

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
    }
    drawGame(ctx, game, {
      screen,
      mouse: input.mouse,
      hoverPlot: input.hoverPlot,
      t: now / 1000,
    });
    requestAnimationFrame(frame);
  }

  window.addEventListener('beforeunload', () => saveGame(game));
  window.__gameReady = true;
  announce('Willowmere Garden. Click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
