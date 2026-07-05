# Exodus — an Ultima III tribute (browser clone, from scratch)

A faithful, winnable clone of Ultima III: Exodus (1983). Vanilla JS + Canvas,
ES modules, zero dependencies, no build step. All art/code/data original,
reconstructed from fan documentation (never from the game's data files).

## Run / verify

```
python3 tools/devserver.py 8471     # serves the repo + accepts canvas snapshots
open http://localhost:8471/
```

Verification loop used during development (Playwright or browser console):
- `window.game` is the live Game object; `game.onKey('X')` drives it entirely.
- POST `document.getElementById('screen').toDataURL('image/png')` to `/shot`
  → writes `tools/shot.png` (view that file to see the exact frame).
- localStorage keys: `ultima3clone.save.v1` (save game),
  `ultima3clone.register.v1` (character roster + formed party).

## Layout

- `docs/REFERENCE.md` — THE game-data bible (spells, races, classes, items,
  moongates, quest chain, locations with tile coords). Read it before adding
  content. Derived from `reference/wiki-text/` (StrategyWiki corpus) and
  `reference/maps/` (map images incl. all 7 dungeons × 8 floors, all towns).
- `src/engine/` — screen (368×240 virtual, 11×11 tile viewport), font (8×8
  hand-drawn), tiles (16×16 art from `src/data/tiles.def.js`), input, save, rng.
- `src/data/` — world map (64×64 ASCII, transcribed from the original
  geography), tiles.def.js (pixel art as strings), races/classes/items/
  monsters/battlefields.
- `src/game/modes/` — title, organize, create, ztats, overworld, combat.
  Modes are a stack on `Game` (`src/main.js`); each has enter/draw/onKey.
- `src/game/state.js` — the JSON-serializable game state; `roster.js` the
  out-of-save character register (like the original's disk register).

## Milestone status

ALL TEN MILESTONES DONE (2026-07-05). The game is complete and winnable
end-to-end: party creation → overworld → towns/shops/Lord British → tactical
combat → magic → ships/whirlpool/Ambrosia (cards+shrines) → first-person
dungeons (marks/Time Lord) → EVOCARE/serpent/exotics → Castle Exodus card
insertion (LOVE, SOL, MOONS, DEATH) → victory screen.

Known polish backlog: tile-perfect town/dungeon layout transcription from
`reference/maps/` (currently structurally-faithful), richer NPC dialogue,
2-frame animation for monster tiles, deeper balance tuning, touch controls.

## Conventions

- Terrain chars: `~ . , T ^ L` (water grass brush forest mountains lava).
- Tile art: 16 strings × 16 chars, hex digit = palette index, `.` = black.
  Palette = C64 (see `src/engine/palette.js`).
- Town maps (M5): author as ASCII grids like the world map; transcribe
  layouts from `reference/maps/Ultima_III_Town_*.png` (263×263 ≈ 64×64 tiles
  at ~4.1px — resample by color like tools used for the world map).
- Messages are UPPERCASE, terse, in the original's voice ("BLOCKED!").
- Per-character food/gold/marks/cards (authentic); tools (torch/key/gem/
  powder) are party-pooled in `state.party.tools`.
