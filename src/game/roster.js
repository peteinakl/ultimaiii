// The character register ("roster") lives outside the save game, like the
// original's disk register. Up to 20 characters; a formed party borrows 4.
import { maxMp } from '../data/classes.js';

const KEY = 'ultima3clone.register.v1';

export const MAX_ROSTER = 20;

export function loadRegister() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY));
    if (r && Array.isArray(r.chars)) return r;
  } catch (e) { /* fall through */ }
  return { chars: [], party: [] }; // party = indices into chars, in marching order
}

export function saveRegister(reg) {
  localStorage.setItem(KEY, JSON.stringify(reg));
}

export function newCharacter({ name, sex, race, cls, str, dex, int, wis }) {
  const ch = {
    name, sex, race, cls,
    str, dex, int, wis,
    level: 1, xp: 0,
    hp: 150, maxhp: 150,
    mp: 0,
    food: 150, gold: 100,
    status: 'G', // G good, P poisoned, D dead, A ashes
    weapon: 'dagger', armor: 'cloth',
    weapons: { dagger: 1 },
    armors: { cloth: 1 },
    marks: {}, cards: {},
  };
  ch.mp = maxMp(ch);
  return ch;
}

// Copy the formed party's characters into a save-game party.
export function partyMembers(reg) {
  return reg.party.map(i => JSON.parse(JSON.stringify(reg.chars[i])));
}

// Return party members' current state to the register (disperse).
export function disperseParty(reg, members) {
  if (members) {
    reg.party.forEach((idx, k) => {
      if (members[k]) reg.chars[idx] = JSON.parse(JSON.stringify(members[k]));
    });
  }
  reg.party = [];
  saveRegister(reg);
}
