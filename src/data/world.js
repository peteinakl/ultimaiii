// Sosaria — 64x64 wrapping overworld, transcribed from the original geography.
// Terrain: ~ water  . grass  , brush  T forest  ^ mountains  L lava
export const WORLD_W = 64;
export const WORLD_H = 64;

const MAP = `
,,~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,,,,
,,,,~~~~,,,,,~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,,,
,,,,,,~~~,,,,,~~~~~~~~~~~~~,,,~~~.~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,
~,,,,,,~~~~,,,,~~~~~~~~~~~~~~~~~,.~~~~~~~~~~~~~~~~~~~~~~^~~~~~~~
,,,,,,,,,,,,,,,~~~~~~~~~~,,,,,,~~~~~~~~~,,T^^~~~~~~~~~~~.~~~~~~~
,,,,,,,,..,^^...~~~~~~~~~~~~~~~~~~~.,,~,,,TT^^^~~~~~~~~^^^^~~~~~
,,~~,,....^^......,,~~~~~~~~~~.......,~~,,,TTT^^~~~~~~^^.~^^~~~~
,,~~~.....^........,,~,,,,,,..........,,.,,T^T~^~~~~~~^~.~~^~~~~
~,,~~....^^........,~~~,,,,...............,,^^^^~~~~~~^~..~^~~~~
~~,~~^^^^^......~.,~~,,,,,.................,,,^~~~~~~~^~~.~^~~~~
~~~~~,,........~~~~~,,,,,....................,,~~~~~~~^^,,^^~~~~
~~~~~,..........,~,~~,,,......................,~~~~~~~~^TT^~~~~~
~~~~~......~~,..,,,,~,,.........,,,,,.........~~~~~~~~~^TT^~~~~~
~~~~~.....,~,,.....,,,,........,,^^^,,........~~~~~~~~~^TT^~~~~~
~~~~~~...,,~,,,...............,,^^^^^,,.......~~~~~~~~~^TT^^~~~~
~~~~~~~~~~~~~~...............,,^^TTT^^,......~~~~~~~~~^^TTT^~~~~
~~~~~~~~~,,,,~~~~............,,TTTTTT^,......~~~~~~~~~^TTTT^~~~~
~~~~~~,,~~~~,,...............,,^^TTT^^,........~~~,,~,,TTTT^~~~~
~~~~~,,,,,~,,.................,,^^T^^,,.........~~~~~.,,TT^^~~~~
~~~~~,,..,~,...................,,^^^,,...........~~....,,T^~~~~~
~~~~~,...,,,....................,,,,,...................,,^~~~~~
~~~~~,,..................................................,,~~~~~
~~~~~~,,........................................,,........,~~~~~
~~~~~~^,,.....,,,,,,,,,,.........................,,.......~~~~~~
~~~~~~^^,,...,,,,,,,,,,,,,,,.............................^^^^^^~
~~~~~~~^^,,.^^^^^^^^^^^^^^^^^^^^^...................,~,,.^....^~
~~~~~~~.^^,,^,^^^...............^..................,,~~,,^....^~
~~~~~~~..^^,^...^.~~~~~~~~~.....^,................,~,,~,,^....^~
~~~~~~~.^^^^^...^.~~.~.~.~~.....^.,.....,,........,~~~~~~^....^~
~~~~~~...^^.^...^.~~~~~~~~~.....^.,,...,,,.......,,TTT.^~^....^~
~~~~~~.,^^..^...^...............^,,,,.,,,......,,,,,~,~~^^....^~
~~~~~~,,^...^^^^^.............^^^..,,,,,..^^^^^^^^^,,,~.^^^^^^^~
~~~~~,,^^.....,,^^^^^^^^^^^^^^^^^,.,,,....^LLLL^^.^^,~~..^^^~~~~
~~~~~,,........,^^~~~~~~,,T^^^^,,,,,......^LLLL^LLL~~~~...^~~~~~
~~~~~,..........,^^^~~~~,^^^,,,,,,,.......^LLLL^LLL~~~~,,,~~~~~~
~~~~~~............,^^~~^^^,,,,,,,.........^LLLL^L.L^~~~,,.~~~~~~
~~~~~~..............^^^^....,,,,..........^LLLL^T.^^~~~~,,.~~~~~
~~~~~~,,,,...................,,...........^LLLL^T^^~~,,~~,.~~~~~
~~~~~~~,,,,,,..............,,,,,,,........^^^^^^^^~~~,~~,,.~~~~~
~~~~~~~,,,,,,,,..........,,,,,,,,,,........~,~~~~~~~,,~~,,,~~~~~
~~~~~~~~,,,,,,,,,.......,,,,~,,,,,,,,,....~~~~....~~,,,~~,,~~~~~
~~~~~~~,,,,,,,,,,,,...,,,,,,~~,,~,,,,,,..~~.~......~~,,~~~~~~~~~
~~~~~~~,,,,,,,,,,~~~~~,,,,,,,~,,~,,,,,,,...........~~~~~,,~~~~~~
~~~~,~,,,,,,,~~~~~,,~~~~~,,,,~,~~,,,,,,,,..........~~~~,,^^^~~~~
~~~~~~,,,,,~~~~~~~~,,~~~~~,,~~~~,,,,,,,,,,,.........~~.,,,.^~~~~
~~~~~~~,,~~~~~~~~~~~~~~~~~~~~,,~~~,,,,,,,,,,,.......~~..,,,^~~~~
~~~~~~~~~~~~~~~~~~~~~~~^~~~~,,,,,,,,,TTTTT,,,,......~~~...,~~~~~
~~~~~~~~~~~~~~~~~~~~~~~^^~~~,,,,,,TTTTTTTTTT,,,,......~~..,~~~~~
~~~~~~~~~~~~~~~~~~~~~~~^^~~~,,,TTTTTTTTTTTTTT,,,,......~~~~~~~~~
~~~~^^^^^^^~~~~~~~~~~~~~~~~,,TTTTTTTTTTTTTTTT,,,,,........~~~~~~
~~~^^LLLLL^^~~~~~~~~~~~~~~~TTTTTTTTTTTTTTTTTT,,,,,,........~~~~~
~~~^LLLLLLL^~~~~~~~~~~~~~~TTTTTTTTTTTTTTTTTT,,,,~,,,.......~~~~~
~~~^LLL.LLL^~~~~~~~~~~~~~TTTTTTTTTTTTTTTTTT,,,,,~,,,,.......~~~~
~~~^LL...LL^~^~~~~~~~^^TTTTTTTTTTTTTTTTTTTT,,,,,~,~,,,,......~~~
~~~^L.....L^~^~~~~~^^^TTTTTTTTTTTTTTTTTTTT,,,~~,~,~,,,,,~~...~~~
~~~^^.....^^~^~~~~^^,,TTTTTTTTTTTTTTTTTTT,,,,,~~~~~,,,,~~~...~~~
~~~^^.....^^~^~~~~^,,,,TT^^TTTTTT~TTTTTTT,,,,,..~...,,,~~~~..~~~
~~~^^..~..^^~~~~~~^~..^^^^~~~TTTT~~.^^TTT,,,,...~....,,,~~..~~~~
~~~^^..~..^^~~~~~~^^^^^~~~~~~~TT~~^^.^^TT,,,....~~....,,,~~~~~,~
~~~^^^.~.^^^~~~~~~~~~~~~~~~~~~~~~~~...TT~~~~...~~~....,,,,,~~,,~
~~~~^^.~.^^~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,,,,,,,,,,~
~~~~~^^~^^~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,,,,,,,~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,,,,,,~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,,,,,
`;

