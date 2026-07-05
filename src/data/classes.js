// The eleven professions. Base four: Fighter, Thief, Cleric, Wizard.
// Hybrids mix two; the Ranger mixes all four (jack of all, master of none).
//   mp: which stat feeds magic points — 'int' | 'wis' | 'best' | null
//   mpFull: full stat as MP (pure casters) vs half (hybrids/ranger)
//   wizardry/clerisy: may cast from that spell list
//   thiefly: better steal & disarm
//   regen2x: druids recover MP twice as fast
export const CLASSES = {
  fighter:     { name: 'FIGHTER',     key: 'F', mp: null,   mpFull: false, wizardry: false, clerisy: false, thiefly: false },
  cleric:      { name: 'CLERIC',      key: 'C', mp: 'wis',  mpFull: true,  wizardry: false, clerisy: true,  thiefly: false },
  wizard:      { name: 'WIZARD',      key: 'W', mp: 'int',  mpFull: true,  wizardry: true,  clerisy: false, thiefly: false },
  thief:       { name: 'THIEF',       key: 'T', mp: null,   mpFull: false, wizardry: false, clerisy: false, thiefly: true  },
  paladin:     { name: 'PALADIN',     key: 'P', mp: 'wis',  mpFull: false, wizardry: false, clerisy: true,  thiefly: false },
  barbarian:   { name: 'BARBARIAN',   key: 'B', mp: null,   mpFull: false, wizardry: false, clerisy: false, thiefly: true  },
  lark:        { name: 'LARK',        key: 'L', mp: 'int',  mpFull: false, wizardry: true,  clerisy: false, thiefly: false },
  illusionist: { name: 'ILLUSIONIST', key: 'I', mp: 'wis',  mpFull: false, wizardry: false, clerisy: true,  thiefly: true  },
  druid:       { name: 'DRUID',       key: 'D', mp: 'best', mpFull: false, wizardry: true,  clerisy: true,  thiefly: false, regen2x: true },
  alchemist:   { name: 'ALCHEMIST',   key: 'A', mp: 'int',  mpFull: false, wizardry: true,  clerisy: false, thiefly: true  },
  ranger:      { name: 'RANGER',      key: 'R', mp: 'best', mpFull: false, wizardry: true,  clerisy: true,  thiefly: true  },
};

export function classByKey(k) {
  return Object.keys(CLASSES).find(id => CLASSES[id].key === k) || null;
}

export function maxMp(ch) {
  const c = CLASSES[ch.cls];
  if (!c.mp) return 0;
  const stat = c.mp === 'best' ? Math.max(ch.int, ch.wis)
             : c.mp === 'int' ? ch.int : ch.wis;
  return c.mpFull ? stat : Math.floor(stat / 2);
}
