// WAYANG DUEL — the fight itself: physics, strikes, blocks and parries,
// the Kayon hazard, projectiles, rounds and the match. Pure rules, no drawing:
// render.js paints whatever this module decides.

import { ARENA, FIGHTERS, KAYON, PARRY_WINDOW, BLOCK_REDUCTION, METER_MAX } from './config.js';

const GRAVITY = 1900;
const FIGHTER_HALF_WIDTH = 34;

function makeFighter(def, x, facing, groundY) {
  return {
    def, x, y: groundY, groundY, vx: 0, vy: 0, facing,
    hp: 100, meter: 0, wins: 0,
    pose: 'idle', poseT: 0, attackKind: null, attackHitDone: false,
    walkPhase: 0, onGround: true, jumpsUsed: 0,
    dashCooldown: 0, dashTime: 0, dashDir: 1,
    blockSince: -10, stagger: 0, invulnerable: 0,
  };
}

/** A fresh match between two fighter ids. `audio` may be null (silent tests). */
export function createWorld(seed, p1id, p2id, audio) {
  const world = {
    seed, audio: audio || null, time: 0, timeScale: 1,
    fighters: [
      makeFighter(FIGHTERS[p1id], ARENA.width * 0.32, 1, ARENA.groundY),
      makeFighter(FIGHTERS[p2id], ARENA.width * 0.68, -1, ARENA.groundY),
    ],
    projectiles: [], particles: [], floaters: [],
    round: 1, roundTimer: ARENA.roundTimeSeconds,
    phase: 'intro', phaseT: 0, roundWinner: null, matchWinner: null,
    kayon: { timer: ARENA.kayonEverySeconds, phase: 'idle', phaseT: 0, x: 0, dir: 1, hit: new Set() },
    shake: 0, flash: 0, banner: null,
  };
  return world;
}

export function resetRound(world) {
  const [a, b] = world.fighters;
  const keepA = a.wins;
  const keepB = b.wins;
  world.fighters[0] = makeFighter(a.def, ARENA.width * 0.32, 1, ARENA.groundY);
  world.fighters[1] = makeFighter(b.def, ARENA.width * 0.68, -1, ARENA.groundY);
  world.fighters[0].wins = keepA;
  world.fighters[1].wins = keepB;
  world.projectiles = [];
  world.floaters = [];
  world.roundTimer = ARENA.roundTimeSeconds;
  world.phase = 'intro';
  world.phaseT = 0;
  world.roundWinner = null;
  world.banner = { text: `RONDE ${world.round}`, sub: '', t: 0, duration: 1.4 };
  world.kayon = { timer: ARENA.kayonEverySeconds, phase: 'idle', phaseT: 0, x: 0, dir: 1, hit: new Set() };
  if (world.audio) world.audio.gong();
}

export function resetMatch(world) {
  world.round = 1;
  world.fighters[0].wins = 0;
  world.fighters[1].wins = 0;
  world.matchWinner = null;
  resetRound(world);
}

function addParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, size: 2 + Math.random() * 3.5,
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function hurtDefender(world, attacker, defender, move, damage) {
  const now = world.time;
  const isParry = defender.pose === 'block' && now - defender.blockSince <= PARRY_WINDOW;
  if (isParry) {
    attacker.stagger = 0.55;
    attacker.pose = 'hit';
    attacker.poseT = 0;
    defender.meter = Math.min(METER_MAX, defender.meter + 15);
    addFloater(world, defender.x, defender.y - 150, 'TANGKIS!', '#ffd94d');
    addParticles(world, defender.x + defender.facing * 40, defender.y - 80, '#ffd94d', 16, 260);
    world.flash = 0.18;
    if (world.audio) world.audio.parry();
    return;
  }
  const blocked = defender.pose === 'block';
  const taken = Math.round(damage * defender.def.damageTaken * (blocked ? BLOCK_REDUCTION : 1));
  defender.hp = Math.max(0, defender.hp - taken);
  defender.meter = Math.min(METER_MAX, defender.meter + (blocked ? 3 : 6));
  attacker.meter = Math.min(METER_MAX, attacker.meter + move.meter);
  const hx = defender.x - defender.facing * 30;
  const hy = defender.y - 90;
  addFloater(world, hx, hy, `-${taken}`, blocked ? '#9fb7c9' : '#ffd94d');
  addParticles(world, hx, hy, blocked ? '#9fb7c9' : '#ffb347', blocked ? 6 : 12, blocked ? 140 : 260);
  if (blocked) {
    defender.vx = attacker.facing * 60;
    if (world.audio) world.audio.block();
  } else {
    defender.pose = 'hit';
    defender.poseT = 0;
    defender.vx = attacker.facing * move.knockback;
    defender.vy = -60;
    defender.onGround = false;
    world.shake = move.damage >= 10 ? 7 : 4;
    if (world.audio) (move.damage >= 10 ? world.audio.heavy() : world.audio.hit());
  }
  if (defender.hp <= 0) endRound(world, attacker, defender);
}