export const WORLD = MAP.trim().split('\n');

export const TERRAIN = {
  '~': { name: 'water',    tile: 'water',    walk: false, sail: true,  opaque: false },
  '.': { name: 'grass',    tile: 'grass',    walk: true,  sail: false, opaque: false },
  ',': { name: 'brush',    tile: 'brush',    walk: true,  sail: false, opaque: false },
  'T': { name: 'forest',   tile: 'forest',   walk: true,  sail: false, opaque: true  },
  '^': { name: 'mountains', tile: 'mountain', walk: false, sail: false, opaque: true },
  'L': { name: 'lava',     tile: 'lava',     walk: true,  sail: false, opaque: false },
};

export function terrainAt(x, y) {
  const wx = ((x % WORLD_W) + WORLD_W) % WORLD_W;
  const wy = ((y % WORLD_H) + WORLD_H) % WORLD_H;
  return WORLD[wy][wx];
}

// Fixed locations. Dawn only exists while both moons are new (phase 0,0).
export const LOCATIONS = [
  { type: 'town',    id: 'britain',     name: 'BRITAIN',          x: 43, y: 19 },
  { type: 'town',    id: 'moon',        name: 'MOON',             x: 5,  y: 13 },
  { type: 'town',    id: 'fawn',        name: 'FAWN',             x: 33, y: 2  },
  { type: 'town',    id: 'yew',         name: 'YEW',              x: 33, y: 16 },
  { type: 'town',    id: 'grey',        name: 'GREY',             x: 4,  y: 43 },
  { type: 'town',    id: 'devilguard',  name: 'DEVIL GUARD',      x: 19, y: 31 },
  { type: 'town',    id: 'deathgulch',  name: 'DEATH GULCH',      x: 55, y: 29 },
  { type: 'town',    id: 'montorwest',  name: 'MONTOR WEST',      x: 46, y: 56 },
  { type: 'town',    id: 'montoreast',  name: 'MONTOR EAST',      x: 49, y: 56 },
  { type: 'town',    id: 'dawn',        name: 'DAWN',             x: 34, y: 53, hidden: true },
  { type: 'castle',  id: 'lb',          name: "LORD BRITISH'S CASTLE", x: 42, y: 18 },
  { type: 'castle',  id: 'exodus',      name: 'CASTLE EXODUS',    x: 7,  y: 52 },
  { type: 'dungeon', id: 'perinian',    name: 'PERINIAN DEPTHS',  x: 56, y: 4  },
  { type: 'dungeon', id: 'dardin',      name: "DARDIN'S PIT",     x: 43, y: 4  },
  { type: 'dungeon', id: 'fire',        name: 'DUNGEON OF FIRE',  x: 44, y: 34 },
  { type: 'dungeon', id: 'snake',       name: 'DUNGEON OF THE SNAKE', x: 58, y: 44 },
  { type: 'dungeon', id: 'morinia',     name: 'MINES OF MORINIA', x: 9,  y: 28 },
  { type: 'dungeon', id: 'doom',        name: 'DUNGEON DOOM',     x: 16, y: 56 },
  { type: 'dungeon', id: 'time',        name: 'DUNGEON OF TIME',  x: 60, y: 26 },
];

