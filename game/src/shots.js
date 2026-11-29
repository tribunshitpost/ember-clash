// WAYANG DUEL — screenshot scenes behind ?shot=menu|select|fight|ko|victory.
// Each scene plays the real rules forward from a fresh match for a fixed
// number of steps, steered by the autopilot, so the frame is what a real game
// looks like and the same seed always gives the same frame.

import { SCREEN } from './render.js';
import { autopilot, createWorld, resetMatch, stepWorld } from './world.js';
import { mulberry32 } from './random.js';

const STEP = 1 / 60;

/** Run `seconds` of fight with both fighters on autopilot. */
function spar(world, seconds, random) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.phase === 'matchEnd') break;
    stepWorld(world, autopilot(world, 0, random), autopilot(world, 1, random), STEP);
  }
}

/**
 * Stage `name` on a fresh world and return the screen to draw.
 * `seed` makes the staging deterministic.
 */
export function stageShot(name, audio, seed = 1) {
  const random = mulberry32(seed);
  const world = createWorld(seed, 'bima', 'arjuna', audio);
  if (name === 'select') return { world, screen: SCREEN.SELECT };
  if (name === 'menu') return { world, screen: SCREEN.MENU };
  if (name === 'fight') {
    spar(world, 6.5, random);
    if (world.phase === 'fight' && world.projectiles.length === 0) {
      // Separate the fighters first, so the special is caught mid-flight
      // instead of landing point-blank before the frame is taken.
      world.fighters[0].x = 300;
      world.fighters[1].x = 660;
      world.fighters[0].meter = 100;
      stepWorld(world, { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: true, dash: false }, autopilot(world, 1, random), STEP);
      spar(world, 0.55, random);
    }
    return { world, screen: SCREEN.FIGHT };
  }
  if (name === 'ko') {
    for (let i = 0; i < 90 / STEP; i += 1) {
      if (world.phase === 'roundEnd') break;
      stepWorld(world, autopilot(world, 0, random), autopilot(world, 1, random), STEP);
    }
    for (let i = 0; i < 0.5 / STEP; i += 1) stepWorld(world, { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false }, { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false }, STEP);
    return { world, screen: SCREEN.FIGHT };
  }
  if (name === 'victory') {
    for (let i = 0; i < 320 / STEP; i += 1) {
      if (world.phase === 'matchEnd') break;
      stepWorld(world, autopilot(world, 0, random), autopilot(world, 1, random), STEP);
    }
    return { world, screen: SCREEN.VICTORY };
  }
  return { world, screen: SCREEN.MENU };
}