function startAttack(world, fighter, kind) {
  const move = fighter.def.moves[kind];
  if (kind === 'special') {
    if (fighter.meter < move.cost) return;
    fighter.meter -= move.cost;
  }
  fighter.pose = 'attack';
  fighter.poseT = 0;
  fighter.attackKind = kind;
  fighter.attackHitDone = false;
}

function fireSpecial(world, fighter) {
  const dir = fighter.facing;
  if (fighter.def.id === 'bima') {
    world.projectiles.push({
      kind: 'shockwave', owner: fighter, x: fighter.x + dir * 46, y: ARENA.groundY - 26,
      vx: dir * 430, vy: 0, damage: fighter.def.moves.special.damage, radius: 30, life: 2.2,
    });
    addParticles(world, fighter.x + dir * 50, ARENA.groundY - 30, '#c96a2e', 10, 200);
  } else {
    for (let i = -1; i <= 1; i += 1) {
      world.projectiles.push({
        kind: 'arrow', owner: fighter, x: fighter.x + dir * 40, y: fighter.y - 92 + i * 16,
        vx: dir * 640, vy: i * 55, damage: fighter.def.moves.special.damage, radius: 12, life: 1.6,
      });
    }
    if (world.audio) world.audio.hit();
  }
}

function tryHit(world, attacker, defender, move) {
  const reach = move.range + FIGHTER_HALF_WIDTH;
  const dx = (defender.x - attacker.x) * attacker.facing;
  const verticalGap = Math.abs(defender.y - attacker.y);
  if (dx > -10 && dx < reach && verticalGap < 120 && defender.invulnerable <= 0) {
    hurtDefender(world, attacker, defender, move, move.damage);
  }
}

/** Test hook: end the current round at once with `winnerIndex` the winner. */
export function forceRoundWin(world, winnerIndex) {
  const winner = world.fighters[winnerIndex];
  const loser = world.fighters[1 - winnerIndex];
  loser.hp = 0;
  endRound(world, winner, loser);
}

/** Test hook: make a fighter fire its special at once (meter is topped up). */
export function forceSpecial(world, index) {
  const fighter = world.fighters[index];
  fighter.meter = METER_MAX;
  startAttack(world, fighter, 'special');
}

function endRound(world, winner, loser) {
  if (world.phase !== 'fight') return;
  loser.pose = 'ko';
  loser.poseT = 0;
  loser.hp = 0;
  winner.wins += 1;
  if (winner.wins >= ARENA.roundsToWin) {
    world.matchWinner = winner;
    winner.pose = 'win';
    winner.poseT = 0;
  }
  world.roundWinner = winner;
  world.phase = 'roundEnd';
  world.phaseT = 0;
  world.timeScale = 0.3;
  world.banner = { text: 'K.O.', sub: `${winner.def.name} takes the round`, t: 0, duration: 2.0 };
  world.shake = 10;
  if (world.audio) world.audio.gong();
}

function endRoundByTime(world) {
  const [a, b] = world.fighters;
  if (a.hp === b.hp) {
    world.banner = { text: 'SERI', sub: 'No one takes this round', t: 0, duration: 2.0 };
    world.phase = 'roundEnd';
    world.phaseT = 0;
    world.roundWinner = null;
    return;
  }
  const winner = a.hp > b.hp ? a : b;
  const loser = winner === a ? b : a;
  loser.pose = 'ko';
  loser.poseT = 0;
  winner.wins += 1;
  if (winner.wins >= ARENA.roundsToWin) {
    world.matchWinner = winner;
    winner.pose = 'win';
    winner.poseT = 0;
  }
  world.roundWinner = winner;
  world.phase = 'roundEnd';
  world.phaseT = 0;
  world.banner = { text: 'WAKTU HABIS', sub: `${winner.def.name} takes the round`, t: 0, duration: 2.0 };
  if (world.audio) world.audio.gong();
}

