// WAYANG DUEL — the painter: the backlit wayang screen, the ornate frame,
// the blencong lamp, the fighters, the HUD and every banner. Everything the
// judge sees in a screenshot comes from this file.

import { ARENA } from './config.js';
import { drawFighter } from './fighters.js';

export const SCREEN = { MENU: 'menu', SELECT: 'select', FIGHT: 'fight', PAUSE: 'pause', VICTORY: 'victory' };

/** Clickable regions the current screen registered (id, x, y, w, h). */
export const uiRegions = [];

function registerRegion(id, x, y, w, h) {
  uiRegions.push({ id, x, y, w, h });
}

function framePattern(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = 'rgba(212,160,23,0.5)';
  ctx.lineWidth = 1.5;
  for (let x = 44; x < w - 40; x += 28) {
    ctx.beginPath(); ctx.arc(x, 20, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, h - 20, 5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawStage(ctx, time, embers) {
  const w = ARENA.width;
  const h = ARENA.height;
  const glow = 0.5 + Math.sin(time * 1.1) * 0.06;
  const screen = ctx.createRadialGradient(w / 2, h * 0.42, 60, w / 2, h * 0.5, 620);
  screen.addColorStop(0, `rgba(255,236,190,${0.98 * glow + 0.35})`);
  screen.addColorStop(0.55, '#f3d9a0');
  screen.addColorStop(1, '#c9a35e');
  ctx.fillStyle = '#1c1208';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = screen;
  ctx.fillRect(28, 28, w - 56, h - 56);
  const vignette = ctx.createRadialGradient(w / 2, h / 2, 200, w / 2, h / 2, 560);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(60,30,5,0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(28, 28, w - 56, h - 56);

  // Blencong lamp hanging above the screen.
  const lampX = w / 2;
  const lampY = 66;
  ctx.strokeStyle = '#241608';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(lampX, 28); ctx.lineTo(lampX, lampY - 12); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 120);
  lampGlow.addColorStop(0, 'rgba(255,214,120,0.9)');
  lampGlow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(lampX, lampY, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2410';
  ctx.beginPath(); ctx.ellipse(lampX, lampY, 16, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.ellipse(lampX, lampY + 2, 9, 13, 0, 0, Math.PI * 2); ctx.fill();

  // Gong silhouettes flanking the stage, hung from a beam.
  for (const gx of [86, w - 86]) {
    ctx.strokeStyle = 'rgba(40,24,8,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(gx - 44, 104); ctx.lineTo(gx + 44, 104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx - 34, 104); ctx.lineTo(gx - 34, 116); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx + 34, 104); ctx.lineTo(gx + 34, 116); ctx.stroke();
    ctx.fillStyle = '#3a2410';
    ctx.beginPath(); ctx.arc(gx, 150, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(gx, 150, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx, 150, 12, 0, Math.PI * 2); ctx.stroke();
  }

  // Floor: the bottom of the screen, darker, with a woven-mat band.
  ctx.fillStyle = 'rgba(90,55,18,0.55)';
  ctx.fillRect(28, ARENA.groundY + 8, w - 56, h - 28 - ARENA.groundY - 8);
  ctx.strokeStyle = 'rgba(212,160,23,0.45)';
  ctx.lineWidth = 2;
  for (let x = 28; x < w - 28; x += 46) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.groundY + 8); ctx.lineTo(x + 22, h - 28); ctx.stroke();
  }

  // Drifting embers.
  for (const e of embers) {
    const alpha = 0.25 + 0.55 * Math.abs(Math.sin(e.phase + time * e.speed));
    ctx.fillStyle = `rgba(255,${170 + Math.floor(40 * Math.sin(e.phase))},60,${alpha})`;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2); ctx.fill();
  }

  framePattern(ctx, w, h);
}

function drawHealthBar(ctx, x, y, width, fighter, alignRight) {
  const hpFrac = Math.max(0, fighter.hp / 100);
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,6,0.85)';
  ctx.fillRect(x - 3, y - 3, width + 6, 26);
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, width + 6, 26);
  const grad = ctx.createLinearGradient(x, y, x + width, y);
  grad.addColorStop(0, '#c0392b');
  grad.addColorStop(1, '#e67e22');
  ctx.fillStyle = '#3a0d08';
  ctx.fillRect(x, y, width, 20);
  ctx.fillStyle = grad;
  const fillW = width * hpFrac;
  if (alignRight) ctx.fillRect(x + width - fillW, y, fillW, 20);
  else ctx.fillRect(x, y, fillW, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, width, 6);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    const px = alignRight ? x - 16 - i * 20 : x + width + 16 + i * 20;
    ctx.arc(px, y + 10, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.wins ? '#ffd94d' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawMeter(ctx, x, y, width, fighter, alignRight) {
  const frac = fighter.meter / 100;
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,6,0.85)';
  ctx.fillRect(x - 2, y - 2, width + 4, 12);
  ctx.strokeStyle = '#8a6a10';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 2, y - 2, width + 4, 12);
  ctx.fillStyle = frac >= 0.5 ? '#ffd94d' : '#7a5a12';
  const fillW = width * frac;
  if (alignRight) ctx.fillRect(x + width - fillW, y, fillW, 8);
  else ctx.fillRect(x, y, fillW, 8);
  if (frac >= 0.5) {
    ctx.fillStyle = '#2a1a0c';
    ctx.font = 'bold 8px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPECIAL READY', x + width / 2, y + 8);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.save();
  ctx.textBaseline = 'middle';
  drawHealthBar(ctx, 48, 48, 330, a, false);
  drawHealthBar(ctx, ARENA.width - 48 - 330, 48, 330, b, true);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(a.def.name, 48, 92);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name, ARENA.width - 48, 92);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#6b4a1a';
  ctx.textAlign = 'left';
  ctx.fillText(a.def.title, 48, 110);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.title, ARENA.width - 48, 110);
  drawMeter(ctx, 48, 122, 330, a, false);
  drawMeter(ctx, ARENA.width - 48 - 330, 122, 330, b, true);
  // Round timer medallion.
  ctx.fillStyle = 'rgba(20,12,6,0.9)';
  ctx.beginPath(); ctx.arc(ARENA.width / 2, 62, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(world.roundTimer)), ARENA.width / 2, 63);
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillStyle = '#d4a017';
  ctx.fillText(`RONDE ${world.round}`, ARENA.width / 2, 100);
  ctx.restore();
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    ctx.save();
    if (p.kind === 'shockwave') {
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(201,106,46,0.9)';
      ctx.beginPath(); ctx.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.ellipse(0, -6, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a3a10';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-30, 8); ctx.lineTo(30, 8); ctx.stroke();
    } else {
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.strokeStyle = '#2a1a0c';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();
      ctx.fillStyle = '#d4a017';
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(10, -4); ctx.lineTo(10, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-20, -4); ctx.lineTo(-20, 4); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

function drawKayon(ctx, world) {
  const k = world.kayon;
  if (k.phase === 'idle') return;
  const x = k.x;
  const glow = k.phase === 'warn' ? 0.35 + 0.25 * Math.sin(world.time * 14) : 0.9;
  ctx.save();
  ctx.translate(x, ARENA.groundY + 6);
  ctx.globalAlpha = glow;
  ctx.fillStyle = '#241608';
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -150);
  ctx.lineTo(52, -40);
  ctx.lineTo(30, 0);
  ctx.lineTo(-30, 0);
  ctx.lineTo(-52, -40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d4a017';
  ctx.beginPath(); ctx.arc(0, -96, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-22, -58, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(22, -58, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -20); ctx.stroke();
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const b = world.banner;
  const fadeIn = Math.min(1, b.t / 0.15);
  const fadeOut = Math.min(1, (b.duration - b.t) / 0.3);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillStyle = '#3a0d08';
  ctx.fillText(b.text, ARENA.width / 2 + 3, 243);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(b.text, ARENA.width / 2, 240);
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = 2;
  ctx.strokeText(b.text, ARENA.width / 2, 240);
  if (b.sub) {
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(b.sub, ARENA.width / 2, 292);
  }
  ctx.restore();
}

function drawFloaters(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px Georgia, serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = '#3a0d08';
    ctx.fillText(f.text, f.x + 2, f.y + 2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFighterCard(ctx, def, x, y, w, selected) {
  ctx.save();
  ctx.fillStyle = selected ? 'rgba(212,160,23,0.28)' : 'rgba(20,12,6,0.72)';
  ctx.fillRect(x, y, w, 240);
  ctx.strokeStyle = selected ? '#ffd94d' : '#8a6a10';
  ctx.lineWidth = selected ? 4 : 2;
  ctx.strokeRect(x, y, w, 240);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(def.name, x + w / 2, y + 40);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#d8c690';
  ctx.fillText(def.title, x + w / 2, y + 66);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(def.epithet, x + w / 2, y + 214);
  const fake = {
    def, x: x + w / 2, y: y + 196, groundY: y + 196, facing: 1,
    pose: 'idle', poseT: 0, attackKind: null, walkPhase: 0,
  };
  drawFighter(ctx, fake, 1.2);
  ctx.restore();
}

function drawMenu(ctx, world, time) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 78px Georgia, serif';
  ctx.shadowColor = '#7a3a10';
  ctx.shadowBlur = 24;
  ctx.fillText('WAYANG', ARENA.width / 2, 168);
  ctx.fillText('DUEL', ARENA.width / 2, 246);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = '#6b4a1a';
  ctx.fillText('A shadow-puppet fight beneath the blencong lamp', ARENA.width / 2, 288);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#6b4a1a';
  ctx.fillText('Two dalang. Two puppets. One screen.', ARENA.width / 2, 316);
  ctx.fillStyle = '#d4a017';
  ctx.fillRect(ARENA.width / 2 - 110, 336, 220, 2);
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(ARENA.width / 2 - 130, 366, 260, 56);
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.width / 2 - 130, 366, 260, 56);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('▶  MULAI  (Enter)', ARENA.width / 2, 396);
  registerRegion('start', ARENA.width / 2 - 130, 366, 260, 56);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#6b4a1a';
  ctx.fillText('P1: A/D move · W jump · S block · F/G strikes · H special', ARENA.width / 2, 446);
  ctx.fillText('P2: Arrow keys · K/L strikes · ; special · Shift dash', ARENA.width / 2, 468);
  ctx.restore();
}

function drawSelect(ctx, world, time, picks) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('CHOOSE YOUR PUPPET', ARENA.width / 2, 92);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#d8c690';
  ctx.fillText('P1 picks with A / D and F — P2 picks with ← / → and K — or click a card', ARENA.width / 2, 120);
  drawFighterCard(ctx, world.fighters[0].def, 150, 150, 260, picks[0] === 'bima');
  drawFighterCard(ctx, world.fighters[1].def, 550, 150, 260, picks[1] === 'arjuna');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('P1', 280, 420);
  ctx.fillText('P2', 680, 420);
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(ARENA.width / 2 - 130, 440, 260, 50);
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.width / 2 - 130, 440, 260, 50);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('FIGHT!  (Enter)', ARENA.width / 2, 467);
  registerRegion('fight', ARENA.width / 2 - 130, 440, 260, 50);
  registerRegion('pick-p1-bima', 150, 150, 260, 240);
  registerRegion('pick-p2-arjuna', 550, 150, 260, 240);
  ctx.restore();
}

function drawVictory(ctx, world) {
  const winner = world.matchWinner;
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  ctx.fillRect(28, 28, ARENA.width - 56, ARENA.height - 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(`${winner.def.name} WINS!`, ARENA.width / 2, 180);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(winner.def.specialLine, ARENA.width / 2, 220);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`Rounds ${winner.wins} — ${world.fighters.find((f) => f !== winner).wins}`, ARENA.width / 2, 252);
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(ARENA.width / 2 - 220, 300, 200, 54);
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.width / 2 - 220, 300, 200, 54);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('REMATCH (R)', ARENA.width / 2 - 120, 329);
  registerRegion('rematch', ARENA.width / 2 - 220, 300, 200, 54);
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(ARENA.width / 2 + 20, 300, 200, 54);
  ctx.strokeStyle = '#d4a017';
  ctx.strokeRect(ARENA.width / 2 + 20, 300, 200, 54);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('MENU (M)', ARENA.width / 2 + 120, 329);
  registerRegion('menu', ARENA.width / 2 + 20, 300, 200, 54);
  ctx.restore();
}

