# TIDECRAFT: Sails of the Salt Archipelago

[![make.fun · best-roguelike-deckbuilder-game-20261211-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/fariddesu/makefun-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/fariddesu/makefun-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)

**TIDECRAFT: Sails of the Salt Archipelago** is an original nautical roguelike deckbuilder built for [make.fun's Make the best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600).

Command your brass-trimmed brigantine across a branching sea chart of reefs, corsair blockades, harbor markets, driftwood coves, and misty atolls—shifting the living **Tide Gauge** between **Ebb**, **Slack**, and **Surge** to chain cannon broadsides, reef shields, brine hexes, and gale draws against the **Salt Sovereign**.

## Play Locally

Runs completely offline from static files under `game/` with zero network requests and zero build step:

```bash
node serve.ts
```

Then open `http://localhost:8080` in desktop Chrome.

## Controls

- **Click / Drag Card** or **1–9** — Select and play a card onto your ship or a targeted enemy
- **Tab** — Cycle enemy target
- **E / Space** — End turn and resolve enemy intents
- **D** — Inspect full deck / draw / discard piles
- **M** — Toggle procedural Web Audio soundscape
- **H** — Open tactical reference & Tide guide

## Hand-In Build

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
