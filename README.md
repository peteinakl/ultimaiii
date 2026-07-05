# ⚔️ EXODUS — an Ultima III tribute

**A complete, winnable, from-scratch recreation of the 1983 classic that invented the party-based RPG — running in your browser in ~7,000 lines of dependency-free vanilla JavaScript.**

No frameworks. No build step. No game engine. No original assets or data — every tile, glyph, map and line of code was made new for this project, reconstructed from period documentation. Form a party of four and go destroy a half-demon mainframe.

### ▶ [Play it now — ultimaiii.pages.dev](https://ultimaiii.pages.dev/)

*All you need is a keyboard. Press `?` in-game for help.*

| | |
|---|---|
| ![Sosaria overworld](docs/screenshots/sosaria.png) | ![Tactical combat](docs/screenshots/combat.png) |
| ![First-person dungeon](docs/screenshots/dungeon.png) | ![The town of Britain](docs/screenshots/britain.png) |

## Why Ultima III?

*Ultima III: Exodus* (Origin Systems, 1983) is one of the most influential
video games ever shipped. It was years ahead of its time, and its skeleton is
still visible inside almost every RPG made since:

- **The party.** Not one adventurer — four, each with their own race, class,
  stats, spellbook and inventory, marching as a band. The party-based RPG as
  we know it starts here.
- **The battle screen.** Bump into a monster and the game cuts to a separate
  tactical map where every character acts individually. That single design
  decision became the spine of *Dragon Quest*, *Final Fantasy*, and four
  decades of JRPGs — their creators drew directly from Ultima's template.
- **The world model.** A scrolling tile overworld with line-of-sight, towns
  you enter as places (with shopkeepers, guards, gossip and crime), and
  first-person 3D dungeons below — three interlocking scales of world, in
  64 kilobytes, in 1983.
- **The simulation flourishes.** Two moons whose real phases drive a network
  of teleport gates. A town that only exists when both moons are dark. Food
  that runs out. Guards that remember. A quest you assemble from rumors
  rather than a checklist.

This project rebuilds that game — its geography, its systems, its terse
uppercase voice — as readable modern JavaScript, both as a playable tribute
and as a code study of how much game fits in how little machinery.

## Playing

Play online at **[ultimaiii.pages.dev](https://ultimaiii.pages.dev/)**, or run it locally:

```sh
python3 tools/devserver.py 8471     # any static file server works
open http://localhost:8471/
```

Press **O** to create characters and form a party of four, **J** to journey
onward, and **?** at any time for the full key reference and quest counsel.
**Q** saves on the overworld. The character register persists separately from
the save, like the original's player disk.

Everything is one keystroke, in the original's style:

```
ARROWS move/turn   A attack    C cast      E enter     F fire cannons
G get chest        I torch     K/D climb   P peer gem  R/W equip
T talk & shop      U unlock    X dismount  Y yell      Z stats
O other: typed words — PRAY, BRIBE, DIG, SEARCH, OFFER, INSERT
```

## What's in the box

- **Sosaria, faithfully** — the real 64×64 overworld transcribed from the
  original geography: every town, castle, dungeon entrance and moongate where
  it belongs, plus the roaming whirlpool and the Great Earth Serpent.
- **All eleven professions, all five races** — with the genuine stat caps,
  spell access and equipment restrictions.
- **Both spellbooks** — all 32 wizard and cleric spells, from Repond to
  Zxkuqyb, at the original A–P mana costs.
- **The full economy** — weapons from dagger to +4 bow, five armor grades,
  grocers, pubs that trade rumors for tips, healers, thieves' guilds,
  stables, the Oracle, and Dawn's magic armory.
- **Seven dungeons, eight levels each** — first-person corridors, torches
  and dark winds, fountains, gremlins, pit traps, gold, and the four Marks
  branded by glowing rods.
- **The whole endgame** — pirate frigates, the whirlpool to Ambrosia, shrine
  cards, EVOCARE, exotic arms dug from unmarked isles, and the card sequence
  that ends Exodus. It has been played to the victory screen.
- **Period presentation** — 368×240 virtual screen, two-frame tile animation,
  moon phases in the status panel, WebAudio bleeps, and death that means it.

## Under the hood

There is deliberately little machinery — the entire game is readable in an
afternoon:

- `src/engine/` — a canvas "terminal": palette, hand-drawn 8×8 font, 16×16
  tiles compiled from text art, input, localStorage saves. ~600 lines.
- `src/data/` — the game as data: maps as ASCII grids (one char = one tile),
  monsters, spells, items, towns and dungeons as plain objects.
- `src/game/` — a stack of modes (title, overworld, town, combat, dungeon,
  shops, endgame), each ~a screen of logic with `draw()` and `onKey()`.
- No dependencies, no bundler, no transpiler. ES modules served as-is.

The Sosaria map was recovered by color-classifying a fan-made map image
tile-by-tile, then hand-patching; the process and all game-data research are
documented in [`docs/REFERENCE.md`](docs/REFERENCE.md). Town and dungeon
interiors are compact, structurally faithful recreations rather than
tile-perfect copies — the right shops in the right towns, the right Marks in
the right depths.

## The quest (spoilers)

<details>
<summary>How to destroy Exodus</summary>

1. Level with Lord British; past level five he requires the **Mark of Kings**.
2. Earn the four Marks at glowing rods deep in the dungeons: **Kings, Fire,
   Force, Snake** — bring torches.
3. Take a frigate from pirates. Sail into the **whirlpool**: Ambrosia. OFFER
   gold at the four shrines for stats; SEARCH them for the cards of **Love,
   Sol, Moons and Death**.
4. PRAY at the **Circle of Light in Yew** for the word **EVOCARE**.
5. DIG up the **exotic weapons** (isle near Fawn) and **exotic armour**
   (isle east of Grey). Nothing less will bite in the final halls.
6. When both moons are dark, the town of **Dawn** rises in the great forest —
   8 west, 35 south of the castle — selling the finest arms in Sosaria.
7. Sail to the **Isle of Fire**. YELL the word at the Serpent. Cross the lava
   with the Mark of Fire, the fields with the Mark of Force.
8. At the machine, INSERT the cards: **LOVE, SOL, MOONS, DEATH.**
   (The Time Lord, at the bottom of the moongate-locked Dungeon of Time,
   will tell you as much.) Mistakes are punished biblically.

</details>

## Legal

This is a non-commercial fan tribute, built for the love of a 42-year-old
masterpiece. *Ultima* is a trademark of Electronic Arts; this project is not
affiliated with or endorsed by EA or the original creators. It contains **no
code, assets, maps, or data from the original game** — everything was
authored from scratch, informed by publicly available fan documentation.
The `reference/` directory holds research material from
[StrategyWiki](https://strategywiki.org/wiki/Ultima_III:_Exodus)
(CC-BY-SA), used during development only and not part of the game.

Deepest respect to Richard Garriott and Origin Systems, who built the future
on an Apple II.

---

*Built from scratch with [Claude Code](https://claude.com/claude-code).
1983 forever.*
