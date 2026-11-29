# WAYANG DUEL — Dossier

A two-player fighting game played as Indonesian wayang kulit shadow puppets
on a backlit screen, beneath a blencong lamp, to synthesized gamelan sound.
Two dalang, two puppets, one screen.

## What it is

- **BIMA** — warrior of the gada: slow, heavy, armoured (takes 10% less
  damage). Special: **GADA BUMI**, a ground shockwave that travels the whole
  stage and must be jumped.
- **ARJUNA** — archer of the lightning bow: fast, double-jump, light guard.
  Special: **PANAH KILAT**, a volley of three arrows.
- Best of 3 rounds, 60 seconds a round. First to 2 round wins takes the match.
- **TANGKIS! (parry)** — block at the exact instant a strike lands and the
  attacker staggers, you gain meter, and the counter is yours.
- **Dash** — a quick step with brief invulnerability frames.
- **KAYON hazard** — every 14 seconds the gunungan mountain puppet sweeps the
  stage with a drum warning; jump it or take 8 damage.
- Meter builds when you deal and take damage; a special costs 50 meter.
- KO triggers slow motion, a K.O. banner and a gong. The winner's screen
  offers REMATCH and MENU.

## How to run

Open `game/index.html` in a desktop browser (Chrome recommended). No server,
no build step, no network request: every file the game loads lives under
`game/`, and the sound is synthesized with WebAudio.

```sh
# or serve it the same way:
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

## Controls

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab | F | K |
| Heavy | G | L |
| Special (50 meter) | H | ; |
| Dash | Left Shift | Right Shift |
| Pause | P or Esc | P or Esc |

On-screen buttons under the stage do the same as the keys. Enter starts,
R rematches, M returns to the menu. Click the fighter cards (or A/D and
←/→) on the select screen.

## Moves

| Fighter | Move | Range | Damage | Notes |
| --- | --- | --- | --- | --- |
| BIMA | Jab | 74 | 5 | Fast, short |
| BIMA | Heavy slash | 100 | 11 | Big knockback |
| BIMA | GADA BUMI | full stage | 14 | Ground shockwave, jump it |
| ARJUNA | Jab | 66 | 4 | Fastest strike |
| ARJUNA | Heavy kick | 92 | 9 | Big knockback |
| ARJUNA | PANAH KILAT | full stage | 5 × 3 | Three-arrow volley |
| Both | Block | — | −70% | Chip damage only |
| Both | Parry | — | 0 | Block within 0.12 s of impact; attacker staggers 0.55 s |
| Both | Dash | 150–215 | — | 0.12 s of invulnerability |

## Screenshots (screenshots/, first by name is the cover)

1. `1-fight.jpg` — mid-fight: both puppets, health bars, a special in flight.
2. `2-menu.jpg` — the title screen under the lamp.
3. `3-ko.jpg` — the K.O. moment, loser down, banner up.
4. `4-victory.jpg` — the winner's screen with REMATCH.

Each shot is a real render of this game's own code, staged with
`?shot=<name>&seed=1` (see `shots.json`): the scene plays the real rules
forward with an autopilot, so the frame is what a short game really looks
like, and the same seed always gives the same frame.

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `game/index.html` — the page; `game/style.css` — the page chrome.
- `game/src/config.js` — fighters, moves, arena, rules (one place for balance).
- `game/src/random.js` — seeded random numbers for deterministic staging.
- `game/src/audio.js` — synthesized gamelan (gong, kenong, kendang, ticks).
- `game/src/input.js` — keyboard plus on-screen buttons, one input model.
- `game/src/fighters.js` — the wayang puppets, drawn as vector shadow art.
- `game/src/world.js` — the fight: physics, strikes, parries, Kayon, rounds.
- `game/src/render.js` — the stage, the HUD, the banners, the screens.
- `game/src/shots.js` — the screenshot scenes behind `?shot=`.
- `game/src/main.js` — boot, the state machine, the loop, the test hooks.
