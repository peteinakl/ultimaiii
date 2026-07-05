# Ultima III Clone — Game Data Reference

Distilled from StrategyWiki (`reference/wiki-text/`), C64-wiki, Ultima Codex, and period walkthroughs.
This is the canonical data spec for the clone. Map images in `reference/maps/`.

## Character creation
- Register of up to 20 characters; party of 4 formed from register.
- Name ≤13 chars; Sex M/F/O; 5 races; 11 classes.
- 50 points across STR/DEX/INT/WIS; min 5, max 25 per stat.
- Start: dagger, cloth (equipped: skin/hands), 100 gold, 150 food.
- Status letters: G good, P poisoned, D dead, A ashes.

## Races — stat maximums (STR/DEX/INT/WIS)
| Race | STR | DEX | INT | WIS |
|---|---|---|---|---|
| Human | 75 | 75 | 75 | 75 |
| Elf | 75 | 99 | 75 | 50 |
| Dwarf | 99 | 75 | 50 | 75 |
| Bobbit | 75 | 50 | 75 | 99 |
| Fuzzy | 25 | 99 | 99 | 75 |

## Classes
Base: Fighter, Thief, Cleric, Wizard. Ranger = all four.
Hybrids: Barbarian=F+T, Paladin=F+C, Lark=F+W, Illusionist=T+C, Alchemist=T+W, Druid=C+W.
- MP: Wizard=INT, Cleric=WIS; hybrids/ranger = half of governing stat (Lark/Alchemist: INT; Paladin/Illusionist: WIS; Druid: half of max(INT,WIS), casts from BOTH lists, regenerates MP 2× fast; Ranger: both lists, half stat).
- MP regenerates while walking (1 per few steps; druid double).
- Thief-skill classes (Thief, Barbarian, Illusionist, Alchemist, Ranger): better chest-trap disarm & steal.

## Weapons (computer names; price; ranged; who)
Tiers of wielders: F=Fighter,B=Barbarian,P=Paladin,L=Lark,R=Ranger,T=Thief,I=Illusionist,C=Cleric,D=Druid,A=Alchemist,W=Wizard
| Weapon | Price | Ranged | Wielders |
|---|---|---|---|
| Dagger | 5 | throwable once | all |
| Mace | 30 | no | all but W,A |
| Sling | 60 | yes | F,B,P,L,R,T |
| Axe | 125 | no | F,B,P,L,R,T |
| Sword | 200 | no | F,B,P,L,R,T |
| 2-H Sword | 250 | no | F,B,P,L,R |
| Bow | 350 | yes | F,B,P,L,R,T |
| +2 Axe | 400 | no | F,B,P,L,R (Dawn only) |
| +2 Sword | 800 | no | F,B,P,L,R (Dawn) |
| +2 Bow | 1050 | yes | F,B,P,L,R (Dawn) |
| Gloves | 1200 | no | F,B,P,L (Dawn) |
| +4 Axe | 2700 | no | F,B,P,L (Dawn) |
| +4 Sword | 4550 | no | F,B,P,L (Dawn) |
| +4 Bow | 6550 | yes | F,B,P,L (Dawn) |
| Exotic | dig | no | all |

## Armor (price; who)
Cloth 75 (all); Leather 195 (all but W,L,D,A); Chain 575 (F,R,P,C); Plate 2500 (F,R,P); +2 Chain 6130 (F,R); +2 Plate 8250 (F,R); Exotic dig (all).

## Purchasable items
Torches 30 (pack of 5); Keys 50; Gem 70; Powder 90 (time stop); Horse 800; Food 1/unit.

