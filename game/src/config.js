// EMBER CLASH — config.js
// One clear job: every number that tunes the game lives here. The combat, art and
// screens read these tables; nothing else hard-codes a damage value or a range.

export const VIEW = { width: 1280, height: 720, ground: 600, leftWall: 60, rightWall: 1220 };

export const MATCH = {
  roundTime: 60, // seconds on the round clock
  roundsToWin: 2, // first to 2 round wins takes the match
  maxHealth: 100,
  maxMeter: 100,
  specialCost: 50,
  chipDamage: 1, // damage a blocked hit still deals
  gravity: 0.7,
};

// A move: how far it reaches, how hard it hits, and how long each phase lasts.
// Frames run at 60 per second. startup = wind-up before the hitbox is live,
// active = frames the hitbox can connect, recover = frames before the next action.
export const MOVES = {
  light: { kind: 'light', range: 78, damage: 4, startup: 4, active: 4, recover: 8, knock: 3, meter: 6, hitStop: 3 },
  heavy: { kind: 'heavy', range: 118, damage: 8, startup: 9, active: 5, recover: 16, knock: 7, meter: 10, hitStop: 5 },
  special: { kind: 'special', range: 0, damage: 10, startup: 12, active: 1, recover: 18, knock: 8, meter: 0, hitStop: 4 },
};

// VOLT's heavy kick reaches further than KARA's sword slash; the table above is the
// base, and each fighter overrides the reach of its heavy move below.
export const FIGHTERS = {
  kara: {
    id: 'kara',
    name: 'KARA',
    title: 'Ember Knight',
    tagline: 'Balanced steel, burning patience.',
    color: '#ff5a2a', // ember orange-red
    dark: '#a82c0c',
    accent: '#ffb347',
    cloth: '#7a1f0e',
    speed: 3.4,
    jumpV: -13.5,
    heavyRange: 118,
    heavyDamage: 8,
    specialName: 'Emberbolt',
    specialColor: '#ff7a1a',
    stats: { power: 4, speed: 3, reach: 3 },
  },
  volt: {
    id: 'volt',
    name: 'VOLT',
    title: 'Storm Rogue',
    tagline: 'Fast feet, faster lightning.',
    color: '#7a5cff', // storm violet-blue
    dark: '#3d22b8',
    accent: '#9fe8ff',
    cloth: '#241a5e',
    speed: 4.3,
    jumpV: -14.5,
    heavyRange: 138,
    heavyDamage: 7,
    specialName: 'Stormlance',
    specialColor: '#b78cff',
    stats: { power: 3, speed: 5, reach: 4 },
  },
};

// Keys: P1 on the left hand, P2 on the right hand. Also shown on the menu screen
// and in DOSSIER.md, so the three places always agree.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyK', heavy: 'KeyL', special: 'Semicolon' },
};

export const KEY_LABELS = {
  p1: { left: 'A', right: 'D', jump: 'W', block: 'S', light: 'F', heavy: 'G', special: 'H' },
  p2: { left: '◀', right: '▶', jump: '▲', block: '▼', light: 'K', heavy: 'L', special: ';' },
};
