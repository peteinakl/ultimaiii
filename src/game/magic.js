// Spellcasting: shared across overworld, town, dungeon and combat modes.
// The host mode provides ask()/askLine() prompts and optional hooks:
//   combat: the CombatMode instance (for targeting)
//   dungeon: the DungeonMode instance (for level moves & light)
import { WIZARD_SPELLS, CLERIC_SPELLS, spellCost } from '../data/spells.js';
import { CLASSES } from '../data/classes.js';
import { chance, randInt, rand } from '../engine/rng.js';
import { SFX } from '../engine/sound.js';
import { WORLD_W, WORLD_H, TERRAIN, terrainAt } from '../data/world.js';

export function beginCast(mode, caster, opts = {}) {
  const g = mode.game;
  const cls = CLASSES[caster.cls];
  if (!cls.wizardry && !cls.clerisy) {
    g.log(`${caster.name} KNOWS NO MAGIC!`);
    return;
  }
  const pickList = (listId) => {
    mode.ask('SPELL (A-P)? ', (letter) => {
      const idx = letter.charCodeAt(0) - 65;
      if (!(idx >= 0 && idx <= 15)) { g.log('HUH?'); return; }
      castSpell(mode, caster, listId, idx, opts);
    });
  };
  if (cls.wizardry && cls.clerisy) {
    mode.ask('W)IZARD OR C)LERIC? ', (k) => {
      if (k === 'W') pickList('wizard');
      else if (k === 'C') pickList('cleric');
      else g.log('HUH?');
    });
  } else {
    pickList(cls.wizardry ? 'wizard' : 'cleric');
  }
}

export function castSpell(mode, caster, listId, idx, opts = {}) {
  const g = mode.game;
  const spells = listId === 'wizard' ? WIZARD_SPELLS : CLERIC_SPELLS;
  const spell = spells[idx];
  const cost = spellCost(idx);
  if (caster.mp < cost) { g.log('NOT ENOUGH MP!'); opts.onDone?.(false); return; }
  caster.mp -= cost;
  g.log(`${caster.name} CASTS ${spell.name}!`);
  SFX.spell();
  runEffect(mode, caster, spell, listId, opts);
}

