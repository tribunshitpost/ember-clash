// WAYANG DUEL — the puppets: every fighter is drawn as a wayang kulit shadow
// puppet in canvas vector art. Dark hide silhouette, gold trim, a tall crown,
// a weapon in the front hand, and the dalang's control rods rising out of frame.
// No image files: the art is code, so the game loads nothing over the network.

const BODY = '#17100a';
const GOLD = '#d4a017';
const GOLD_DIM = '#8a6a10';

/** A thick round-capped limb segment. */
function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** A filled polygon from a list of [x, y] points. */
function poly(ctx, points, fill, stroke = null, lineWidth = 2) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/** The tall crown of a wayang hero, different for each fighter. */
function drawCrown(ctx, def, t) {
  const sway = Math.sin(t * 1.4) * 1.5;
  ctx.save();
  ctx.translate(2 + sway, -16);
  if (def.id === 'bima') {
    poly(ctx, [[-12, 6], [-16, -22], [-7, -14], [-3, -34], [2, -16], [8, -30], [12, -8], [14, 4]], BODY, GOLD, 2);
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(0, -6, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-6, -16, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -18, 1.8, 0, Math.PI * 2); ctx.fill();
  } else {
    poly(ctx, [[-11, 6], [-13, -16], [-5, -10], [-2, -26], [3, -12], [10, -20], [12, -4], [13, 5]], BODY, GOLD, 2);
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(0, -8, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, -8, 5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

/** The weapon in the front hand: Bima's gada, Arjuna's bow. */
function drawWeapon(ctx, def, handX, handY, angle, pose) {
  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(angle);
  if (def.id === 'bima') {
    limb(ctx, 0, 0, 0, -46, 9, BODY);
    ctx.fillStyle = BODY;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -54, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 13, -54 + Math.sin(a) * 13);
      ctx.lineTo(Math.cos(a) * 19, -54 + Math.sin(a) * 19);
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(0, -54, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = BODY;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(16, 0, 34, -Math.PI * 0.62, Math.PI * 0.62); ctx.stroke();
    ctx.strokeStyle = GOLD_DIM;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(16 + 34 * Math.cos(-Math.PI * 0.62), 34 * Math.sin(-Math.PI * 0.62));
    ctx.lineTo(16 + 34 * Math.cos(Math.PI * 0.62), 34 * Math.sin(Math.PI * 0.62)); ctx.stroke();
    if (pose === 'attack') {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(78, 0); ctx.stroke();
      poly(ctx, [[78, 0], [68, -4], [68, 4]], GOLD);
    }
  }
  ctx.restore();
}

/**
 * Draw one fighter. `f` carries x (feet), y (feet), facing (+1 right, -1 left),
 * pose ('idle' | 'walk' | 'jump' | 'attack' | 'block' | 'hit' | 'ko' | 'win'),
 * poseT (seconds in the pose), attackKind ('jab' | 'heavy' | 'special'),
 * walkPhase, and def (its FIGHTERS entry). `time` is the global clock.
 */
export function drawFighter(ctx, f, time) {
  const def = f.def;
  const groundY = f.groundY;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  // Ground shadow.
  const shadowScale = Math.max(0.45, 1 - (groundY - f.y) / 420);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, groundY - f.y + 6, 46 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.pose === 'ko') {
    ctx.rotate(-Math.PI / 2 * 0.92);
    ctx.translate(6, 0);
  }

  const bob = f.pose === 'idle' ? Math.sin(time * 2 + f.x * 0.01) * 2 : 0;
  const crouch = f.pose === 'block' ? 8 : f.pose === 'hit' ? 4 : 0;
  const lean = f.pose === 'hit' ? -0.22 : f.pose === 'attack' && f.attackKind === 'heavy' ? 0.16 : f.pose === 'walk' ? 0.08 : 0;
  const hipY = -72 + crouch - bob;
  const shoulderY = hipY - 42;
  const headY = shoulderY - 16;

  // Control rods: the dalang's sticks, rising from the hands out of frame.
  // A fallen puppet's rods are dropped, so they are not drawn when KO'd.
  if (f.pose !== 'ko') {
    const rodTop = -groundY - 40;
    ctx.strokeStyle = 'rgba(20,12,6,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(26, -30); ctx.lineTo(44, rodTop); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-30, rodTop); ctx.stroke();
  }

  // Legs.
  const step = f.pose === 'walk' ? Math.sin(f.walkPhase) * 16 : f.pose === 'jump' ? 10 : 0;
  const lift = f.pose === 'walk' ? Math.max(0, Math.sin(f.walkPhase)) * -10 : f.pose === 'jump' ? -14 : 0;
  limb(ctx, -4, hipY, -14 - step * 0.4, 0, 13, BODY);
  limb(ctx, -14 - step * 0.4, 0, -18 - step, lift, 11, BODY);
  limb(ctx, 4, hipY, 14 + step * 0.4, 0, 13, BODY);
  limb(ctx, 14 + step * 0.4, 0, 18 + step, Math.max(0, Math.sin(f.walkPhase + Math.PI)) * -10, 11, BODY);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(-18 - step, lift, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(18 + step, Math.max(0, Math.sin(f.walkPhase + Math.PI)) * -10, 2, 0, Math.PI * 2); ctx.fill();

  // Torso: slim wayang waist with sash.
  ctx.save();
  ctx.translate(0, hipY + 4);
  ctx.rotate(lean);
  poly(ctx, [[-13, 0], [-16, -40], [-9, -46], [10, -46], [15, -6], [9, 2]], BODY, GOLD, 2);
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(12, -20); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(0, -26, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-4, -34, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -34, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Back arm.
  const backSwing = f.pose === 'walk' ? Math.sin(f.walkPhase + Math.PI) * 8 : 0;
  limb(ctx, -6, shoulderY + 4, -22 + backSwing, shoulderY + 26, 9, BODY);

  // Front arm + weapon, posed by the current move.
  let handX = 22;
  let handY = shoulderY + 22;
  let weaponAngle = -0.5;
  if (f.pose === 'attack') {
    const k = f.attackKind;
    const p = Math.min(1, f.poseT / 0.28);
    if (k === 'jab') { handX = 22 + p * 34; handY = shoulderY + 16; weaponAngle = -1.35; }
    if (k === 'heavy') { handX = 18 + Math.sin(p * Math.PI) * 26; handY = shoulderY - 26 + p * 46; weaponAngle = -2.4 + p * 2.2; }
    if (k === 'special') { handX = 26; handY = shoulderY - 30; weaponAngle = -1.9; }
  } else if (f.pose === 'block') {
    handX = 34; handY = shoulderY - 2; weaponAngle = -1.57;
  } else if (f.pose === 'hit') {
    handX = 8; handY = shoulderY + 2; weaponAngle = -0.2;
  } else if (f.pose === 'win') {
    handX = 20; handY = shoulderY - 44; weaponAngle = -1.9;
  } else if (f.pose === 'jump') {
    handX = 26; handY = shoulderY - 6; weaponAngle = -1.1;
  }
  limb(ctx, 6, shoulderY + 4, handX, handY, 9, BODY);
  drawWeapon(ctx, def, handX, handY, weaponAngle, f.pose);

  // Head in profile, with the crown.
  ctx.save();
  ctx.translate(4, headY + bob * 0.4);
  ctx.scale(1.15, 1.15);
  ctx.rotate(f.pose === 'hit' ? -0.18 : f.pose === 'win' ? -0.1 : 0.04);
  poly(ctx, [[-8, 2], [-10, -14], [-2, -20], [8, -16], [12, -6], [8, 4]], BODY, GOLD, 2);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(4, -10, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(2, -4); ctx.stroke();
  drawCrown(ctx, def, time);
  ctx.restore();

  // Gold chest medallion.
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(0, hipY - 24, 3, 0, Math.PI * 2); ctx.fill();

  ctx.restore();

  // Dizzy stars over a knocked-out puppet.
  if (f.pose === 'ko') {
    for (let i = 0; i < 3; i += 1) {
      const a = time * 2.4 + (i * Math.PI * 2) / 3;
      const sx = f.x + Math.cos(a) * 26 * f.facing;
      const sy = f.y - 96 + Math.sin(a) * 10;
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}