// Moongate positions, indexed by phase (gate N is open while Trammel === N).
export const MOONGATES = [
  [14, 5],   // 0 new moon        NW, north of Moon
  [58, 46],  // 1 crescent waxing isle of the Dungeon of the Snake
  [15, 27],  // 2 first quarter   landlocked valley (north spot)
  [35, 57],  // 3 gibbous waxing  south coast, west of Montors
  [15, 29],  // 4 full moon       landlocked valley (south spot)
  [8, 56],   // 5 gibbous waning  Isle of Fire
  [31, 30],  // 6 last quarter    Devil Guard valley
  [60, 28],  // 7 crescent waning valley of the Dungeon of Time
];

// The Great Earth Serpent blocks the sea channel into the Isle of Fire.
export const SERPENT = { x: 7, y: 61 };

// Where the whirlpool first forms (it wanders afterwards).
export const WHIRLPOOL_START = { x: 52, y: 14 };

// Exotic arms are buried here (dig with the Other command).
export const DIG_SPOTS = [
  { x: 29, y: 4,  item: 'exoticWeapon', hint: 'an isle near Fawn' },
  { x: 19, y: 44, item: 'exoticArmor',  hint: 'an isle east of Grey' },
];

export function locationAt(x, y) {
  return LOCATIONS.find(l => l.x === x && l.y === y) || null;
}