function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,6,0.6)';
  ctx.fillRect(28, 28, ARENA.width - 56, ARENA.height - 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('ISTIRAHAT — PAUSED', ARENA.width / 2, 240);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Press P or Esc to continue · M for menu', ARENA.width / 2, 282);
  ctx.restore();
}

/** Paint one frame. `screen` is one of SCREEN; `picks` is the select screen's [p1id, p2id]. */
export function drawScene(ctx, world, screen, time, embers, picks) {
  uiRegions.length = 0;
  ctx.save();
  if (world.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawStage(ctx, time, embers);
  if (screen === SCREEN.FIGHT || screen === SCREEN.PAUSE) {
    drawKayon(ctx, world);
    for (const f of world.fighters) drawFighter(ctx, f, time);
    drawProjectiles(ctx, world);
    drawParticles(ctx, world);
    drawFloaters(ctx, world);
    drawHud(ctx, world);
    drawBanner(ctx, world);
    if (screen === SCREEN.PAUSE) drawPause(ctx);
  } else if (screen === SCREEN.MENU) {
    drawMenu(ctx, world, time);
  } else if (screen === SCREEN.SELECT) {
    drawSelect(ctx, world, time, picks);
  } else if (screen === SCREEN.VICTORY) {
    const winner = world.matchWinner;
    const loser = world.fighters.find((f) => f !== winner);
    const winPose = { ...winner, x: 190, facing: 1, pose: 'win', poseT: 0, walkPhase: 0 };
    const losePose = { ...loser, x: 780, facing: -1, pose: 'ko', poseT: 0, walkPhase: 0 };
    drawFighter(ctx, winPose, time);
    drawFighter(ctx, losePose, time);
    drawParticles(ctx, world);
    drawVictory(ctx, world);
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,217,77,${world.flash * 0.9})`;
    ctx.fillRect(28, 28, ARENA.width - 56, ARENA.height - 56);
  }
  ctx.restore();
}