function runEffect(mode, caster, spell, listId, opts) {
  const g = mode.game;
  const st = g.state;
  const combat = opts.combat || null;
  const dungeon = opts.dungeon || null;
  const done = (acted = true) => opts.onDone?.(acted);

  switch (spell.effect) {
    case 'slayOrcish':
    case 'slayUndead': {
      if (!combat) { g.log('NAUGHT HAPPENS HERE.'); done(); break; }
      const kind = spell.effect === 'slayOrcish' ? 'orcish' : 'undead';
      if (combat.def.kind !== kind) { g.log('THE FOES ARE UNMOVED.'); done(); break; }
      if (chance(0.5)) {
        g.log('THE FOES CRUMBLE!');
        for (const m of [...combat.monsters]) combat.slayMonster(m, caster);
      } else {
        g.log('THE SPELL FIZZLES!');
      }
      done();
      break;
    }
    case 'missile': {
      if (!combat) { g.log('SPARKS FLY FROM IDLE FINGERS.'); done(); break; }
      combat.spellMissile(caster, spell.power, done);
      break;
    }
    case 'smiteAll': {
      if (!combat) { g.log('THE AIR CRACKLES, AND STILLS.'); done(); break; }
      for (const m of [...combat.monsters]) {
        const dmg = randInt(spell.power / 2, spell.power);
        m.hp -= dmg;
        if (m.hp <= 0) combat.slayMonster(m, caster);
      }
      g.log('POWER SWEEPS THE FIELD!');
      done();
      break;
    }
    case 'deathBolt': {
      if (!combat) { g.log('DEATH FINDS NO PURCHASE HERE.'); done(); break; }
      combat.spellDeathBolt(caster, done);
      break;
    }
    case 'enfeeble': {
      if (!combat) { g.log('THE WIND WILTS THE GRASS.'); done(); break; }
      for (const m of combat.monsters) m.hp = 1;
      g.log('THE FOES SAG, ENFEEBLED!');
      done();
      break;
    }
    case 'massDeath': {
      if (!combat) { g.log('A CHILL PASSES.'); done(); break; }
      for (const m of [...combat.monsters]) {
        if (chance(spell.chance)) combat.slayMonster(m, caster);
      }
      g.log('DOOM WALKS AMONG THY FOES!');
      done();
      break;
    }
    case 'timeStop': {
      if (combat) combat.timeStop = (combat.timeStop || 0) + spell.turns;
      else st.timeStop = (st.timeStop || 0) + spell.turns;
      g.log('TIME SHUDDERS AND HALTS!');
      done();
      break;
    }
    case 'heal': {
      mode.ask('HEAL WHOM (1-4)? ', (k) => {
        const i = parseInt(k, 10) - 1;
        const ms = st.party.members;
        if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); done(); return; }
        const t = ms[i];
        if (t.status === 'D' || t.status === 'A') { g.log('BEYOND HEALING.'); done(); return; }
        t.hp = Math.min(t.maxhp, t.hp + spell.power);
        g.log(`${t.name} IS MENDED.`);
        done();
      });
      break;
    }
    case 'cure': {
      mode.ask('CURE WHOM (1-4)? ', (k) => {
        const i = parseInt(k, 10) - 1;
        const ms = st.party.members;
        if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); done(); return; }
        const t = ms[i];
        if (t.status !== 'P') { g.log('NO POISON AILS THEM.'); done(); return; }
        t.status = 'G';
        g.log(`${t.name} IS CLEANSED.`);
        done();
      });
      break;
    }
    case 'resurrect': {
      mode.ask('RAISE WHOM (1-4)? ', (k) => {
        const i = parseInt(k, 10) - 1;
        const ms = st.party.members;
        if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); done(); return; }
        const t = ms[i];
        if (t.status !== 'D') { g.log('THEY YET LIVE!'); done(); return; }
        if (chance(0.75)) {
          t.status = 'G'; t.hp = Math.floor(t.maxhp / 2);
          g.log(`${t.name} DRAWS BREATH!`);
        } else {
          t.status = 'A'; g.log(`${t.name} CRUMBLES TO ASHES...`);
        }
        done();
      });
      break;
    }
    case 'recallAshes': {
      mode.ask('RECALL WHOM (1-4)? ', (k) => {
        const i = parseInt(k, 10) - 1;
        const ms = st.party.members;
        if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); done(); return; }
        const t = ms[i];
        if (t.status !== 'A') { g.log('THEY ARE NOT ASHES.'); done(); return; }
        t.status = 'G'; t.hp = Math.floor(t.maxhp / 4);
        caster.wis = Math.max(5, caster.wis - 5);
        g.log(`${t.name} RISES FROM THE ASH! (${caster.name} PAYS IN WISDOM)`);
        done();
      });
      break;
    }
    case 'openChest': {
      if (combat) { g.log('NO TIME FOR CHESTS!'); done(); break; }
      const ci = st.chests.findIndex(c => c.x === st.party.x && c.y === st.party.y);
      if (ci < 0) { g.log('NO CHEST HERE!'); done(); break; }
      const chest = st.chests.splice(ci, 1)[0];
      caster.gold += chest.gold;
      g.log(`THE CHEST SPRINGS OPEN HARMLESSLY. ${chest.gold} GOLD!`);
      done();
      break;
    }
    case 'light': {
      if (dungeon) { dungeon.light = Math.max(dungeon.light || 0, spell.duration); g.log('LIGHT BLOOMS!'); }
      else g.log('A GLOW... THE SUN OUTSHINES IT.');
      done();
      break;
    }
    case 'peer': {
      if (dungeon) dungeon.peer();
      else if (mode.peerFree) mode.peerFree();
      else g.log('VISIONS SWIM BEFORE THINE EYES.');
      done();
      break;
    }
    case 'teleportWorld': {
      if (combat || dungeon) { g.log('THE WEAVE RESISTS.'); done(); break; }
      for (let tries = 0; tries < 99; tries++) {
        const x = rand(WORLD_W), y = rand(WORLD_H);
        if (TERRAIN[terrainAt(x, y)].walk) {
          st.party.x = x; st.party.y = y;
          g.log('THE WORLD TWISTS...');
          break;
        }
      }
      done();
      break;
    }
    case 'downLevel': case 'upLevel': case 'teleportLevel': case 'exitDungeon': {
      if (!dungeon) { g.log('ONLY THE DEEP PLACES ANSWER.'); done(); break; }
      dungeon.spellMove(spell.effect);
      done();
      break;
    }
    case 'castCleric': {
      mode.ask('CLERIC SPELL (A-P)? ', (letter) => {
        const idx = letter.charCodeAt(0) - 65;
        if (!(idx >= 0 && idx <= 15)) { g.log('HUH?'); done(); return; }
        const spell2 = CLERIC_SPELLS[idx];
        g.log(`THE DIVINE ANSWERS: ${spell2.name}!`);
        runEffect(mode, caster, spell2, 'cleric', opts);
      });
      break;
    }
    default:
      g.log('NOTHING HAPPENS.');
      done();
  }
}
