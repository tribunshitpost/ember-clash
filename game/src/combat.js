// EMBER CLASH — combat.js
// One clear job: everything that happens when fists meet faces. Projectiles,
// hit sparks, floating damage numbers, screen shake and hit-stop all live here,
// plus the one function that resolves an attack against a body.

import { VIEW } from './config.js';

export class Projectile {
  constructor(x, y, dir, owner, def) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.owner = owner;
    this.def = def;
    this.vx = dir * 7.5;
    this.r = 16;
    this.dead = false;
  }

  update() {
    this.x += this.vx;
    if (this.x < 20 || this.x > VIEW.width - 20) this.dead = true;
  }

  draw(ctx, frame) {
    const pulse = 1 + Math.sin(frame * 0.5) * 0.15;
    const g = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, 34 * pulse);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, this.def.specialColor);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 34 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 7 * pulse, 0, Math.PI * 2);
    ctx.fill();
    // Trail.
    ctx.fillStyle = this.def.specialColor;
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.35 - i * 0.08;
      ctx.beginPath();
      ctx.arc(this.x - this.dir * i * 16, this.y, 9 - i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

class Particle {
  constructor(x, y, vx, vy, life, color, size) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.color = color;
    this.size = size;
  }
}

class FloatText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 46;
  }
}

// Resolve one attacker's live hitbox against one defender. Returns 'hit',
// 'blocked', or null. Applies damage, knockback, meter and stun through the
// fighters themselves, so the rules live in exactly one place.
export function resolveAttack(attacker, defender, fx) {
  const box = attacker.attackBox();
  if (!box || attacker.attackHasHit) return null;
  const body = defender.bodyBox();
  const overlap =
    box.x < body.x + body.w && box.x + box.w > body.x &&
    box.y < body.y + body.h && box.y + box.h > body.y;
  if (!overlap) return null;
  const move = attacker.currentMove();
  attacker.attackHasHit = true;
  const blocked = defender.blocking && defender.state !== 'ko' && defender.facing !== attacker.facing;
  defender.lastHitHeavy = move.kind === 'heavy';
  defender.takeHit(move.damage, move.knock, attacker.facing, blocked);
  attacker.gainMeter(move.meter);
  defender.gainMeter(blocked ? 2 : 4);
  const hx = defender.x - defender.facing * 30;
  const hy = defender.y - 130;
  if (blocked) {
    fx.sparks(hx, hy, '#9fe8ff', 10);
    fx.float(hx, hy - 20, 'BLOCK', '#9fe8ff');
    fx.shake(3);
    fx.hitStop(2);
  } else {
    fx.sparks(hx, hy, attacker.def.accent, move.kind === 'heavy' ? 22 : 12);
    fx.float(hx, hy - 20, `-${move.damage}`, '#ffd166');
    fx.shake(move.kind === 'heavy' ? 7 : 4);
    fx.hitStop(move.hitStop);
  }
  return blocked ? 'blocked' : 'hit';
}

export class Effects {
  constructor() {
    this.particles = [];
    this.floats = [];
    this.shakeMag = 0;
    this.hitStopFrames = 0;
    this.slowMo = 0;
  }

  sparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6;
      this.particles.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 1, 18 + Math.random() * 14, color, 2 + Math.random() * 3));
    }
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.particles.push(new Particle(x, y, Math.cos(a) * 5, Math.sin(a) * 5, 30, color, 3));
    }
  }

  float(x, y, text, color) {
    this.floats.push(new FloatText(x, y, text, color));
  }

  shake(mag) {
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  hitStop(frames) {
    this.hitStopFrames = Math.max(this.hitStopFrames, frames);
  }

  update() {
    if (this.hitStopFrames > 0) return; // the world freezes for a beat
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floats) {
      f.y -= 1.4;
      f.life--;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
    this.shakeMag *= 0.82;
    if (this.shakeMag < 0.2) this.shakeMag = 0;
  }

  shakeOffset() {
    if (this.shakeMag <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shakeMag * 2,
      y: (Math.random() - 0.5) * this.shakeMag * 2,
    };
  }

  draw(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px system-ui, sans-serif';
    for (const f of this.floats) {
      ctx.globalAlpha = Math.min(1, f.life / 20);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}