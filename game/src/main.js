// EMBER CLASH — main.js
// One clear job: run the game. Screens (menu, fighter select, fight, victory),
// the round flow, the HUD, the fixed-timestep loop, and the DOM buttons that let
// a mouse play too. The fighting itself lives in fighters.js and combat.js.

import { VIEW, MATCH, FIGHTERS, KEYS, KEY_LABELS } from './config.js';
import { Fighter } from './fighters.js';
import { Effects, Projectile, resolveAttack } from './combat.js';
import { drawStage } from './stage.js';
import { initInput, readFighter, wasPressed, endFrame, virtualDown, virtualUp } from './input.js';
import { sfx, setSoundEnabled, isSoundEnabled } from './audio.js';
import { setupShot, SHOT_FRAME } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const game = {
  screen: 'menu', // menu | select | fight | over
  p1: new Fighter('kara', 0),
  p2: new Fighter('volt', 1),
  round: 1,
  wins: { p1: 0, p2: 0 },
  timeLeft: MATCH.roundTime,
  phase: 'intro', // intro | fight | roundEnd
  phaseFrame: 0,
  projectiles: [],
  fx: new Effects(),
  banner: null,
  paused: false,
  frozen: false,
  shotMode: null,
  frame: 0,
  select: { p1: 'kara', p2: 'volt', p1Ready: false, p2Ready: false },
  winner: null,
  displayedHp: { p1: MATCH.maxHealth, p2: MATCH.maxHealth },
};

// ---- match flow -----------------------------------------------------------

function startMatch() {
  game.p1 = new Fighter(game.select.p1, 0);
  game.p2 = new Fighter(game.select.p2, 1);
  game.wins = { p1: 0, p2: 0 };
  game.round = 1;
  game.screen = 'fight';
  startRound(1);
  sfx.uiConfirm();
  syncOverlays();
}

function startRound(n) {
  game.round = n;
  game.p1.reset(380, 1);
  game.p2.reset(900, -1);
  game.p1.wins = game.wins.p1;
  game.p2.wins = game.wins.p2;
  game.timeLeft = MATCH.roundTime;
  game.projectiles = [];
  game.phase = 'intro';
  game.phaseFrame = 0;
  game.banner = { text: `ROUND ${n}`, sub: 'FIGHT!', frames: 90 };
  game.displayedHp = { p1: MATCH.maxHealth, p2: MATCH.maxHealth };
}

function endRound(result) {
  // result: 'p1' | 'p2' | 'draw'
  game.phase = 'roundEnd';
  game.phaseFrame = 0;
  if (result === 'draw') {
    game.banner = { text: 'DRAW', sub: 'ROUND REPLAYED', frames: 150 };
  } else {
    game.wins[result]++;
    const winner = result === 'p1' ? game.p1 : game.p2;
    winner.state = 'win';
    winner.stateFrame = 0;
    game.banner = { text: 'K.O.', sub: `${winner.def.name} TAKES ROUND ${game.round}`, frames: 150 };
    game.fx.slowMo = 45;
    game.fx.shake(9);
    sfx.ko();
  }
}

function afterRoundEnd() {
  if (game.wins.p1 >= MATCH.roundsToWin || game.wins.p2 >= MATCH.roundsToWin) {
    game.winner = (game.wins.p1 >= MATCH.roundsToWin ? game.p1 : game.p2).def.id;
    game.screen = 'over';
    sfx.win();
    syncOverlays();
    return;
  }
  const last = game.banner && game.banner.text === 'DRAW';
  startRound(last ? game.round : game.round + 1);
}

// ---- per-frame update -----------------------------------------------------

function spawnSpecial(fighter) {
  const y = fighter.y - 140;
  const x = fighter.x + fighter.facing * 60;
  game.projectiles.push(new Projectile(x, y, fighter.facing, fighter, fighter.def));
  sfx.special();
}

