// The two spellbooks. MP cost = index * 5 (A=0 ... P=75), as in the original.
// 'effect' keys are interpreted by src/game/magic.js.
export const WIZARD_SPELLS = [
  { name: 'REPOND',     effect: 'slayOrcish' },
  { name: 'MITTAR',     effect: 'missile', power: 25 },
  { name: 'LORUM',      effect: 'light', duration: 60 },
  { name: 'DOR ACRON',  effect: 'downLevel' },
  { name: 'SUR ACRON',  effect: 'upLevel' },
  { name: 'FULGAR',     effect: 'missile', power: 45 },
  { name: 'DAG ACRON',  effect: 'teleportWorld' },
  { name: 'MENTAR',     effect: 'missile', power: 65 },
  { name: 'DAG LORUM',  effect: 'light', duration: 200 },
  { name: 'FAL DIVI',   effect: 'castCleric' },
  { name: 'NOXUM',      effect: 'smiteAll', power: 30 },
  { name: 'DECORP',     effect: 'deathBolt' },
  { name: 'ALTAIR',     effect: 'timeStop', turns: 6 },
  { name: 'DAG MENTAR', effect: 'smiteAll', power: 50 },
  { name: 'NECORP',     effect: 'enfeeble' },
  { name: '(UNSPOKEN)', effect: 'massDeath', chance: 0.6 },
];

export const CLERIC_SPELLS = [
  { name: 'PONTORI',      effect: 'slayUndead' },
  { name: 'APPAR UNEM',   effect: 'openChest' },
  { name: 'SANCTU',       effect: 'heal', power: 45 },
  { name: 'LUMINAE',      effect: 'light', duration: 60 },
  { name: 'REC SU',       effect: 'upLevel' },
  { name: 'REC DU',       effect: 'downLevel' },
  { name: 'LIB REC',      effect: 'teleportLevel' },
  { name: 'ALCORT',       effect: 'cure' },
  { name: 'SEQUITU',      effect: 'exitDungeon' },
  { name: 'SOMINAE',      effect: 'light', duration: 200 },
  { name: 'SANCTU MANI',  effect: 'heal', power: 110 },
  { name: 'VIEDA',        effect: 'peer' },
  { name: 'EXCUUN',       effect: 'deathBolt' },
  { name: 'SURMANDUM',    effect: 'resurrect' },
  { name: 'ZXKUQYB',      effect: 'massDeath', chance: 0.5 },
  { name: 'ANJU SERMANI', effect: 'recallAshes' },
];

export function spellCost(index) {
  return index * 5;
}
