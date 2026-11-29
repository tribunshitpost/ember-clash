// EMBER CLASH — shots.js
// One clear job: deterministic screenshot states. `?shot=<mode>` puts the game
// into one exact, frozen pose so a screenshot is a real render of the game's own
// code — never edited, composited or borrowed. Modes: menu, select, fight,
// special, ko, victory.

import { Projectile } from './combat.js';

// Every shot renders at this frame so the embers and bobbing are identical
// every time the page loads with the same mode.
export const SHOT_FRAME = 600;

export function setupShot(game, mode) {
  const { p1, p2, fx } = game;
  game.shotMode = mode;
  game.frozen = true;
  game.frame = SHOT_FRAME;

  if (mode === 'menu') {
    game.screen = 'menu';
    return;
  }
  if (mode === 'select') {
    game.screen = 'select';
    game.select = { p1: 'kara', p2: 'volt', p1Ready: true, p2Ready: true };
    return;
  }

  // All fight shots share the same base: round 1, mid-arena, both standing.
  game.screen = 'fight';
  game.phase = 'fight';
  game.phaseFrame = 200;
  game.round = 1;
  p1.reset(520, 1);
  p2.reset(760, -1);

  if (mode === 'fight') {
    game.timeLeft = 42;
    p1.hp = 68;
    p2.hp = 81;
    game.displayedHp = { p1: 68, p2: 81 };
    p1.meter = 62;
    p2.meter = 35;
    // KARA mid-slash, VOLT blocking: the attack box is live, the guard is up.
    p1.startAttack('heavy');
    p1.stateFrame = 10;
    p2.state = 'block';
    p2.blocking = true;
    fx.sparks(700, 470, '#ffb347', 8);
    return;
  }

  if (mode === 'special') {
    game.timeLeft = 35;
    p1.hp = 74;
    p2.hp = 66;
    game.displayedHp = { p1: 74, p2: 66 };
    p1.meter = 20;
    p2.meter = 15;
    p1.startAttack('special');
    p1.stateFrame = 13;
    p2.startAttack('special');
    p2.stateFrame = 13;
    game.projectiles.push(new Projectile(640, 470, 1, p1, p1.def));
    game.projectiles.push(new Projectile(700, 450, -1, p2, p2.def));
    fx.sparks(640, 470, '#ff7a1a', 10);
    fx.sparks(700, 450, '#b78cff', 10);
    return;
  }

  if (mode === 'ko') {
    game.timeLeft = 12;
    game.phase = 'roundEnd';
    game.phaseFrame = 40;
    p1.hp = 57;
    p2.hp = 0;
    game.displayedHp = { p1: 57, p2: 0 };
    p2.state = 'ko';
    p2.stateFrame = 40;
    p1.state = 'win';
    p1.wins = 1;
    game.wins.p1 = 1;
    game.banner = { text: 'K.O.', sub: 'KARA TAKES ROUND 1', frames: 120 };
    fx.burst(760, 480, '#ff5a2a', 18);
    fx.float(760, 420, '-10', '#ffd166');
    return;
  }

  if (mode === 'victory') {
    game.screen = 'over';
    game.winner = 'kara';
    game.wins = { p1: 2, p2: 0 };
    p1.wins = 2;
    p1.state = 'win';
    p2.state = 'ko';
    p2.hp = 0;
    return;
  }

  // Unknown mode: fall back to the menu.
  game.screen = 'menu';
}

export function shotList() {
  return ['menu', 'select', 'fight', 'special', 'ko', 'victory'];
}
