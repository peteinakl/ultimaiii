// Central mutable game state — everything here is JSON-serializable for saves.

export function newGameState(members) {
  return {
    version: 1,
    moves: 0,
    felTicks: 0, // counts Felucca phase changes to advance Trammel every 3rd
    moons: { trammel: 0, felucca: 0 },
    party: {
      x: 42, y: 20,          // just south of Lord British's castle
      transport: 'foot',      // foot | horse | ship
      facing: 'w',            // remembers ship/horse facing for the tile
      members: members || [],
      tools: { torches: 0, keys: 0, gems: 0, powders: 0 },
    },
    flags: {
      evocare: false,      // learned the word at the Circle of Light
      serpentGone: false,
      exoticsDug: {},      // weapon/armor -> true once unearthed
    },
    monsters: [],  // roaming world monsters {type, x, y, count}
    chests: [],    // dropped loot {x, y, gold}
    ships: [],     // moored frigates {x, y}
    whirlpool: { x: 52, y: 14 },
  };
}

export function livingMembers(state) {
  return state.party.members.filter(m => m.status === 'G' || m.status === 'P');
}

export function partyDead(state) {
  return livingMembers(state).length === 0;
}