## Wizard spells (letter, MP, name, effect)
A 0 Repond — kill orcs/goblins/trolls (50%, once per fight)
B 5 Mittar — weak missile
C 10 Lorum — short light
D 15 Dor Acron — down one dungeon level
E 20 Sur Acron — up one dungeon level
F 25 Fulgar — strong missile
G 30 Dag Acron — random teleport on surface
H 35 Mentar — very strong missile
I 40 Dag Lorum — long light
J 45 Fal Divi — cast a cleric spell (prompts letter)
K 50 Noxum — multi-target attack
L 55 Decorp — kill ONE enemy
M 60 Altair — brief time stop
N 65 Dag Mentar — stronger multi-target attack
O 70 Necorp — extremely weakens all enemies (1 HP)
P 75 (no name) — kills several enemies

## Cleric spells
A 0 Pontori — kill undead (50%, once per fight)
B 5 Appar Unem — open/untrap chest
C 10 Sanctu — heal some HP
D 15 Luminae — short light
E 20 Rec Su — up one dungeon level
F 25 Rec Du — down one dungeon level
G 30 Lib Rec — random teleport within dungeon level
H 35 Alcort — cure poison
I 40 Sequitu — exit dungeon to surface
J 45 Sominae — long light
K 50 Sanctu Mani — strong heal
L 55 Vieda — map of surroundings (like gem)
M 60 Excuun — kill ONE enemy
N 65 Surmandum — resurrect dead (fail → ashes)
O 70 Zxkuqyb — kill several enemies
P 75 Anju Sermani — ashes → alive (costs WIS points)

## Commands (single keystroke)
A Attack, B Board (horse/ship), C Cast, D Descend, E Enter, F Fire cannons,
G Get chest, H Hand equipment, I Ignite torch, J Join gold, K Klimb, L Look,
M Modify order, N Negate time (powder), O Other command (BRIBE/PRAY/DIG/SEARCH/INSERT),
P Peer at gem, Q Quit&save (surface only), R Ready weapon, S Steal, T Transact (talk),
U Unlock (key), V Volume, W Wear armor, X eXit (dismount), Y Yell, Z Ztats.
Arrows: move / turn in dungeon. Space: pass.

## Turn/world rules
- Food: each move consumes food (party-wide, ~1 per member per some steps); 0 food → starvation HP loss.
- XP: 100 XP per level; Lord British grants level-up (+100 max HP) when visited; refuses beyond level 5 without Mark of Kings; max level 25 (2550 HP).
- Higher party level → stronger monster spawns (daemons/pirates from L5).
- Horses outrun monsters (2 tiles/turn effectively); bought in Devil Guard/Dawn.
- Guards are lethal; attack if steal/kill witnessed. BRIBE (learned in Moon) costs ~100 GP.
- Moons: Trammel (left) & Felucca (right), phases 0–7. Felucca advances 3× per Trammel change (i.e. every N moves Felucca++, every 3N Trammel++).
- Whirlpool roams the sea; hits ship → party dumped in Ambrosia (ship lost). Fan map marks it near (52,14).

## Moongates (Trammel phase = open gate; Felucca phase = destination gate)
| # | Location | Approx tile (from fan map, 64×64) |
|---|---|---|
| 0 | NW corner, north of Moon ("SE of Montors" wrapped) | (14,5) |
| 1 | Isle of Dungeon of Snake (east) | (58,46) |
| 2 | Landlocked valley north | (15,27) |
| 3 | South coast, west of Montors | (35,57) |
| 4 | Landlocked valley south | (15,29) |
| 5 | Fire Island (near Castle Exodus) | (12,55)~ |
| 6 | Devil Guard valley | (31,31)~ |
| 7 | Valley of Dungeon of Time | (60,28)~ |
Same-phase (0,0 / 3,3 / 4,4 / 7,7): no transport. Both moons 0 → Dawn appears.

## Locations (approx tiles from fan map; refine while authoring)
Towns: Fawn (33,2) N island; Moon (5,13) W; Yew (33,16) center mtns/forest+lava pits; Britain (43,19) below Castle LB (42,18); Devil Guard (19,31) lake valley; Grey (4,44) SW; Death Gulch (55,29) E mtns; Dawn (34,53) hidden in great S forest (appears at moons 0,0); Montor West (46,56); Montor East (49,56).
Dungeons: A Perinian Depths (56,4); B Dardin's Pit (43,4); C Dungeon of Fire (44,34) in lava; D Dungeon of the Snake (58,44); E Mines of Morinia (9,28); F Dungeon Doom (16,56); G Dungeon of Time (60,26) moongate-only valley.
Castle Exodus (7,52) on Isle of Fire (SW, ~(4-11,48-62)): mountain ring, lava moat, force fields, Great Earth Serpent guarding the sea entrance (~(5,60)).

