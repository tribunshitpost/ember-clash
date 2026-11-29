// EMBER CLASH — stage.js
// One clear job: the dusk rooftop arena. Sky, sinking sun, two parallax skyline
// layers with lit windows, the rooftop floor, and drifting embers. It never fights
// the fighters: dark at the bottom, bright at the horizon line behind them.

import { VIEW } from './config.js';

// Seeded random so a screenshot renders the same embers every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The skyline is fixed, not random: two rows of buildings with lit windows,
// generated once from a seed so every load looks the same.
function buildSkyline(seed, baseY, minH, maxH, color) {
  const rnd = mulberry32(seed);
  const buildings = [];
  let x = -20;
  while (x < VIEW.width + 40) {
    const w = 50 + rnd() * 90;
    const h = minH + rnd() * (maxH - minH);
    const windows = [];
    const cols = Math.floor(w / 18);
    const rows = Math.floor(h / 24);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (rnd() < 0.38) windows.push([c * 18 + 6, r * 24 + 8]);
      }
    }
    // A few rooftops carry a water tower or an antenna.
    const antenna = rnd() < 0.3;
    buildings.push({ x, w, h, windows, antenna });
    x += w + 4 + rnd() * 14;
  }
  return { buildings, baseY, color };
}

const FAR = buildSkyline(101, 470, 120, 260, '#3a2350');
const NEAR = buildSkyline(202, 520, 70, 170, '#241536');
const EMBERS = [];
{
  const rnd = mulberry32(303);
  for (let i = 0; i < 46; i++) {
    EMBERS.push({
      x: rnd() * VIEW.width,
      y: 120 + rnd() * 460,
      s: 1 + rnd() * 2.6,
      drift: 0.2 + rnd() * 0.6,
      rise: 0.15 + rnd() * 0.5,
      hue: rnd() < 0.7 ? '255,150,60' : '255,210,110',
      phase: rnd() * Math.PI * 2,
    });
  }
}

function drawSkyline(ctx, layer, shakeX) {
  ctx.fillStyle = layer.color;
  for (const b of layer.buildings) {
    const bx = b.x + shakeX;
    ctx.fillRect(bx, layer.baseY - b.h, b.w, b.h);
    if (b.antenna) {
      ctx.fillRect(bx + b.w / 2 - 2, layer.baseY - b.h - 26, 4, 26);
      ctx.fillStyle = '#ff5a4a';
      ctx.fillRect(bx + b.w / 2 - 2, layer.baseY - b.h - 30, 4, 4);
      ctx.fillStyle = layer.color;
    }
    ctx.fillStyle = 'rgba(255, 196, 110, 0.75)';
    for (const [wx, wy] of b.windows) ctx.fillRect(bx + wx, layer.baseY - b.h + wy, 7, 10);
    ctx.fillStyle = layer.color;
  }
}

export function drawStage(ctx, frame, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Dusk sky: deep violet at the top, burning orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#4a2358');
  sky.addColorStop(0.72, '#a83c3c');
  sky.addColorStop(0.82, '#e8703a');
  sky.addColorStop(1, '#2a1430');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);

  // Low sun, half-sunk behind the far skyline.
  const sun = ctx.createRadialGradient(880, 430, 8, 880, 430, 130);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 150, 70, 0.55)');
  sun.addColorStop(1, 'rgba(255, 120, 50, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(720, 280, 320, 300);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(880, 430, 42, 0, Math.PI * 2);
  ctx.fill();

  drawSkyline(ctx, FAR, shakeX * 0.3);
  drawSkyline(ctx, NEAR, shakeX * 0.6);

  // Rooftop floor: dark slabs with a warm edge where the sun hits it.
  ctx.fillStyle = '#191022';
  ctx.fillRect(-20, VIEW.ground, VIEW.width + 40, VIEW.height - VIEW.ground + 20);
  ctx.fillStyle = '#3a2140';
  ctx.fillRect(-20, VIEW.ground, VIEW.width + 40, 6);
  ctx.fillStyle = 'rgba(255, 140, 60, 0.35)';
  ctx.fillRect(-20, VIEW.ground + 6, VIEW.width + 40, 2);
  // Slab seams.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 90; x < VIEW.width; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, VIEW.ground + 8);
    ctx.lineTo(x - 30, VIEW.height);
    ctx.stroke();
  }
  // Rooftop props: a vent and an AC unit, out of the fighters' way.
  ctx.fillStyle = '#241636';
  ctx.fillRect(52, VIEW.ground - 46, 64, 46);
  ctx.fillRect(52, VIEW.ground - 54, 70, 8);
  ctx.fillStyle = '#2c1c42';
  ctx.fillRect(1170, VIEW.ground - 34, 58, 34);
  ctx.fillStyle = 'rgba(255, 196, 110, 0.5)';
  for (let i = 0; i < 3; i++) ctx.fillRect(1178 + i * 16, VIEW.ground - 26, 8, 4);

  // Drifting embers, rising slowly, twinkling.
  for (const e of EMBERS) {
    const t = frame * 0.016 + e.phase;
    const y = e.y - ((frame * e.rise) % 480);
    const x = e.x + Math.sin(t * 0.9) * 14 + frame * e.drift * 0.12;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.7));
    ctx.fillStyle = `rgba(${e.hue}, ${0.75 * tw})`;
    ctx.beginPath();
    ctx.arc(((x % VIEW.width) + VIEW.width) % VIEW.width, y < 60 ? y + 480 : y, e.s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