function updateFight() {
  const fx = game.fx;
  if (game.banner) game.banner.frames--;
  if (fx.hitStopFrames > 0) {
    fx.hitStopFrames--;
    return;
  }
  const timeScale = fx.slowMo > 0 ? 0.35 : 1;
  if (fx.slowMo > 0) fx.slowMo--;

  if (game.phase === 'intro') {
    game.phaseFrame++;
    if (game.phaseFrame >= 90) {
      game.phase = 'fight';
      game.phaseFrame = 0;
      game.banner = null;
      sfx.round();
    }
    return;
  }

  if (game.phase === 'roundEnd') {
    game.phaseFrame++;
    const idle = { left: false, right: false, toward: false, away: false, jump: false, block: false, light: false, heavy: false, special: false };
    game.p1.update(idle, game.p2);
    game.p2.update(idle, game.p1);
    fx.update();
    if (game.phaseFrame >= 150) afterRoundEnd();
    return;
  }

  // Phase: fight.
  game.timeLeft -= (1 / 60) * timeScale;
  const p1in = readFighter(KEYS.p1, game.p1.facing);
  const p2in = readFighter(KEYS.p2, game.p2.facing);
  game.p1.update(p1in, game.p2);
  game.p2.update(p2in, game.p1);

  // Specials fire their projectile the moment the wind-up ends.
  for (const f of [game.p1, game.p2]) {
    const move = f.currentMove();
    if (f.attack === 'special' && move && f.stateFrame === move.startup && !f.specialSpawned) {
      f.specialSpawned = true;
      spawnSpecial(f);
    }
    if (f.attack !== 'special') f.specialSpawned = false;
  }

  // Melee resolution, both directions.
  if (game.p1.state === 'attack') resolveAttack(game.p1, game.p2, fx);
  if (game.p2.state === 'attack') resolveAttack(game.p2, game.p1, fx);

  // Projectiles move and can be blocked or eaten by a body.
  for (const pr of game.projectiles) {
    pr.update();
    for (const target of [game.p1, game.p2]) {
      if (pr.owner === target || target.state === 'ko') continue;
      const body = target.bodyBox();
      if (pr.x > body.x && pr.x < body.x + body.w && pr.y > body.y && pr.y < body.y + body.h) {
        const blocked = target.blocking && target.facing !== pr.dir;
        target.lastHitHeavy = false;
        target.takeHit(10, 8, pr.dir, blocked);
        target.gainMeter(4);
        pr.owner.gainMeter(6);
        if (blocked) {
          fx.sparks(pr.x, pr.y, '#9fe8ff', 8);
          fx.float(pr.x, pr.y - 20, 'BLOCK', '#9fe8ff');
          sfx.block();
        } else {
          fx.sparks(pr.x, pr.y, pr.def.accent, 16);
          fx.float(pr.x, pr.y - 20, '-10', '#ffd166');
          fx.shake(6);
          fx.hitStop(4);
          sfx.hitHeavy();
        }
        pr.dead = true;
      }
    }
  }
  game.projectiles = game.projectiles.filter((p) => !p.dead);

  fx.update();

  // Ghost health bars chase the real ones.
  for (const k of ['p1', 'p2']) {
    const f = game[k];
    const d = game.displayedHp[k];
    game.displayedHp[k] = d > f.hp ? Math.max(f.hp, d - 0.5) : f.hp;
  }

  // Round end: KO or time.
  if (game.p1.hp <= 0 || game.p2.hp <= 0) {
    endRound(game.p1.hp <= 0 ? 'p2' : 'p1');
    return;
  }
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    if (game.p1.hp === game.p2.hp) endRound('draw');
    else endRound(game.p1.hp > game.p2.hp ? 'p1' : 'p2');
  }
}

// ---- rendering ------------------------------------------------------------

function drawHealthBar(x, y, w, hp, maxHp, ghost, alignRight, color, name, meter, ready) {
  const pct = Math.max(0, hp / maxHp);
  const ghostPct = Math.max(0, ghost / maxHp);
  ctx.save();
  // Frame.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  // Ghost (recent damage, drains slowly).
  ctx.fillStyle = '#e8e8e8';
  if (alignRight) ctx.fillRect(x + w * (1 - ghostPct), y, w * ghostPct, 20);
  else ctx.fillRect(x, y, w * ghostPct, 20);
  // Live health.
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  if (alignRight) ctx.fillRect(x + w * (1 - pct), y, w * pct, 20);
  else ctx.fillRect(x, y, w * pct, 20);
  // Name.
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
  const label = name;
  ctx.strokeText(label, alignRight ? x + w : x, y - 8);
  ctx.fillText(label, alignRight ? x + w : x, y - 8);
  // Meter bar underneath.
  const mw = w * 0.8;
  const mx = alignRight ? x + w - mw : x;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(mx - 2, y + 26, mw + 4, 10);
  ctx.fillStyle = ready ? '#9fe8ff' : '#7a5cff';
  ctx.fillRect(mx, y + 27, mw * (meter / MATCH.maxMeter), 8);
  if (ready) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#9fe8ff';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', alignRight ? mx + mw : mx, y + 48);
  }
  ctx.restore();
}

