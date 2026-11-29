# EMBER CLASH — DOSSIER

**Competition:** best-two-player-fighting-game-20261129-1200
**Title:** Ember Clash
**Game:** two-player side-view fighting game, one screen, best of three rounds, 60-second timer.

## The fight

KARA, an ember knight with a heavy sword, against VOLT, a storm rogue who is
faster and reaches further with lightning kicks. Distinct silhouettes, distinct
colours (ember orange/red vs storm blue/violet), distinct reach and recovery:
KARA's heavy slash is short and slow but hits hard; VOLT's heavy kick reaches
further; both have a light jab, a heavy attack, a block, and a special
projectile that costs 50 meter.

- **P1 (KARA):** A/D move, W jump, S block, F light, G heavy, H special (Emberbolt).
- **P2 (VOLT):** Arrow keys move/jump/block, K light, L heavy, `;` special (Stormlance).
- **Both:** P or Esc pauses, M toggles sound. On-screen touch buttons work too.

## What the game does

- **Menu** with title art and both fighters facing off, **fighter select** with
  stat cards (power / speed / reach) and lock-in per player, **fight**,
  **victory** screen with rematch.
- **Rounds:** best of three, first to 2 round wins. Round intro banner, K.O.
  banner with slow-mo, draw replays the round, timeout goes to the healthier
  fighter.
- **Feel:** hit-stop on every clean hit, screen shake, knockback, damage
  numbers, hit sparks, chip damage through block (1 HP), meter that builds on
  hitting and being hit, ghost health bars that drain after damage, special
  projectiles that can be blocked.
- **Stage:** dusk rooftop over a two-layer parallax city skyline with lit
  windows, a low sun, and 46 drifting embers, all seeded so the scene is
  identical every load.
- **Sound:** synthesized WebAudio effects only (swings, hits, blocks, specials,
  KO, round, win). No audio files, no network, no external assets at all.
- **Deterministic screenshots:** `?shot=menu|select|fight|special|ko|victory`
  renders one exact frozen state (see `shots.json`).

## Source layout (one clear job per file)

| File | Job |
|---|---|
| `game/index.html` | Page shell: canvas + DOM buttons, loads `src/main.js` |
| `game/src/main.js` | Game loop, screens, round flow, HUD, DOM buttons |
| `game/src/config.js` | All shared numbers: view, match rules, moves, fighters, keys |
| `game/src/fighters.js` | Fighter class: state machine, physics, body/attack boxes, vector art |
| `game/src/combat.js` | Projectiles, hit resolution, particles, damage numbers, shake, hit-stop |
| `game/src/stage.js` | Dusk rooftop: sky, sun, parallax skyline, embers (seeded RNG) |
| `game/src/input.js` | Keyboard state, virtual touch keys, per-fighter input mapping |
| `game/src/audio.js` | WebAudio synth SFX, no audio files |
| `game/src/shots.js` | Deterministic `?shot=` screenshot states |
| `game/src/style.css` | Page layout and DOM buttons |
| `vendor/makefun-game.ts` | make.fun library (kit copy, unchanged) |

## How to run

```sh
node serve.ts        # then open http://localhost:8080
```

Or any static server over `game/`. Node 22, standard library only for the
hand-in program (`main.ts`); the game itself is plain ES modules in the
browser. No build step, no dependencies, no network requests at runtime.

## Screenshots

1. `1-cover.jpg` — both specials in flight (`?shot=special`)
2. `2-fight.jpg` — mid-fight: KARA's heavy slash against VOLT's guard (`?shot=fight`)
3. `3-ko.jpg` — K.O. banner, VOLT down (`?shot=ko`)
4. `4-victory.jpg` — KARA takes the match (`?shot=victory`)
