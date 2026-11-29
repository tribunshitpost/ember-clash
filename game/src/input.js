// EMBER CLASH — input.js
// One clear job: turn keyboards and on-screen buttons into one clean question:
// "is this action held right now, and was it just pressed?" Both fighters read
// the same shape, so P1 (keys) and P2 (keys) and mouse buttons stay in sync.

const held = new Set();
const justPressed = new Set();
const virtual = new Set(); // keys held through on-screen buttons

// Keys the page must never scroll on: arrows and space.
const SWALLOW = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

export function initInput() {
  window.addEventListener('keydown', (e) => {
    if (SWALLOW.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      justPressed.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => {
    held.clear();
    virtual.clear();
  });
}

// On-screen buttons call these: press/release a virtual key.
export function virtualDown(code) {
  virtual.add(code);
  held.add(code);
  justPressed.add(code);
}

export function virtualUp(code) {
  virtual.delete(code);
  held.delete(code);
}

export function isDown(code) {
  return held.has(code);
}

export function wasPressed(code) {
  return justPressed.has(code);
}

// Call once per frame, after the game has read the inputs.
export function endFrame() {
  justPressed.clear();
}

// Read a fighter's key map into plain booleans the combat code can use.
export function readFighter(map, facing) {
  const toward = facing > 0 ? map.right : map.left;
  const away = facing > 0 ? map.left : map.right;
  return {
    toward: isDown(toward),
    away: isDown(away),
    jump: wasPressed(map.jump),
    block: isDown(map.block) || isDown(away),
    light: wasPressed(map.light),
    heavy: wasPressed(map.heavy),
    special: wasPressed(map.special),
  };
}
