// The five races and their attribute maximums.
export const RACES = {
  human:  { name: 'HUMAN',  key: 'H', max: { str: 75, dex: 75, int: 75, wis: 75 } },
  elf:    { name: 'ELF',    key: 'E', max: { str: 75, dex: 99, int: 75, wis: 50 } },
  dwarf:  { name: 'DWARF',  key: 'D', max: { str: 99, dex: 75, int: 50, wis: 75 } },
  bobbit: { name: 'BOBBIT', key: 'B', max: { str: 75, dex: 50, int: 75, wis: 99 } },
  fuzzy:  { name: 'FUZZY',  key: 'F', max: { str: 25, dex: 99, int: 99, wis: 75 } },
};

export function raceByKey(k) {
  return Object.keys(RACES).find(id => RACES[id].key === k) || null;
}
