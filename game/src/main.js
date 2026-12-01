// main.js — putaran utama + mesin keadaan PENJAGA MERCUSUAR.
// Keadaan: title -> playing -> clear -> playing ... -> over | win.
// Restart instan dengan R dari layar akhir; P jeda; M bisu.

import { CONFIG } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.VIEW_W;
canvas.height = CONFIG.VIEW_H;

const sound = new SoundBank();
const input = new Input(canvas);
const world = new World(sound);
const renderer = new Renderer(canvas);

let state = 'title'; // title | playing | clear | over | win | paused
let stateBeforePause = 'playing';
let best = 0;
let lastTime = performance.now();
let shotMode = null;

// Handle baca-saja untuk playtest otomatis (tidak memengaruhi permainan).
window.__keeper = {
  world,
  state: () => state,
  best: () => best,
  startGame,
};

function startGame() {
  sound.ensure();
  sound.startMusic();
  world.reset();
  state = 'playing';
}

function toGameOver() {
  best = Math.max(best, world.score);
  state = 'over';
}

function toWin() {
  best = Math.max(best, world.score);
  state = 'win';
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (shotMode) {
    // Mode foto: gambar keadaan panggung, tanpa update logika.
    renderer.draw(world, shotMode, best);
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }

  if (state === 'title') {
    if (input.wasPressed(' ') || input.clicked || input.wasPressed('Enter')) {
      startGame();
    }
  } else if (state === 'playing') {
    if (input.wasPressed('p') || input.wasPressed('P')) {
      stateBeforePause = 'playing';
      state = 'paused';
    } else if (input.wasPressed('m') || input.wasPressed('M')) {
      sound.toggleMute();
    } else {
      world.update(dt, input);
      if (world.isGameOver) toGameOver();
      else if (world.isWon) toWin();
      else if (world.waveState === 'clear') state = 'clear';
    }
  } else if (state === 'clear') {
    world.update(dt, input);
    if (world.isGameOver) toGameOver();
    else if (world.isWon) toWin();
    else if (world.waveState === 'playing') state = 'playing';
  } else if (state === 'paused') {
    if (input.wasPressed('p') || input.wasPressed('P')) state = stateBeforePause;
    if (input.wasPressed('r') || input.wasPressed('R')) startGame();
  } else if (state === 'over' || state === 'win') {
    if (input.wasPressed('r') || input.wasPressed('R')
      || input.wasPressed(' ') || input.clicked) {
      startGame();
    }
  }

  renderer.draw(world, state, best);
  input.endFrame();
  requestAnimationFrame(frame);
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const seed = Number(params.get('seed') || '1');
    shotMode = stageShot(world, shot, seed);
    // Panggung foto tidak butuh suara.
    document.getElementById('hint').textContent = '';
  }
  requestAnimationFrame(frame);
}

boot();