function updateFighter(world, fighter, foe, input, dt) {
  fighter.poseT += dt;
  fighter.dashCooldown = Math.max(0, fighter.dashCooldown - dt);
  fighter.invulnerable = Math.max(0, fighter.invulnerable - dt);
  if (fighter.stagger > 0) {
    fighter.stagger -= dt;
    fighter.pose = 'hit';
  }
  const busy = fighter.pose === 'attack' || fighter.pose === 'hit' || fighter.stagger > 0;
  const blocking = !busy && input.block && fighter.onGround;
  if (blocking && fighter.pose !== 'block') {
    fighter.pose = 'block';
    fighter.poseT = 0;
    fighter.blockSince = world.time;
  }
  if (!blocking && fighter.pose === 'block') {
    fighter.pose = 'idle';
    fighter.poseT = 0;
  }

  if (!busy && !blocking) {
    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    fighter.vx = move * fighter.def.speed;
    fighter.pose = move !== 0 ? 'walk' : 'idle';
    if (move !== 0) {
      fighter.facing = move;
      fighter.walkPhase += dt * 11;
    }
    if (input.jump && fighter.onGround) {
      fighter.vy = fighter.def.jumpVelocity;
      fighter.onGround = false;
      fighter.jumpsUsed = 1;
      fighter.pose = 'jump';
      if (world.audio) world.audio.jump();
    } else if (input.jump && fighter.def.doubleJump && fighter.jumpsUsed === 1 && fighter.vy > -100) {
      fighter.vy = fighter.def.jumpVelocity * 0.92;
      fighter.jumpsUsed = 2;
      fighter.pose = 'jump';
      if (world.audio) world.audio.jump();
    }
    if (input.dash && fighter.dashCooldown <= 0 && fighter.dashTime <= 0) {
      fighter.dashTime = 0.14;
      fighter.dashCooldown = 0.8;
      fighter.dashDir = input.left ? -1 : input.right ? 1 : fighter.facing;
      fighter.invulnerable = Math.max(fighter.invulnerable, 0.12);
    }
    if (input.jab) startAttack(world, fighter, 'jab');
    else if (input.heavy) startAttack(world, fighter, 'heavy');
    else if (input.special) startAttack(world, fighter, 'special');
  }

  if (fighter.dashTime > 0) {
    fighter.dashTime -= dt;
    fighter.x += fighter.dashDir * fighter.def.dashDistance * (dt / 0.14);
  } else {
    fighter.x += fighter.vx * dt;
  }

  if (fighter.pose === 'attack') {
    const move = fighter.def.moves[fighter.attackKind];
    const total = move.startup + move.active + move.recover;
    if (!fighter.attackHitDone && fighter.poseT >= move.startup) {
      fighter.attackHitDone = true;
      if (fighter.attackKind === 'special') fireSpecial(world, fighter);
      else tryHit(world, fighter, foe, move);
    }
    if (fighter.poseT >= total) {
      fighter.pose = 'idle';
      fighter.poseT = 0;
      fighter.attackKind = null;
    }
  }
  if (fighter.pose === 'hit' && fighter.poseT > 0.28 && fighter.stagger <= 0) {
    fighter.pose = 'idle';
    fighter.poseT = 0;
  }

  if (!fighter.onGround || fighter.vy !== 0) {
    fighter.vy += GRAVITY * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= ARENA.groundY) {
      fighter.y = ARENA.groundY;
      fighter.vy = 0;
      fighter.onGround = true;
      fighter.jumpsUsed = 0;
      if (fighter.pose === 'jump') { fighter.pose = 'idle'; fighter.poseT = 0; }
    }
  }

  fighter.x = Math.max(ARENA.leftBound, Math.min(ARENA.rightBound, fighter.x));
  const foeGap = 56;
  if (Math.abs(fighter.x - foe.x) < foeGap && Math.abs(fighter.y - foe.y) < 100) {
    fighter.x = foe.x + (fighter.x < foe.x ? -foeGap : foeGap);
    fighter.x = Math.max(ARENA.leftBound, Math.min(ARENA.rightBound, fighter.x));
  }
  fighter.facing = foe.x >= fighter.x ? 1 : -1;
  if (fighter.vx !== 0 && fighter.pose !== 'attack' && fighter.pose !== 'hit') fighter.vx = 0;
}

function updateProjectiles(world, dt) {
  for (const p of world.projectiles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'arrow') p.vy += 260 * dt;
    p.life -= dt;
    const foe = world.fighters.find((f) => f !== p.owner);
    if (foe && foe.pose !== 'ko' && foe.invulnerable <= 0) {
      const dx = Math.abs(foe.x - p.x);
      const dy = Math.abs((foe.y - 80) - p.y);
      if (dx < 44 && dy < 90) {
        const move = p.owner.def.moves.special;
        hurtDefender(world, p.owner, foe, move, p.damage);
        p.life = 0;
      }
    }
    if (p.kind === 'shockwave' && Math.random() < 0.6) {
      world.particles.push({ x: p.x, y: p.y - 10, vx: -p.vx * 0.1, vy: -40, life: 0.4, maxLife: 0.4, color: '#c96a2e', size: 3 });
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > 20 && p.x < ARENA.width - 20 && p.y < ARENA.height);
}

