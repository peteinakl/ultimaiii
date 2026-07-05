# EXODUS — an Ultima III tribute

A from-scratch, browser-playable tribute to **Ultima III: Exodus** (Origin Systems, 1983).
Vanilla JavaScript + Canvas, zero dependencies, no build step. All code, pixel art, maps
and text were created new for this project, reconstructed from fan documentation — no
original game assets or data files are used.

## Play

```sh
python3 tools/devserver.py 8471     # or: python3 -m http.server 8471
open http://localhost:8471/
```

## How to win (spoilers, obviously)

1. **Organize a party** of four (O on the title screen), then Journey onward.
2. Fight monsters for gold and XP; **Lord British** (castle, center-east) raises
   your levels — but past level 5 only with the **Mark of Kings**.
3. Buy gear in towns; the magic arms of **Dawn** appear in the great southern
   forest only when both moons are new (0,0).
4. Brave the **dungeons** and touch the glowing rods to earn the four Marks:
   Kings, Fire, Force and Snake (bring torches).
5. Defeat pirates at sea to win a **frigate**; sail into the **whirlpool** to
   reach Ambrosia. OFFER gold at the four shrines to grow strong; SEARCH them
   for the four **Cards**: Love, Sol, Moons, Death.
6. PRAY at the **Circle of Light in Yew** to learn the word EVOCARE.
7. DIG up the **exotic weapons** (isle near Fawn) and **exotic armour**
   (isle east of Grey). Only exotics bite in the final halls.
8. Sail to the **Isle of Fire** (southwest), YELL the word at the Great Earth
   Serpent, cross the lava with the Mark of Fire, brave the fields with the
   Mark of Force, and reach the machine at the heart of **Castle Exodus**.
9. INSERT the cards in the right order. The Time Lord (bottom of the Dungeon
   of Time, reachable only by moongate) knows it. So does history.

## Keys

Classic single-keystroke commands:

| | | | |
|---|---|---|---|
| Arrows: move/turn | SPACE: pass | A: attack | B: (board by walking on) |
| C: cast | D: descend | E: enter | F: fire cannons |
| G: get chest | I: ignite torch | J: join gold | K: klimb |
| M: modify order | N: negate time | O: other (PRAY/BRIBE/DIG/SEARCH/OFFER/INSERT) | P: peer at gem |
| Q: quit & save | R: ready weapon | S: steal | T: transact (talk/shop) |
| U: unlock | V: volume | W: wear armor | X: exit ship/horse |
| Y: yell | Z: ztats | ?: help (keys & counsel) | |

Saving: Q on the overworld. The character register (roster) persists separately,
like the original's disk of player characters.

## Project notes

- `src/engine/` — canvas screen, hand-drawn 8×8 font, 16×16 tile art engine, input, saves.
- `src/data/` — the 64×64 Sosaria map (transcribed from the original geography),
  tiles, towns, dungeons, monsters, spells, items.
- `src/game/` — the mode stack: title, party organizer, overworld, towns, shops,
  tactical combat, first-person dungeons, magic, endgame.
- `docs/REFERENCE.md` — the research bible of original-game facts this clone follows.
- `reference/` — fan-documentation research materials (not shipped/needed to play).

Fidelity: geography, quest structure, spells, items, races/classes and the
moongate system follow the 1983 original closely; town and dungeon interiors
are compact structurally-faithful recreations rather than tile-perfect copies.
