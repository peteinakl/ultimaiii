// 11x11 tactical battlefields, chosen by the terrain where combat begins.
// Terrain chars as in world.js. 1-4 = party start, A-H = monster start.
const GRASS = [
  '...........',
  '.....A.....',
  '..B.....C..',
  '.....D.....',
  '..E.....F..',
  '.....G.....',
  '..H........',
  '...........',
  '...1..2....',
  '.....3..4..',
  '...........',
];

const BRUSH = [
  ',,,.....,,,',
  ',....A....,',
  '..B.....C..',
  ',....D....,',
  '..E.....F..',
  ',....G....,',
  '..H......,,',
  ',,.......,,',
  ',..1..2...,',
  ',,...3..4,,',
  ',,,.....,,,',
];

const FOREST = [
  'TT.......TT',
  'T....A....T',
  '..B..T..C..',
  '.T...D...T.',
  '..E.....F..',
  'T....G....T',
  '..H..T.....',
  '.T.......T.',
  '...1..2....',
  'T....3..4.T',
  'TT.......TT',
];

const ROCKY = [
  '^^.......^^',
  '^....A....^',
  '..B.....C..',
  '.^...D...^.',
  '..E..^..F..',
  '^....G....^',
  '..H........',
  '.^.......^.',
  '...1..2....',
  '^....3..4.^',
  '^^.......^^',
];

const LAVA = [
  'LL.......LL',
  'L....A....L',
  '..B.....C..',
  '.L...D...L.',
  '..E.....F..',
  'L....G....L',
  '..H..L.....',
  '.L.......L.',
  '...1..2....',
  'L....3..4.L',
  'LL.......LL',
];

// sea battles: the party holds the deck, foes circle in the water
const SEA = [
  '~~~~~~~~~~~',
  '~~A~~~~~B~~',
  '~~~~~~~~~~~',
  '~~~#####~C~',
  '~D~#1#2#~~~',
  '~~~#####~~~',
  '~E~#3#4#~F~',
  '~~~#####~~~',
  '~~~#####~~~',
  '~~~~~~~G~~~',
  '~~~~~~~~~~~',
];

export function battlefieldFor(terrainChar) {
  switch (terrainChar) {
    case ',': return BRUSH;
    case 'T': return FOREST;
    case '^': return ROCKY;
    case 'L': return LAVA;
    case '~': return SEA;
    default: return GRASS;
  }
}
