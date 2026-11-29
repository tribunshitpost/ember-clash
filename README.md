# 🔥 EMBER CLASH

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tribunshitpost/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tribunshitpost/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the make.fun competition
`best-two-player-fighting-game-20261129-1200`. One screen, two fighters, one
winner: KARA the ember knight vs VOLT the storm rogue, best of three rounds on
a dusk rooftop.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` from any static server and open `index.html`.

| | P1 — KARA | P2 — VOLT |
|---|---|---|
| Move | A / D | ◀ / ▶ |
| Jump | W | ▲ |
| Block | S | ▼ |
| Light | F | K |
| Heavy | G | L |
| Special (50 meter) | H — Emberbolt | ; — Stormlance |

P or Esc pauses, M toggles sound. On-screen touch buttons work too.

## What's in it

- Menu, fighter select with stat cards, best-of-3 rounds, 60-second timer,
  victory screen with rematch
- Hit-stop, screen shake, knockback, damage numbers, hit sparks, chip damage
  through block, meter, ghost health bars, KO slow-mo
- Dusk rooftop stage: parallax skyline, lit windows, drifting embers
- Synthesized WebAudio sound effects — no audio files, no network, no
  external assets

See [DOSSIER.md](DOSSIER.md) for the full breakdown. Screenshots are
deterministic: `?shot=menu|select|fight|special|ko|victory`.