function updateKayon(world, dt) {
  const k = world.kayon;
  if (k.phase === 'idle') {
    k.timer -= dt;
    if (k.timer <= 0) {
      k.phase = 'warn';
      k.phaseT = 0;
      k.dir = Math.random() < 0.5 ? 1 : -1;
      k.x = k.dir === 1 ? -80 : ARENA.width + 80;
      world.banner = { text: 'KAYON!', sub: 'The mountain sweeps the stage — jump!', t: 0, duration: 1.2 };
      if (world.audio) world.audio.drumRoll();
    }
  } else if (k.phase === 'warn') {
    k.phaseT += dt;
    if (k.phaseT >= ARENA.kayonWarnSeconds) {
      k.phase = 'sweep';
      k.phaseT = 0;
      k.hit = new Set();
    }
  } else if (k.phase === 'sweep') {
    k.x += k.dir * KAYON.sweepSpeed * dt;
    for (const f of world.fighters) {
      if (f.pose === 'ko' || k.hit.has(f) || f.invulnerable > 0) continue;
      if (Math.abs(f.x - k.x) < 58 && f.y > ARENA.groundY - 40) {
        k.hit.add(f);
        f.hp = Math.max(0, f.hp - KAYON.damage);
        f.vx = k.dir * 300;
        f.vy = -260;
        f.onGround = false;
        f.pose = 'hit';
        f.poseT = 0;
        addFloater(world, f.x, f.y - 150, `-${KAYON.damage}`, '#e8b4ff');
        world.shake = 6;
        if (world.audio) world.audio.heavy();
        if (f.hp <= 0) {
          const winner = world.fighters.find((o) => o !== f);
          endRound(world, winner, f);
        }
      }
    }
    if ((k.dir === 1 && k.x > ARENA.width + 120) || (k.dir === -1 && k.x < -120)) {
      k.phase = 'idle';
      k.timer = ARENA.kayonEverySeconds;
    }
  }
}

/** Advance the fight by `dt` seconds of game time. */
export function stepWorld(world, input1, input2, rawDt) {
  const dt = rawDt * world.timeScale;
  world.time += dt;
  world.shake = Math.max(0, world.shake - rawDt * 26);
  world.flash = Math.max(0, world.flash - rawDt * 0.8);
  if (world.banner) {
    world.banner.t += rawDt;
    if (world.banner.t >= world.banner.duration) world.banner = null;
  }
  world.phaseT += rawDt;

  if (world.phase === 'intro') {
    if (world.phaseT >= 1.4) {
      world.phase = 'fight';
      world.phaseT = 0;
      world.banner = { text: 'FIGHT!', sub: '', t: 0, duration: 0.7 };
      if (world.audio) world.audio.gong();
    }
    updateParticles(world, rawDt);
    return;
  }
  if (world.phase === 'roundEnd') {
    updateParticles(world, rawDt);
    if (world.timeScale < 1) {
      world.timeScale = Math.min(1, world.timeScale + rawDt * 0.9);
    }
    if (world.phaseT >= 2.4) {
      if (world.matchWinner) {
        world.phase = 'matchEnd';
        world.phaseT = 0;
      } else if (world.roundWinner) {
        world.round += 1;
        resetRound(world);
      } else {
        resetRound(world);
      }
    }
    return;
  }
  if (world.phase === 'matchEnd') {
    updateParticles(world, rawDt);
    return;
  }

  world.roundTimer -= dt;
  if (world.roundTimer <= 0) {
    world.roundTimer = 0;
    endRoundByTime(world);
    updateParticles(world, rawDt);
    return;
  }

  updateFighter(world, world.fighters[0], world.fighters[1], input1, dt);
  updateFighter(world, world.fighters[1], world.fighters[0], input2, dt);
  updateProjectiles(world, dt);
  updateKayon(world, dt);
  updateParticles(world, dt);
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= 44 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

/**
 * A simple autopilot for screenshot staging and tests: walk toward the foe,
 * strike in range, block sometimes, jump sometimes, spend meter on specials.
 */
export function autopilot(world, index, random) {
  const me = world.fighters[index];
  const foe = world.fighters[1 - index];
  const distance = Math.abs(foe.x - me.x);
  const input = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  if (me.pose === 'attack' || me.pose === 'hit' || me.stagger > 0) return input;
  const toward = foe.x > me.x ? 'right' : 'left';
  if (distance > 150) {
    input[toward] = true;
    if (random() < 0.02) input.jump = true;
    if (random() < 0.01) input.dash = true;
  } else if (distance > 100) {
    input[toward] = true;
    if (random() < 0.05) input.heavy = true;
  } else {
    const roll = random();
    if (roll < 0.45) input.jab = true;
    else if (roll < 0.6) input.heavy = true;
    else if (roll < 0.68) input.block = true;
    else if (roll < 0.72) input.jump = true;
  }
  if (foe.pose === 'attack' && random() < 0.4) input.block = true;
  if (me.meter >= 50 && distance < 420 && random() < 0.3) input.special = true;
  return input;
}
