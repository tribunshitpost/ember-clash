// WAYANG DUEL — configuration: fighters, moves, arena and rules.
// Every number the combat, the renderer and the screenshot autopilot share lives here,
// so a balance change is one edit in one place.

export const ARENA = {
  width: 960,
  height: 540,
  groundY: 452,
  leftBound: 70,
  rightBound: 890,
  roundTimeSeconds: 60,
  roundsToWin: 2,
  kayonEverySeconds: 14,
  kayonWarnSeconds: 1.2,
};

export const FIGHTERS = {
  bima: {
    id: 'bima',
    name: 'BIMA',
    title: 'Warrior of the Gada',
    epithet: 'Heavy gada, iron guard, slow feet.',
    color: '#8e2f23',
    trim: '#d4a017',
    cloth: '#5c1a12',
    speed: 165,
    jumpVelocity: -640,
    dashDistance: 150,
    damageTaken: 0.9,
    specialName: 'GADA BUMI',
    specialLine: 'The earth answers the gada.',
    moves: {
      jab: { range: 74, damage: 5, startup: 0.08, active: 0.08, recover: 0.2, knockback: 90, meter: 7 },
      heavy: { range: 100, damage: 11, startup: 0.2, active: 0.1, recover: 0.36, knockback: 260, meter: 12 },
      special: { cost: 50, damage: 14, startup: 0.24, active: 0.12, recover: 0.4, knockback: 320, meter: 0 },
    },
  },
  arjuna: {
    id: 'arjuna',
    name: 'ARJUNA',
    title: 'Archer of the Lightning Bow',
    epithet: 'Swift feet, sharp arrows, light guard.',
    color: '#1f5f6e',
    trim: '#d4a017',
    cloth: '#0f3a46',
    speed: 235,
    jumpVelocity: -700,
    dashDistance: 215,
    damageTaken: 1.0,
    doubleJump: true,
    specialName: 'PANAH KILAT',
    specialLine: 'Three arrows, one lightning.',
    moves: {
      jab: { range: 66, damage: 4, startup: 0.06, active: 0.07, recover: 0.16, knockback: 70, meter: 7 },
      heavy: { range: 92, damage: 9, startup: 0.16, active: 0.09, recover: 0.3, knockback: 220, meter: 12 },
      special: { cost: 50, damage: 5, startup: 0.18, active: 0.1, recover: 0.34, knockback: 120, meter: 0 },
    },
  },
};

export const CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', heavy: 'KeyG', special: 'KeyH', dash: 'ShiftLeft',
    label: 'P1 — A/D move · W jump · S block · F jab · G heavy · H special · Shift dash',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'KeyK', heavy: 'KeyL', special: 'Semicolon', dash: 'ShiftRight',
    label: 'P2 — ←/→ move · ↑ jump · ↓ block · K jab · L heavy · ; special · Shift dash',
  },
};

export const KAYON = { damage: 8, sweepSpeed: 620, height: 92 };
export const PARRY_WINDOW = 0.12;
export const BLOCK_REDUCTION = 0.3;
export const METER_MAX = 100;