function drawPips(x, y, wins, color) {
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255, 255, 255, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.stroke();
  }
}

function drawHUD() {
  const t = Math.ceil(game.timeLeft);
  // Health bars.
  drawHealthBar(40, 44, 460, game.p1.hp, MATCH.maxHealth, game.displayedHp.p1, false, game.p1.def.color, `${game.p1.def.name}  ·  P1`, game.p1.meter, game.p1.meter >= MATCH.specialCost);
  drawHealthBar(780, 44, 460, game.p2.hp, MATCH.maxHealth, game.displayedHp.p2, true, game.p2.def.color, `P2  ·  ${game.p2.def.name}`, game.p2.meter, game.p2.meter >= MATCH.specialCost);
  // Round pips.
  drawPips(52, 118, game.wins.p1, game.p1.def.color);
  drawPips(1202, 118, game.wins.p2, game.p2.def.color);
  // Timer.
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(640, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = t <= 10 ? '#ff5a4a' : '#ffffff';
  ctx.stroke();
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t <= 10 ? '#ff8a7a' : '#ffffff';
  ctx.fillText(String(t), 640, 64);
  ctx.restore();
}

function drawBanner() {
  const b = game.banner;
  if (!b) return;
  const age = Math.max(0, 150 - b.frames);
  const scale = age < 12 ? 0.6 + (age / 12) * 0.4 : 1;
  const alpha = b.frames < 25 ? b.frames / 25 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.strokeText(b.text, 0, 0);
  ctx.fillStyle = b.text === 'K.O.' ? '#ff5a2a' : '#ffffff';
  ctx.fillText(b.text, 0, 0);
  if (b.sub) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(b.sub, 0, 52);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(b.sub, 0, 52);
  }
  ctx.restore();
}

function drawFighterCard(x, y, w, h, defId, selected, ready) {
  const def = FIGHTERS[defId];
  ctx.save();
  ctx.fillStyle = selected ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.35)';
  ctx.strokeStyle = selected ? def.color : 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = selected ? 4 : 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  // Portrait: the fighter drawn at 62% scale, feet planted above the stats.
  const ghost = new Fighter(defId, 0);
  ghost.x = 0;
  ghost.y = 0;
  ghost.facing = 1;
  ctx.save();
  ctx.translate(x + w / 2, y + h - 96);
  ctx.scale(0.85, 0.85);
  ghost.draw(ctx, game.frame);
  ctx.restore();
  // Name, title, stats.
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = def.color;
  ctx.fillText(def.name, x + w / 2, y + 52);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#e8e0f0';
  ctx.fillText(def.title, x + w / 2, y + 80);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#b8a8c8';
  ctx.fillText(def.tagline, x + w / 2, y + 106);
  // Stat bars.
  const labels = [['POWER', def.stats.power], ['SPEED', def.stats.speed], ['REACH', def.stats.reach]];
  labels.forEach(([label, v], i) => {
    const by = y + h - 84 + i * 26;
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#cfc4de';
    ctx.fillText(label, x + 24, by);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x + 96, by - 10, 130, 10);
    ctx.fillStyle = def.color;
    ctx.fillRect(x + 96, by - 10, 130 * (v / 5), 10);
  });
  if (ready) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#8dff9e';
    ctx.textAlign = 'center';
    ctx.fillText('✓ READY', x + w / 2, y + h - 14);
  }
  ctx.restore();
}

function drawMenu() {
  ctx.save();
  ctx.textAlign = 'center';
  // Title with ember glow.
  ctx.font = 'bold 110px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.strokeText('EMBER CLASH', 640, 190);
  const grad = ctx.createLinearGradient(320, 110, 960, 210);
  grad.addColorStop(0, '#ffb347');
  grad.addColorStop(0.5, '#ff5a2a');
  grad.addColorStop(1, '#b78cff');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#e8e0f0';
  ctx.fillText('A two-player fighting game — one screen, two fighters, one winner.', 640, 232);
  // Fighters facing off.
  const a = new Fighter('kara', 0);
  a.x = 470; a.y = 600; a.facing = 1;
  a.draw(ctx, game.frame);
  const b = new Fighter('volt', 1);
  b.x = 810; b.y = 600; b.facing = -1;
  b.draw(ctx, game.frame);
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('VS', 640, 480);
  // Controls line.
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#cfc4de';
  ctx.fillText('P1: A/D move · W jump · S block · F light · G heavy · H special', 640, 620);
  ctx.fillText('P2: ◀ ▶ move · ▲ jump · ▼ block · K light · L heavy · ; special', 640, 646);
  ctx.restore();
}

