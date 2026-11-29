// WAYANG DUEL — boot and the game loop: menu, fighter select, the fight,
// pause and victory, plus the ?shot= screenshot scenes and the test hooks
// the play-test drives (window.__game).

import { ARENA, CONTROLS } from './config.js';
import { Gamelan } from './audio.js';
import { Input } from './input.js';
import { createWorld, forceRoundWin, forceSpecial, resetMatch, resetRound, stepWorld } from './world.js';
import { drawScene, SCREEN, uiRegions } from './render.js';
import { stageShot } from './shots.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shotName = params.get('shot');
const cpuMode = params.get('cpu') === '1';

const audio = new Gamelan();
const input = new Input();
const random = mulberry32(seed);

let world = createWorld(seed, 'bima', 'arjuna', audio);
let screen = SCREEN.MENU;
let picks = ['bima', 'arjuna'];
let paused = false;
let time = 0;
let lastNow = performance.now();
let embers = [];
let shotReady = false;

for (let i = 0; i < 42; i += 1) {
  embers.push({
    x: 40 + random() * (ARENA.width - 80),
    y: 40 + random() * (ARENA.height - 80),
    size: 1 + random() * 2.4,
    speed: 0.4 + random() * 1.1,
    phase: random() * Math.PI * 2,
    rise: 6 + random() * 14,
  });
}

function startMatch() {
  world = createWorld(seed, picks[0], picks[1], audio);
  resetRound(world);
  screen = SCREEN.FIGHT;
  paused = false;
}

function toMenu() {
  world = createWorld(seed, picks[0], picks[1], audio);
  screen = SCREEN.MENU;
  paused = false;
}

function handleRegion(id) {
  audio.unlock();
  audio.tick();
  if (id === 'start') screen = SCREEN.SELECT;
  else if (id === 'fight') startMatch();
  else if (id === 'pick-p1-bima') { picks[0] = 'bima'; }
  else if (id === 'pick-p2-arjuna') { picks[1] = 'arjuna'; }
  else if (id === 'rematch') { resetMatch(world); screen = SCREEN.FIGHT; }
  else if (id === 'menu') toMenu();
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * ARENA.width;
  const y = ((event.clientY - rect.top) / rect.height) * ARENA.height;
  for (const region of uiRegions) {
    if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) {
      handleRegion(region.id);
      return;
    }
  }
  audio.unlock();
});

input.onPause = () => {
  if (screen !== SCREEN.FIGHT && screen !== SCREEN.PAUSE) return;
  paused = !paused;
  screen = paused ? SCREEN.PAUSE : SCREEN.FIGHT;
};

input.onAnyKey = (code) => {
  audio.unlock();
  if (screen === SCREEN.MENU && code === 'Enter') {
    audio.tick();
    screen = SCREEN.SELECT;
  } else if (screen === SCREEN.SELECT && code === 'Enter') {
    audio.tick();
    startMatch();
  } else if (screen === SCREEN.VICTORY && code === 'KeyR') {
    audio.tick();
    resetMatch(world);
    screen = SCREEN.FIGHT;
  } else if (screen === SCREEN.VICTORY && code === 'KeyM') {
    toMenu();
  } else if (screen === SCREEN.SELECT) {
    if (code === 'KeyA') { picks[0] = picks[0] === 'bima' ? 'arjuna' : 'bima'; audio.tick(); }
    if (code === 'ArrowLeft') { picks[1] = picks[1] === 'bima' ? 'arjuna' : 'bima'; audio.tick(); }
    if (code === 'ArrowRight') { picks[1] = picks[1] === 'bima' ? 'arjuna' : 'bima'; audio.tick(); }
    if (code === 'KeyF') { picks[0] = picks[0] === 'bima' ? 'arjuna' : 'bima'; audio.tick(); }
  }
};

input.bindPlayerButtons('p1', CONTROLS.p1);
input.bindPlayerButtons('p2', CONTROLS.p2);

const soundButton = document.getElementById('sound-toggle');
if (soundButton) {
  soundButton.addEventListener('click', () => {
    audio.unlock();
    audio.enabled = !audio.enabled;
    soundButton.textContent = audio.enabled ? '🔊 Sound on' : '🔇 Sound off';
  });
}

if (shotName) {
  const staged = stageShot(shotName, null, seed);
  world = staged.world;
  screen = staged.screen;
  shotReady = true;
  drawScene(ctx, world, screen, 1.2, embers, picks);
  window.__shotReady = true;
}

function frame(now) {
  const rawDt = Math.min(1 / 30, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  time += rawDt;
  for (const e of embers) {
    e.y -= e.rise * rawDt;
    e.x += Math.sin(time * 0.7 + e.phase) * 8 * rawDt;
    if (e.y < 34) { e.y = ARENA.height - 34; e.x = 40 + random() * (ARENA.width - 80); }
  }
  if (!shotName) {
    if (screen === SCREEN.FIGHT) {
      const p2 = cpuMode ? window.__cpu(world, random) : input.playerState(CONTROLS.p2);
      stepWorld(world, input.playerState(CONTROLS.p1), p2, rawDt);
      if (world.phase === 'matchEnd') screen = SCREEN.VICTORY;
    } else if (screen === SCREEN.VICTORY) {
      stepWorld(world, { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false }, { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false }, rawDt);
    }
    input.endFrame();
    drawScene(ctx, world, screen, time, embers, picks);
  }
  requestAnimationFrame(frame);
}

// A small CPU brain for the second fighter, used by ?cpu=1 play-tests.
window.__cpu = function cpu(worldState, rng) {
  const me = worldState.fighters[1];
  const foe = worldState.fighters[0];
  const distance = Math.abs(foe.x - me.x);
  const inputState = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  if (me.pose === 'attack' || me.pose === 'hit') return inputState;
  if (distance > 160) inputState[foe.x > me.x ? 'right' : 'left'] = true;
  else if (rng() < 0.5) inputState.jab = true;
  else if (rng() < 0.7) inputState.heavy = true;
  else if (rng() < 0.8) inputState.block = true;
  if (me.meter >= 50 && rng() < 0.2) inputState.special = true;
  return inputState;
};

/** Test hooks: the play-test drives the game through these. */
window.__game = {
  get world() { return world; },
  get screen() { return screen; },
  get shotReady() { return shotReady; },
  startMatch,
  toMenu,
  setPicks(p1, p2) { picks = [p1, p2]; },
  forceDamage(index, amount) {
    const f = world.fighters[index];
    f.hp = Math.max(0, f.hp - amount);
  },
  forceRoundWin(index) { forceRoundWin(world, index); },
  forceSpecial(index) { forceSpecial(world, index); },
  setPhase(phase) { world.phase = phase; },
};

requestAnimationFrame(frame);