## Quest chain
1. Info in towns: Moon→BRIBE; Fawn+Yew→PRAY & Circle of Light; Grey→keys/thieves guild; Montor W prison→cards info; Devil Guard→marks info; Castle LB Oracle (4500g)→hints.
2. Marks (dungeon braziers, touch = damage + brand all? — per char): Kings (many dungeons, incl. Time/Snake L1), Fire (Time + others), Force (Doom/Fire L8), Snake (Snake L8).
3. Exotics: Yell-nothing; DIG (Other command) on island near Fawn → Exotic weapons; island in bay E of Grey / SW bay → Exotic armor. Hints from Dawn/Grey.
4. Whirlpool → Ambrosia: 4 shrines (STR SW? per shrine map; pay 100g/point), SEARCH at shrines→Cards: Love=Shrine of Strength, Sol=Shrine of Dexterity, Moons=Shrine of Intelligence, Death=Shrine of Wisdom.
5. Time Lord (Dungeon of Time bottom): card order.
6. Endgame: exotics equipped, sail to Isle of Fire, YELL "EVOCARE" at serpent (needs Mark of Snake; learned by PRAY at Circle of Light in Yew), cross lava (Mark of Fire), enter Castle Exodus, fields (Mark of Force), fight dragon/devil floors, reach Exodus machine, Other→INSERT cards in order LOVE, SOL, MOONS, DEATH → victory. Wrong card = massive damage.

## Combat
- Bump enemy / get caught → tactical map matching terrain, 11×11.
- Party placed bottom, monster group (2–8 of one type ± mix) top.
- Turn order: each PC acts (move/attack dir/cast/pass), then monsters.
- Ranged weapons hit at distance; LOS applies. Dagger throw = lose dagger.
- Hit chance ~ DEX; damage ~ STR + weapon. Monster drops chest (trapped: poison/bomb/gas) on death; last kill ends fight → chest with gold on field.
- Fleeing: walk off map edge.

## Enemies (overworld/dungeon; NES names differ)
Orc, Goblin, Troll (Repond targets); Skeleton, Zombie/Ghoul (Pontori); Thief (steals items),
Brigand, Giant, Golem, Gargoyle, Titan, Dragon, Griffon/Wyvern, Daemon/Devil, Balron-class boss,
Pincher/Bradle (dungeon), Sea: Pirate ship (capturable frigate!), Sea Serpent, Man-o-war.
Guards & merchants & Lord British (attackable, guards deadly).
Pirate ship defeated at sea → board it = acquire frigate. Frigates fire broadside cannons (F).

## Dungeon rules
- 16×16 grid × 8 levels; first-person wireframe; need light (torch ~200 steps / Lorum etc.).
- Features: ladders up/down, chests, fountains (heal/poison/cure/hurt — drink via O?), mark braziers, gremlins (halve food), traps, secret doors, Time Lord (Time L?).
- Gem/Peer: shows current level map. Monsters roam; combat on generic dungeon battlefield.
- Deeper level = stronger monsters & richer chests.

## Screen layout (authentic)
- Left: 11×11 tile viewport (player centered).
- Right: 4 character slots (name, HP, MP, status), moons display, food/gold.
- Bottom: scrolling message console with command echo.
- Wind/moon line at top of console in original; we show moons top-right.

## Sources
StrategyWiki Ultima III guide (CC-BY-SA) — text + maps in reference/.
C64-wiki Ultima III page — spells/races/commands tables.
GameBoomers & Spoiler Centre walkthroughs — endgame specifics, dig spots, Dawn coords.
