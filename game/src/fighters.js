// EMBER CLASH — fighters.js
// One clear job: the two fighters. Each one is a small state machine (idle, walk,
// jump, attack, block, hit, KO, win) plus its own vector art: KARA the ember
// knight and VOLT the storm rogue, drawn as distinct silhouettes in canvas paths,
// no image files. Facing always turns toward the opponent.

import { FIGHTERS, MATCH, MOVES, VIEW } from './config.js';

const BODY_W = 34; // half-width of the body box, for hit detection
const BODY_H = 188;

export class Fighter {
  constructor(defId, side) {
    this.def = FIGHTERS[defId];
    this.side = side; // 0 = player one (left), 1 = player two (right)
    this.reset(side === 0 ? 380 : 900, side === 0 ? 1 : -1);
    this.wins = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = VIEW.ground;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = MATCH.maxHealth;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null;
    this.attackHasHit = false;
    this.onGround = true;
    this.blocking = false;
  }

  bodyBox() {
    return { x: this.x - BODY_W, y: this.y - BODY_H, w: BODY_W * 2, h: BODY_H };
  }

  startAttack(kind) {
    if (this.state === 'ko') return false;
    if (kind === 'special' && this.meter < MATCH.specialCost) return false;
    if (kind === 'special') this.meter -= MATCH.specialCost;
    this.attack = kind;
    this.attackHasHit = false;
    this.state = 'attack';
    this.stateFrame = 0;
    return true;
  }

  // Returns the move table entry for the attack in progress, with the fighter's
  // own heavy reach applied.
  currentMove() {
    if (!this.attack) return null;
    const base = MOVES[this.attack];
    if (this.attack === 'heavy') return { ...base, range: this.def.heavyRange, damage: this.def.heavyDamage };
    return base;
  }

  attackBox() {
    const move = this.currentMove();
    if (!move || this.attack === 'special') return null;
    const phase = this.stateFrame;
    if (phase < move.startup || phase >= move.startup + move.active) return null;
    const reach = move.range;
    const x0 = this.facing > 0 ? this.x + 10 : this.x - 10 - reach;
    return { x: x0, y: this.y - 165, w: reach, h: 120 };
  }

