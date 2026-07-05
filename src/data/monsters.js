// The bestiary. Tiers gate what spawns as the party's best level climbs.
//   kind: 'orcish' dies to Repond, 'undead' dies to Pontori
//   ranged: can strike from a distance in combat
//   steals: filches food on a successful hit
export const MONSTERS = {
  orc:      { name: 'ORC',      tile: 'orc',      hp: 12,  dmg: 8,  xp: 12,  gold: 12,  tier: 1, kind: 'orcish' },
  goblin:   { name: 'GOBLIN',   tile: 'goblin',   hp: 16,  dmg: 10, xp: 16,  gold: 16,  tier: 1, kind: 'orcish' },
  rogue:    { name: 'ROGUE',    tile: 'rogue',    hp: 18,  dmg: 8,  xp: 18,  gold: 30,  tier: 1, steals: true },
  skeleton: { name: 'SKELETON', tile: 'skeleton', hp: 20,  dmg: 10, xp: 20,  gold: 20,  tier: 1, kind: 'undead' },
  troll:    { name: 'TROLL',    tile: 'troll',    hp: 24,  dmg: 14, xp: 24,  gold: 24,  tier: 2, kind: 'orcish' },
  ghoul:    { name: 'GHOUL',    tile: 'ghoul',    hp: 26,  dmg: 12, xp: 26,  gold: 24,  tier: 2, kind: 'undead' },
  brigand:  { name: 'BRIGAND',  tile: 'brigand',  hp: 28,  dmg: 14, xp: 28,  gold: 40,  tier: 2 },
  giant:    { name: 'GIANT',    tile: 'giant',    hp: 40,  dmg: 20, xp: 40,  gold: 45,  tier: 3, ranged: true },
  gargoyle: { name: 'GARGOYLE', tile: 'gargoyle', hp: 44,  dmg: 18, xp: 44,  gold: 40,  tier: 3 },
  golem:    { name: 'GOLEM',    tile: 'golem',    hp: 50,  dmg: 22, xp: 50,  gold: 30,  tier: 3 },
  griffon:  { name: 'GRIFFON',  tile: 'griffon',  hp: 60,  dmg: 24, xp: 60,  gold: 50,  tier: 4 },
  daemon:   { name: 'DAEMON',   tile: 'daemon',   hp: 70,  dmg: 26, xp: 70,  gold: 70,  tier: 4, ranged: true },
  dragon:   { name: 'DRAGON',   tile: 'dragon',   hp: 80,  dmg: 30, xp: 80,  gold: 80,  tier: 5, ranged: true },
  balron:   { name: 'BALRON',   tile: 'balron',   hp: 120, dmg: 40, xp: 100, gold: 100, tier: 5, ranged: true },
  // sea creatures (aquatic: move on water, met while sailing)
  seaserpent: { name: 'SEA SERPENT', tile: 'serpent',   hp: 60, dmg: 26, xp: 60, gold: 0,   tier: 3, aquatic: true, ranged: true },
  manowar:    { name: 'MAN-O-WAR',   tile: 'manowar', hp: 50, dmg: 22, xp: 50, gold: 40,  tier: 3, aquatic: true, ranged: true },
  pirate:     { name: 'PIRATE',      tile: 'ship_e',    hp: 55, dmg: 20, xp: 55, gold: 120, tier: 3, aquatic: true, dropsShip: true },
};

export const SEA_SPAWNS = ['seaserpent', 'manowar', 'pirate'];

// what may spawn given the party's highest level
export function spawnTable(maxLevel) {
  const tierCap = maxLevel >= 12 ? 5 : maxLevel >= 8 ? 4 : maxLevel >= 5 ? 3 : maxLevel >= 3 ? 2 : 1;
  return Object.keys(MONSTERS).filter(id => MONSTERS[id].tier <= tierCap);
}