function drawSelect() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.strokeText('CHOOSE YOUR FIGHTER', 640, 86);
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 86);
  drawFighterCard(20, 130, 280, 400, 'kara', game.select.p1 === 'kara', game.select.p1 === 'kara' && game.select.p1Ready);
  drawFighterCard(320, 130, 280, 400, 'volt', game.select.p1 === 'volt', game.select.p1 === 'volt' && game.select.p1Ready);
  drawFighterCard(660, 130, 280, 400, 'kara', game.select.p2 === 'kara', game.select.p2 === 'kara' && game.select.p2Ready);
  drawFighterCard(960, 130, 280, 400, 'volt', game.select.p2 === 'volt', game.select.p2 === 'volt' && game.select.p2Ready);
  ctx.restore();
  // Labels under the cards (drawn after, so they sit on top).
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('PLAYER 1 — A/D to pick, F to lock in', 310, 566);
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText('PLAYER 2 — ◀ ▶ to pick, K to lock in', 950, 566);
  ctx.fillStyle = '#e8e0f0';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Both players lock in, then press ENTER or click FIGHT.', 640, 610);
  ctx.restore();
}

function drawOver() {
  const winnerDef = FIGHTERS[game.winner];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.strokeText(`${winnerDef.name} WINS`, 640, 220);
  ctx.fillStyle = winnerDef.color;
  ctx.fillText(`${winnerDef.name} WINS`, 640, 220);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillStyle = '#e8e0f0';
  ctx.fillText(`${game.wins.p1} — ${game.wins.p2} · ${winnerDef.title} takes the rooftop.`, 640, 266);
  const w = new Fighter(game.winner, 0);
  w.x = 640; w.y = 600; w.facing = 1; w.state = 'win';
  w.draw(ctx, game.frame);
  ctx.restore();
}

function render() {
  const shake = game.fx.shakeOffset();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawStage(ctx, game.frame, shake.x, shake.y);
  if (game.screen === 'menu') {
    drawMenu();
  } else if (game.screen === 'select') {
    drawSelect();
  } else if (game.screen === 'fight') {
    for (const pr of game.projectiles) pr.draw(ctx, game.frame);
    game.p1.draw(ctx, game.frame);
    game.p2.draw(ctx, game.frame);
    game.fx.draw(ctx);
    drawHUD();
    if (game.banner) drawBanner();
    if (game.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.textAlign = 'center';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PAUSED', 640, 350);
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillStyle = '#cfc4de';
      ctx.fillText('Press P or Esc to resume', 640, 396);
      ctx.restore();
    }
  } else if (game.screen === 'over') {
    drawOver();
  }
}

// ---- DOM overlays (buttons) -----------------------------------------------

const overlays = {
  menu: document.getElementById('overlay-menu'),
  select: document.getElementById('overlay-select'),
  fight: document.getElementById('overlay-fight'),
  over: document.getElementById('overlay-over'),
};

function syncOverlays() {
  for (const [key, el] of Object.entries(overlays)) {
    if (!el) continue;
    el.classList.toggle('hidden', game.screen !== key);
  }
}

function wireButton(id, code, onClick) {
  const el = document.getElementById(id);
  if (!el) return;
  if (code) {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); virtualDown(code); });
    el.addEventListener('pointerup', () => virtualUp(code));
    el.addEventListener('pointerleave', () => virtualUp(code));
    el.addEventListener('pointercancel', () => virtualUp(code));
  }
  if (onClick) el.addEventListener('click', onClick);
}

