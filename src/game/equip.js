// Shared Ready-weapon / Wear-armor flow, used by overworld and town modes.
// Relies on the host mode exposing ask(text, handler) and game.log().
import { WEAPONS, ARMORS, canWield, canWear } from '../data/items.js';

export function equipFlow(mode, verb, invKey, slotKey) {
  const g = mode.game;
  mode.ask(`${verb} FOR WHOM (1-4)? `, (k) => {
    const i = parseInt(k, 10) - 1;
    const ms = g.state.party.members;
    if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); return; }
    const ch = ms[i];
    const defs = invKey === 'weapons' ? WEAPONS : ARMORS;
    const owned = Object.entries(ch[invKey]).filter(([, n]) => n > 0);
    const base = invKey === 'weapons' ? 'hands' : 'skin';
    const list = [[base, 1], ...owned];
    g.log(list.map(([id], j) => `${String.fromCharCode(65 + j)}) ${defs[id].name}`).join('  '));
    mode.ask(`${verb} WHICH? `, (letter) => {
      const j = letter.charCodeAt(0) - 65;
      if (!(j >= 0 && j < list.length)) { g.log('HUH?'); return; }
      const id = list[j][0];
      const allowed = invKey === 'weapons' ? canWield(ch, id) : canWear(ch, id);
      if (!allowed) { g.log(`${ch.name} CANNOT USE IT!`); return; }
      ch[slotKey] = id;
      g.log(`${ch.name} ${verb === 'READY' ? 'READIES' : 'DONS'} ${defs[id].name}.`);
    });
  });
}
