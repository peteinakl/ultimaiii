// Weapons, armor, and tools — original computer-version names and prices.
// 'who' lists class ids allowed to use the item.
const ALL = ['fighter','cleric','wizard','thief','paladin','barbarian','lark','illusionist','druid','alchemist','ranger'];
const MARTIAL6 = ['fighter','barbarian','paladin','lark','ranger','thief'];
const MARTIAL5 = ['fighter','barbarian','paladin','lark','ranger'];
const MARTIAL4 = ['fighter','barbarian','paladin','lark'];

export const WEAPONS = {
  hands:   { name: 'HANDS',     price: 0,    dmg: 8,  ranged: false, who: ALL },
  dagger:  { name: 'DAGGER',    price: 5,    dmg: 12, ranged: true,  who: ALL, throwOnce: true },
  mace:    { name: 'MACE',      price: 30,   dmg: 16, ranged: false, who: ALL.filter(c => c !== 'wizard' && c !== 'alchemist') },
  sling:   { name: 'SLING',     price: 60,   dmg: 20, ranged: true,  who: MARTIAL6 },
  axe:     { name: 'AXE',       price: 125,  dmg: 24, ranged: false, who: MARTIAL6 },
  sword:   { name: 'SWORD',     price: 200,  dmg: 28, ranged: false, who: MARTIAL6 },
  sword2h: { name: '2-H SWORD', price: 250,  dmg: 32, ranged: false, who: MARTIAL5 },
  bow:     { name: 'BOW',       price: 350,  dmg: 26, ranged: true,  who: MARTIAL6 },
  axe2:    { name: '+2 AXE',    price: 400,  dmg: 34, ranged: false, who: MARTIAL5, dawn: true },
  sword2:  { name: '+2 SWORD',  price: 800,  dmg: 40, ranged: false, who: MARTIAL5, dawn: true },
  bow2:    { name: '+2 BOW',    price: 1050, dmg: 36, ranged: true,  who: MARTIAL5, dawn: true },
  gloves:  { name: 'GLOVES',    price: 1200, dmg: 44, ranged: false, who: MARTIAL4, dawn: true },
  axe4:    { name: '+4 AXE',    price: 2700, dmg: 50, ranged: false, who: MARTIAL4, dawn: true },
  sword4:  { name: '+4 SWORD',  price: 4550, dmg: 56, ranged: false, who: MARTIAL4, dawn: true },
  bow4:    { name: '+4 BOW',    price: 6550, dmg: 50, ranged: true,  who: MARTIAL4, dawn: true },
  exotic:  { name: 'EXOTIC',    price: 0,    dmg: 75, ranged: false, who: ALL, quest: true },
};

export const ARMORS = {
  skin:    { name: 'SKIN',      price: 0,    def: 0,  who: ALL },
  cloth:   { name: 'CLOTH',     price: 75,   def: 8,  who: ALL },
  leather: { name: 'LEATHER',   price: 195,  def: 16, who: ALL.filter(c => !['wizard','lark','druid','alchemist'].includes(c)) },
  chain:   { name: 'CHAIN',     price: 575,  def: 24, who: ['fighter','ranger','paladin','cleric'] },
  plate:   { name: 'PLATE',     price: 2500, def: 32, who: ['fighter','ranger','paladin'] },
  chain2:  { name: '+2 CHAIN',  price: 6130, def: 40, who: ['fighter','ranger'] },
  plate2:  { name: '+2 PLATE',  price: 8250, def: 48, who: ['fighter','ranger'] },
  exotic:  { name: 'EXOTIC',    price: 0,    def: 60, who: ALL, quest: true },
};

// party-pooled tools
export const TOOLS = {
  torches: { name: 'TORCHES', price: 30, note: '5 PER PACK' },
  keys:    { name: 'KEYS',    price: 50 },
  gems:    { name: 'GEMS',    price: 70 },
  powders: { name: 'POWDERS', price: 90 },
};

export function canWield(ch, weaponId) {
  return WEAPONS[weaponId].who.includes(ch.cls);
}

export function canWear(ch, armorId) {
  return ARMORS[armorId].who.includes(ch.cls);
}