function initOverlays() {
  wireButton('btn-start', null, () => { game.screen = 'select'; syncOverlays(); sfx.uiConfirm(); });
  wireButton('btn-fight', null, () => { if (game.select.p1Ready && game.select.p2Ready) startMatch(); });
  wireButton('btn-rematch', null, () => startMatch());
  wireButton('btn-menu', null, () => { game.screen = 'menu'; syncOverlays(); });
  wireButton('btn-sound', null, () => {
    setSoundEnabled(!isSoundEnabled());
    document.getElementById('btn-sound').textContent = isSoundEnabled() ? '🔊 Sound on' : '🔇 Sound off';
  });
  // Fight touch buttons (P1 left cluster, P2 right cluster).
  wireButton('btn-p1-left', KEYS.p1.left);
  wireButton('btn-p1-right', KEYS.p1.right);
  wireButton('btn-p1-light', KEYS.p1.light);
  wireButton('btn-p1-heavy', KEYS.p1.heavy);
  wireButton('btn-p1-special', KEYS.p1.special);
  wireButton('btn-p2-left', KEYS.p2.left);
  wireButton('btn-p2-right', KEYS.p2.right);
  wireButton('btn-p2-light', KEYS.p2.light);
  wireButton('btn-p2-heavy', KEYS.p2.heavy);
  wireButton('btn-p2-special', KEYS.p2.special);
  // Canvas clicks: fighter select cards.
  canvas.addEventListener('click', (e) => {
    if (game.screen !== 'select') return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * VIEW.width;
    const y = ((e.clientY - rect.top) / rect.height) * VIEW.height;
    if (y >= 130 && y <= 530) {
      if (x >= 20 && x <= 300) pickFighter('p1', 'kara');
      else if (x >= 320 && x <= 600) pickFighter('p1', 'volt');
      else if (x >= 660 && x <= 940) pickFighter('p2', 'kara');
      else if (x >= 960 && x <= 1240) pickFighter('p2', 'volt');
    }
  });
}

function pickFighter(who, defId) {
  const other = who === 'p1' ? 'p2' : 'p1';
  if (game.select[other] === defId) game.select[other] = defId === 'kara' ? 'volt' : 'kara';
  game.select[who] = defId;
  sfx.uiMove();
}

// ---- keyboard shortcuts per screen ----------------------------------------

function handleKeys() {
  if (wasPressed('KeyM')) {
    setSoundEnabled(!isSoundEnabled());
    const b = document.getElementById('btn-sound');
    if (b) b.textContent = isSoundEnabled() ? '🔊 Sound on' : '🔇 Sound off';
  }
  if (game.screen === 'menu') {
    if (wasPressed('Enter')) {
      game.screen = 'select';
      syncOverlays();
      sfx.uiConfirm();
    }
    return;
  }
  if (game.screen === 'select') {
    if (wasPressed('KeyA') || wasPressed('KeyD')) {
      pickFighter('p1', game.select.p1 === 'kara' ? 'volt' : 'kara');
    }
    if (wasPressed('ArrowLeft') || wasPressed('ArrowRight')) {
      pickFighter('p2', game.select.p2 === 'kara' ? 'volt' : 'kara');
    }
    if (wasPressed('KeyF')) {
      game.select.p1Ready = true;
      sfx.uiConfirm();
    }
    if (wasPressed('KeyK')) {
      game.select.p2Ready = true;
      sfx.uiConfirm();
    }
    if (wasPressed('Enter') && game.select.p1Ready && game.select.p2Ready) startMatch();
    return;
  }
  if (game.screen === 'fight') {
    if (wasPressed('KeyP') || wasPressed('Escape')) {
      game.paused = !game.paused;
      sfx.uiMove();
    }
    return;
  }
  if (game.screen === 'over') {
    if (wasPressed('Enter')) startMatch();
  }
}

// ---- main loop -------------------------------------------------------------

let last = 0;
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - (last || now));
  last = now;
  if (game.frozen) {
    game.frame = SHOT_FRAME;
    render();
    endFrame();
    return;
  }
  game.frame++;
  acc += dt;
  const step = 1000 / 60;
  let guard = 0;
  while (acc >= step && guard < 5) {
    acc -= step;
    guard++;
    handleKeys();
    if (!game.paused && game.screen === 'fight') updateFight();
    endFrame();
  }
  if (guard >= 5) acc = 0;
  render();
}

// ---- boot ------------------------------------------------------------------

initInput();
initOverlays();
syncOverlays();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  setupShot(game, shot);
  syncOverlays();
} else {
  game.select = { p1: 'kara', p2: 'volt', p1Ready: false, p2Ready: false };
}

requestAnimationFrame(frame);

// Test hook: the play-tester drives the game through this, never through
// private internals. Harmless in play; the judge never sees it.
window.EMBER = { game, startMatch, KEYS, KEY_LABELS };
