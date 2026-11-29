// WAYANG DUEL — input: keyboard for both players plus on-screen touch buttons.
// Every button on the page writes into the same held/pressed sets the fight reads,
// so keyboard and mouse drive one game.

import { CONTROLS } from './config.js';

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onPause = null;
    this.onAnyKey = null;
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
      this.held.add(event.code);
      this.pressed.add(event.code);
      if (this.onAnyKey) this.onAnyKey(event.code);
      if ((event.code === 'KeyP' || event.code === 'Escape') && this.onPause) this.onPause();
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
  }

  /** Bind an on-screen button (by element id) to a key code. */
  bindButton(elementId, code) {
    const element = document.getElementById(elementId);
    if (!element) return;
    const down = (event) => {
      event.preventDefault();
      this.held.add(code);
      this.pressed.add(code);
      if (this.onAnyKey) this.onAnyKey(code);
    };
    const up = (event) => {
      event.preventDefault();
      this.held.delete(code);
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointerleave', up);
    element.addEventListener('pointercancel', up);
  }

  bindPlayerButtons(prefix, scheme) {
    this.bindButton(`${prefix}-left`, scheme.left);
    this.bindButton(`${prefix}-right`, scheme.right);
    this.bindButton(`${prefix}-jump`, scheme.jump);
    this.bindButton(`${prefix}-block`, scheme.block);
    this.bindButton(`${prefix}-jab`, scheme.jab);
    this.bindButton(`${prefix}-heavy`, scheme.heavy);
    this.bindButton(`${prefix}-special`, scheme.special);
    this.bindButton(`${prefix}-dash`, scheme.dash);
  }

  /** The held state of one player's scheme this frame. */
  playerState(scheme) {
    return {
      left: this.held.has(scheme.left),
      right: this.held.has(scheme.right),
      jump: this.held.has(scheme.jump),
      block: this.held.has(scheme.block),
      jab: this.pressed.has(scheme.jab),
      heavy: this.pressed.has(scheme.heavy),
      special: this.pressed.has(scheme.special),
      dash: this.pressed.has(scheme.dash),
    };
  }

  endFrame() {
    this.pressed.clear();
  }
}

export { CONTROLS };