  takeHit(damage, knock, dir, blocked) {
    if (this.state === 'ko') return;
    const real = blocked ? MATCH.chipDamage : damage;
    this.hp = Math.max(0, this.hp - real);
    this.vx = dir * knock * (blocked ? 0.4 : 1);
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.attack = null;
      return;
    }
    if (!blocked) {
      this.state = 'hit';
      this.stateFrame = 0;
      this.attack = null;
    }
  }

  gainMeter(amount) {
    this.meter = Math.min(MATCH.maxMeter, this.meter + amount);
  }

  update(input, opponent) {
    this.stateFrame++;
    const onGround = this.onGround;

    // Face the opponent whenever standing.
    if (this.state !== 'ko' && this.state !== 'attack') {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case 'ko':
      case 'win':
        break;
      case 'attack': {
        const move = this.currentMove();
        const total = move.startup + move.active + move.recover;
        // A little forward drift on heavy swings.
        if (this.attack === 'heavy' && this.stateFrame <= move.startup) this.vx = this.facing * 1.2;
        if (this.stateFrame >= total) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.attack = null;
          this.vx = 0;
        }
        break;
      }
      case 'hit': {
        // Hitstun: 12 frames light, 18 heavy; then back to idle.
        const stun = this.lastHitHeavy ? 18 : 12;
        if (this.stateFrame >= stun) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }
      default: {
        // Standing states: idle / walk / jump / block.
        this.blocking = !!input.block && onGround;
        if (input.jump && onGround) {
          this.vy = this.def.jumpV;
          this.onGround = false;
          this.state = 'jump';
          this.stateFrame = 0;
        } else if (input.light) {
          this.startAttack('light');
        } else if (input.heavy) {
          this.startAttack('heavy');
        } else if (input.special) {
          this.startAttack('special');
        } else if (input.toward || input.away) {
          const dir = input.toward ? this.facing : -this.facing;
          this.vx = dir * this.def.speed;
          this.state = 'walk';
        } else {
          this.vx = 0;
          this.state = this.blocking ? 'block' : 'idle';
        }
      }
    }

    // Physics: gravity, ground, walls, and never walking through the opponent.
    this.vy += MATCH.gravity;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= VIEW.ground) {
      this.y = VIEW.ground;
      this.vy = 0;
      if (!this.onGround) {
        this.onGround = true;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateFrame = 0;
        }
      }
    }
    if (this.x < VIEW.leftWall) this.x = VIEW.leftWall;
    if (this.x > VIEW.rightWall) this.x = VIEW.rightWall;
    const gap = 74;
    if (this.state !== 'ko' && opponent.state !== 'ko') {
      if (Math.abs(this.x - opponent.x) < gap && Math.abs(this.y - opponent.y) < 120) {
        const push = (gap - Math.abs(this.x - opponent.x)) / 2;
        const dir = this.x < opponent.x ? -1 : 1;
        this.x += dir * push;
        opponent.x -= dir * push;
      }
    }
    // Friction on the ground when not walking.
    if (this.onGround && this.state !== 'walk' && this.state !== 'attack') this.vx *= 0.7;
    if (Math.abs(this.vx) < 0.1) this.vx = 0;
  }

  // ---- vector art -------------------------------------------------------
  // Drawn in local space: origin at the feet, facing +1 (right). The caller
  // flips the context for fighters facing left. Every pose is a variation of
  // the same body, so the two fighters read as people, not sprites.

  draw(ctx, frame) {
    const d = this.def;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    // Soft shadow on the rooftop.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.state === 'ko') {
      this.drawLying(ctx, d);
      ctx.restore();
      return;
    }

    const t = frame * 0.016;
    const bob = this.state === 'idle' ? Math.sin(t * 2.4 + this.side * 2) * 2.5 : 0;
    const lean = this.state === 'walk' ? 0.12 : this.state === 'hit' ? -0.28 : this.state === 'block' ? -0.06 : 0.03;
    const crouch = this.state === 'block' ? 12 : 0;

    ctx.translate(0, -crouch);
    ctx.rotate(lean);

    // Legs: back leg and front leg, posed by state.
    const walkSwing = this.state === 'walk' ? Math.sin(t * 9) * 14 : 0;
    const jumpTuck = this.state === 'jump' ? 1 : 0;
    this.drawLeg(ctx, d, -12, walkSwing, jumpTuck, false);
    this.drawLeg(ctx, d, 12, -walkSwing, jumpTuck, true);

    // Torso: a tapered tabard in the fighter's cloth colour.
    ctx.fillStyle = d.cloth;
    ctx.beginPath();
    ctx.moveTo(-24, -168);
    ctx.quadraticCurveTo(0, -176, 24, -168);
    ctx.lineTo(20, -84);
    ctx.quadraticCurveTo(0, -76, -20, -84);
    ctx.closePath();
    ctx.fill();
    // Chest plate / sash in the fighter's colour.
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.moveTo(-20, -158);
    ctx.lineTo(20, -158);
    ctx.lineTo(16, -128);
    ctx.lineTo(-16, -128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(-3, -158, 6, 30);

    // Belt.
    ctx.fillStyle = '#1a1024';
    ctx.fillRect(-22, -92, 44, 8);
    ctx.fillStyle = d.accent;
    ctx.fillRect(-5, -92, 10, 8);

    // Head: helmet for KARA, hood for VOLT, with a glowing eye slit.
    if (this.def.id === 'kara') this.drawKnightHead(ctx, d, bob);
    else this.drawRogueHead(ctx, d, bob);

    // Arms and weapon, posed by state.
    this.drawArms(ctx, d, frame);

    ctx.restore();
  }

  drawLeg(ctx, d, hipX, swing, tuck, front) {
    const kneeY = -46 + (tuck ? 26 : 0);
    const footX = hipX + swing + (tuck ? 10 : 0);
    const footY = tuck ? -26 : 0;
    ctx.strokeStyle = front ? d.dark : '#241a2e';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, -84);
    ctx.lineTo(hipX + swing * 0.4, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    // Boot.
    ctx.fillStyle = front ? d.dark : '#1d1426';
    ctx.fillRect(footX - 4, footY - 8, 22, 9);
  }

  drawKnightHead(ctx, d, bob) {
    const hy = -186 + bob * 0.4;
    // Plume.
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-8, hy - 8);
    ctx.quadraticCurveTo(0, hy - 30, 16, hy - 12);
    ctx.quadraticCurveTo(6, hy - 6, -8, hy - 8);
    ctx.fill();
    // Helm.
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.moveTo(-15, hy + 12);
    ctx.quadraticCurveTo(-17, hy - 12, 0, hy - 14);
    ctx.quadraticCurveTo(17, hy - 12, 15, hy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.color;
    ctx.fillRect(-15, hy + 2, 30, 4);
    // Glowing eye slit.
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(2, hy - 2, 10, 3);
  }

  drawRogueHead(ctx, d, bob) {
    const hy = -186 + bob * 0.4;
    // Hood.
    ctx.fillStyle = d.cloth;
    ctx.beginPath();
    ctx.moveTo(-16, hy + 12);
    ctx.quadraticCurveTo(-20, hy - 14, 0, hy - 16);
    ctx.quadraticCurveTo(20, hy - 14, 16, hy + 12);
    ctx.quadraticCurveTo(8, hy + 2, 0, hy + 4);
    ctx.quadraticCurveTo(-8, hy + 2, -16, hy + 12);
    ctx.fill();
    // Face shadow with glowing eyes.
    ctx.fillStyle = '#120a1e';
    ctx.beginPath();
    ctx.ellipse(4, hy - 2, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(0, hy - 4, 4, 2);
    ctx.fillRect(8, hy - 4, 4, 2);
    // Scarf trailing behind.
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, hy + 8);
    ctx.quadraticCurveTo(-30, hy + 14 + Math.sin(hy) * 2, -44, hy + 6);
    ctx.stroke();
  }

  drawArms(ctx, d, frame) {
    const t = frame * 0.016;
    const sy = -152; // shoulder height
    if (this.state === 'attack' && this.attack) {
      const move = this.currentMove();
      const p = move ? Math.min(1, this.stateFrame / (move.startup + move.active)) : 0;
      if (this.attack === 'light') {
        // Straight jab: front arm snaps out.
        const ext = 26 + p * 42;
        ctx.strokeStyle = d.dark;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(6, sy);
        ctx.lineTo(6 + ext, sy + 6);
        ctx.stroke();
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.arc(6 + ext, sy + 6, 8, 0, Math.PI * 2);
        ctx.fill();
        this.drawRearArm(ctx, d, sy);
        if (this.def.id === 'kara') this.drawSword(ctx, d, 6 + ext, sy + 6, 0.5);
      } else if (this.attack === 'heavy') {
        // Big overhead swing / high kick.
        const ang = -2.2 + p * 2.6;
        if (this.def.id === 'kara') {
          ctx.strokeStyle = d.dark;
          ctx.lineWidth = 11;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(6, sy);
          ctx.lineTo(6 + Math.cos(ang) * 34, sy + Math.sin(ang) * 34);
          ctx.stroke();
          this.drawSword(ctx, d, 6 + Math.cos(ang) * 34, sy + Math.sin(ang) * 34, ang);
        } else {
          // VOLT's heavy is a high roundhouse: leg extended, body twisted.
          ctx.strokeStyle = d.dark;
          ctx.lineWidth = 13;
          ctx.beginPath();
          ctx.moveTo(0, -84);
          ctx.lineTo(Math.cos(ang * 0.4) * 62, -84 + Math.sin(ang * 0.4) * 62 - 40);
          ctx.stroke();
          ctx.fillStyle = d.accent;
          ctx.beginPath();
          ctx.arc(Math.cos(ang * 0.4) * 62, -84 + Math.sin(ang * 0.4) * 62 - 40, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        this.drawRearArm(ctx, d, sy);
      } else {
        // Special: both arms thrust forward, palms open.
        ctx.strokeStyle = d.dark;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(6, sy);
        ctx.lineTo(52, sy + 4);
        ctx.moveTo(-4, sy + 12);
        ctx.lineTo(44, sy + 16);
        ctx.stroke();
        ctx.fillStyle = this.def.specialColor;
        ctx.beginPath();
        ctx.arc(56, sy + 8, 10 + Math.sin(t * 10) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (this.state === 'block') {
      // Guard: both forearms crossed in front, with a faint guard shimmer.
      ctx.strokeStyle = d.dark;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, sy);
      ctx.lineTo(30, sy - 6);
      ctx.moveTo(-2, sy + 14);
      ctx.lineTo(28, sy + 20);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(159, 232, 255, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(34, sy + 6, 26, -1.2, 1.2);
      ctx.stroke();
      return;
    }
    if (this.state === 'hit') {
      // Arms flung back.
      ctx.strokeStyle = d.dark;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, sy);
      ctx.lineTo(-26, sy - 18);
      ctx.moveTo(-2, sy + 14);
      ctx.lineTo(-30, sy + 2);
      ctx.stroke();
      return;
    }
    if (this.state === 'win') {
      // Weapon / arms raised in victory.
      ctx.strokeStyle = d.dark;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, sy);
      ctx.lineTo(22, sy - 44);
      ctx.moveTo(-4, sy + 12);
      ctx.lineTo(-20, sy - 30);
      ctx.stroke();
      if (this.def.id === 'kara') this.drawSword(ctx, d, 22, sy - 44, -1.4);
      return;
    }
    // Idle / walk / jump: relaxed guard, slight swing.
    const swing = this.state === 'walk' ? Math.sin(t * 9) * 6 : Math.sin(t * 2.4) * 2;
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, sy);
    ctx.lineTo(20, sy + 26 + swing);
    ctx.moveTo(-4, sy + 12);
    ctx.lineTo(-16, sy + 34 - swing);
    ctx.stroke();
    if (this.def.id === 'kara') this.drawSword(ctx, d, 20, sy + 26 + swing, 1.1);
  }

  drawRearArm(ctx, d, sy) {
    ctx.strokeStyle = '#241a2e';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, sy + 12);
    ctx.lineTo(-18, sy + 30);
    ctx.stroke();
  }

  drawSword(ctx, d, hx, hy, ang) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang);
    ctx.fillStyle = '#8a6b3a';
    ctx.fillRect(-3, -6, 7, 14); // grip + guard
    ctx.fillStyle = '#d7dce4';
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(4, -6);
    ctx.lineTo(2, -64);
    ctx.lineTo(0, -72);
    ctx.lineTo(-2, -64);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.color;
    ctx.fillRect(-4, -10, 8, 4);
    ctx.restore();
  }

  drawLying(ctx, d) {
    // KO: flat on the rooftop, weapon dropped beside, eyes X'd out.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(30, 4, 90, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(10, -14);
    ctx.rotate(0.04);
    // Body horizontal.
    ctx.fillStyle = d.cloth;
    ctx.fillRect(-70, -16, 130, 30);
    ctx.fillStyle = d.color;
    ctx.fillRect(-40, -16, 46, 30);
    // Legs stretched out.
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-70, 0);
    ctx.lineTo(-108, 4);
    ctx.moveTo(-70, 8);
    ctx.lineTo(-104, 16);
    ctx.stroke();
    // Head.
    ctx.fillStyle = d.id === 'kara' ? '#c8ccd4' : d.cloth;
    ctx.beginPath();
    ctx.arc(72, -2, 15, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars.
    ctx.fillStyle = d.accent;
    for (let i = 0; i < 3; i++) {
      const a = -0.8 + i * 0.7;
      ctx.beginPath();
      ctx.arc(72 + Math.cos(a) * 24, -22 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (d.id === 'kara') this.drawSword(ctx, d, 150, 2, 1.35);
  }
}
