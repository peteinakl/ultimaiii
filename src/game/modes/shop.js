// All merchant interactions: arms, food, drink, healing, tools, horses,
// the Oracle's costly wisdom, and Lord British's audiences.
import { WEAPONS, ARMORS, TOOLS, canWield, canWear } from '../../data/items.js';
import { maxMp } from '../../data/classes.js';
import { randInt, rand } from '../../engine/rng.js';

const RUMORS = [
  'THE WHIRLPOOL DRAGS SHIPS DOWN... YET SOME RETURN FROM A LOST LAND.',
  'AMBROSIA HOLDS FOUR SHRINES. GOLD OFFERED THERE STRENGTHENS THE SOUL.',
  'SEARCH THE SHRINES OF TRUTH FOR THE CARDS OF LOVE, SOL, MOONS AND DEATH.',
  'THE MARKS ARE BRANDED BY GLOWING RODS DEEP IN THE DUNGEONS.',
  'ONLY THE MARK OF THE SNAKE AND A HOLY WORD MOVE THE GREAT SERPENT.',
  'DIG ON THE ISLE NEAR FAWN FOR WEAPONS BEYOND MORTAL CRAFT.',
  'DIG EAST OF GREY FOR ARMOUR NO SMITH COULD FORGE.',
  'AT THE DARK OF BOTH MOONS, THE TOWN OF DAWN RISES IN THE GREAT FOREST.',
  'THE TIME LORD BIDES BELOW THE DUNGEON OF TIME. MOONGATES LEAD THERE.',
  'EXOTIC ARMS ALONE BITE THE FLESH OF EXODUS GUARDIANS.',
];

const ORACLE_HINTS = [
  'THE SERPENT YIELDS TO THE WORD LEARNED IN PRAYER AT YEW.',
  'FOUR MARKS: KINGS, FIRE, FORCE, SNAKE. SEEK THEM IN THE DEPTHS.',
  'THE MARK OF KINGS UNLOCKS THY GREATER DESTINY WITH THE CROWN.',
  'THE WHIRLPOOL IS A DOOR. AMBROSIA LIES BEYOND.',
  'OFFER GOLD AT AMBROSIAN SHRINES; SEARCH THEM FOR THE CARDS.',
  'THE TIME LORD KNOWS THE ORDER: SEEK HIM BELOW THE DUNGEON OF TIME.',
  'EXOTIC WEAPONS SLEEP UNDER AN ISLE NEAR FAWN. DIG!',
  'EXOTIC ARMOUR SLEEPS UNDER AN ISLE EAST OF GREY. DIG!',
  'AT CASTLE EXODUS, INSERT THE CARDS: LOVE, SOL, MOONS, DEATH.',
  'ONLY FIRE AND FORCE MARKS LET THEE WALK THE FINAL HALLS.',
];

export class ShopMode {
  constructor(game, type, name, townId) {
    this.game = game;
    this.type = type;
    this.name = name;
    this.townId = townId;
    this.state = 'menu';
    this.pending = {};
  }

  get members() { return this.game.state.party.members; }

  enter() {
    const greet = {
      weapons: 'WELCOME TO THE WEAPONRY!',
      armor: 'FINEST ARMOUR IN SOSARIA!',
      grocer: 'FOOD FOR THE ROAD?',
      pub: 'WHAT WILL YE HAVE?',
      healer: 'ENTER, THE HURT AND THE HALT.',
      guild: 'PSST... TOOLS OF THE TRADE.',
      stable: 'FINE STEEDS FOR SALE!',
      oracle: 'I SEE ALL... FOR 450 GOLD A GLIMPSE.',
      lordbritish: 'WELCOME, BRAVE ADVENTURERS!',
    };
    this.game.log(`${this.name}: ${greet[this.type] || 'WELCOME.'}`);
  }

  stock() {
    if (this.type === 'weapons') {
      const dawn = this.townId === 'dawn';
      return Object.entries(WEAPONS).filter(([id, w]) =>
        id !== 'hands' && !w.quest && (dawn ? true : !w.dawn));
    }
    if (this.type === 'armor') {
      const dawn = this.townId === 'dawn';
      const magic = ['chain2', 'plate2'];
      return Object.entries(ARMORS).filter(([id, a]) =>
        id !== 'skin' && !a.quest && (dawn ? true : !magic.includes(id)));
    }
    if (this.type === 'guild') return Object.entries(TOOLS);
    return [];
  }

  // ---------- drawing ----------
  draw() {
    const s = this.game.screen;
    s.clear();
    s.border();
    s.centerText(this.name, 10, 3);

    let y = 26;
    if (this.type === 'weapons' || this.type === 'armor' || this.type === 'guild') {
      const items = this.stock();
      items.forEach(([id, it], i) => {
        const letter = String.fromCharCode(65 + i);
        s.text(`${letter}) ${it.name.padEnd(10)} ${String(it.price).padStart(5)} GP`, 40, y, 1);
        y += 9;
      });
      y += 6;
      s.text('PICK A LETTER, OR ESC TO LEAVE', 40, y, 11);
    } else if (this.type === 'grocer') {
      s.text('FOOD, 10 GOLD FOR 10 PORTIONS.', 40, y, 1); y += 12;
      s.text('B)UY 10  ESC) LEAVE', 40, y, 11);
    } else if (this.type === 'pub') {
      s.text('ALE, 2 GP A MUG.', 40, y, 1); y += 10;
      s.text('TIP THE KEEP AND EARS OPEN UP...', 40, y, 1); y += 12;
      s.text('B)UY A ROUND  T)IP 25 GP  ESC) LEAVE', 40, y, 11);
    } else if (this.type === 'healer') {
      s.text('A) CURE POISON      100 GP', 40, y, 1); y += 9;
      s.text('B) HEAL WOUNDS      200 GP', 40, y, 1); y += 9;
      s.text('C) RAISE THE DEAD   400 GP', 40, y, 1); y += 9;
      s.text('D) RECALL FROM ASH  800 GP', 40, y, 1); y += 12;
      s.text('PICK, OR ESC TO LEAVE', 40, y, 11);
    } else if (this.type === 'stable') {
      s.text('A STOUT HORSE: 800 GP.', 40, y, 1); y += 12;
      s.text('B)UY  ESC) LEAVE', 40, y, 11);
    } else if (this.type === 'oracle') {
      s.text('450 GOLD PER VISION.', 40, y, 1); y += 12;
      s.text('B)UY A VISION  ESC) LEAVE', 40, y, 11);
    } else if (this.type === 'lordbritish') {
      s.text('LORD BRITISH RAISES THE WORTHY.', 40, y, 1); y += 12;
      s.text('R)EPORT FOR ADVANCEMENT  ESC) LEAVE', 40, y, 11);
    }

    // party gold footer
    let fy = 150;
    this.members.forEach((m, i) => {
      s.text(`${i + 1}) ${m.name.slice(0, 10).padEnd(10)} ${String(m.gold).padStart(5)} GP  LV${m.level} XP${m.xp}`, 40, fy, 12);
      fy += 9;
    });
    if (this.prompted) s.text(this.prompted, 40, 200, 7);
    s.drawConsole(this.game.blink);
  }

  // ---------- logic ----------
  onKey(key) {
    const g = this.game;
    if (key === 'ESC') { g.popMode(); g.log('COME AGAIN!'); return; }

    if (this.state === 'pickBuyer') {
      const i = parseInt(key, 10) - 1;
      this.state = 'menu';
      this.prompted = null;
      if (!(i >= 0 && i < this.members.length)) { g.log('NONE SUCH!'); return; }
      this.pending.buyer = this.members[i];
      this.completePurchase();
      return;
    }

    switch (this.type) {
      case 'weapons': case 'armor': case 'guild': {
        const items = this.stock();
        const idx = key.charCodeAt(0) - 65;
        if (idx >= 0 && idx < items.length) {
          this.pending.item = items[idx];
          this.state = 'pickBuyer';
          this.prompted = 'WHO PAYS (1-4)?';
        }
        break;
      }
      case 'grocer':
        if (key === 'B') { this.pending.item = ['food', { name: 'FOOD', price: 10 }]; this.state = 'pickBuyer'; this.prompted = 'WHO PAYS (1-4)?'; }
        break;
      case 'pub':
        if (key === 'B') { this.pending.item = ['ale', { name: 'ALE', price: 2 }]; this.state = 'pickBuyer'; this.prompted = 'WHO PAYS (1-4)?'; }
        if (key === 'T') { this.pending.item = ['tip', { name: 'TIP', price: 25 }]; this.state = 'pickBuyer'; this.prompted = 'WHO PAYS (1-4)?'; }
        break;
      case 'healer':
        if (['A', 'B', 'C', 'D'].includes(key)) {
          const svc = { A: ['cure', 100], B: ['heal', 200], C: ['raise', 400], D: ['recall', 800] }[key];
          this.pending.item = [svc[0], { name: svc[0].toUpperCase(), price: svc[1] }];
          this.state = 'pickBuyer';
          this.prompted = 'FOR WHOM (1-4)? (THEY PAY)';
        }
        break;
      case 'stable':
        if (key === 'B') { this.pending.item = ['horse', { name: 'HORSE', price: 800 }]; this.state = 'pickBuyer'; this.prompted = 'WHO PAYS (1-4)?'; }
        break;
      case 'oracle':
        if (key === 'B') { this.pending.item = ['vision', { name: 'VISION', price: 450 }]; this.state = 'pickBuyer'; this.prompted = 'WHO PAYS (1-4)?'; }
        break;
      case 'lordbritish':
        if (key === 'R') this.royalAudience();
        break;
    }
  }

  completePurchase() {
    const g = this.game;
    const [id, it] = this.pending.item;
    const ch = this.pending.buyer;
    if (ch.gold < it.price) { g.log('NOT ENOUGH GOLD!'); return; }

    // healer services operate even on the fallen
    if (this.type === 'healer') {
      if (id === 'cure') {
        if (ch.status !== 'P') { g.log('NO POISON AILS THEM.'); return; }
        ch.gold -= it.price; ch.status = 'G'; g.log('THE POISON IS DRAWN OUT.');
      } else if (id === 'heal') {
        ch.gold -= it.price; ch.hp = ch.maxhp; g.log('WOUNDS CLOSE. FLESH MENDS.');
      } else if (id === 'raise') {
        if (ch.status !== 'D') { g.log('THEY YET LIVE!'); return; }
        ch.gold -= it.price; ch.status = 'G'; ch.hp = Math.floor(ch.maxhp / 2); g.log('BREATH RETURNS!');
      } else if (id === 'recall') {
        if (ch.status !== 'A') { g.log('THEY ARE NOT ASHES.'); return; }
        ch.gold -= it.price; ch.status = 'G'; ch.hp = Math.floor(ch.maxhp / 4); g.log('FROM ASH, LIFE!');
      }
      return;
    }

    switch (id) {
      case 'food':
        ch.gold -= it.price; ch.food += 10; g.log('10 PORTIONS BOUGHT.');
        break;
      case 'ale':
        ch.gold -= it.price; g.log('A FROTHY MUG. TASTY.');
        break;
      case 'tip': {
        ch.gold -= it.price;
        g.log(`KEEP: ${RUMORS[rand(RUMORS.length)]}`);
        break;
      }
      case 'horse':
        if (this.game.state.party.transport !== 'foot') { g.log('THOU HAST A MOUNT ALREADY!'); return; }
        ch.gold -= it.price;
        this.game.state.party.transport = 'horse';
        g.log('A FINE STEED! (X TO DISMOUNT OUTSIDE)');
        break;
      case 'vision': {
        ch.gold -= it.price;
        const st = this.game.state;
        st.flags.oracleHint = (st.flags.oracleHint || 0) % ORACLE_HINTS.length;
        g.log(`RADRION: ${ORACLE_HINTS[st.flags.oracleHint]}`);
        st.flags.oracleHint++;
        break;
      }
      case 'torches':
        ch.gold -= it.price; this.game.state.party.tools.torches += 5; g.log('5 TORCHES.');
        break;
      case 'keys':
        ch.gold -= it.price; this.game.state.party.tools.keys += 1; g.log('A MAGIC KEY.');
        break;
      case 'gems':
        ch.gold -= it.price; this.game.state.party.tools.gems += 1; g.log('A SEEING GEM.');
        break;
      case 'powders':
        ch.gold -= it.price; this.game.state.party.tools.powders += 1; g.log('TIME-SAND POWDER.');
        break;
      default: {
        // weapon or armor
        const isWeapon = this.type === 'weapons';
        if (isWeapon && !canWield(ch, id)) { g.log(`${ch.name} CANNOT WIELD IT!`); return; }
        if (!isWeapon && !canWear(ch, id)) { g.log(`${ch.name} CANNOT WEAR IT!`); return; }
        ch.gold -= it.price;
        const inv = isWeapon ? ch.weapons : ch.armors;
        inv[id] = (inv[id] || 0) + 1;
        g.log(`${it.name} BOUGHT. R)EADY OR W)EAR IT ANON.`);
      }
    }
  }

  royalAudience() {
    const g = this.game;
    let any = false;
    for (const ch of this.members) {
      if (ch.status === 'D' || ch.status === 'A') continue;
      const needed = ch.level * 100;
      if (ch.xp >= needed && ch.level < 25) {
        if (ch.level >= 5 && !ch.marks.kings) {
          g.log(`${ch.name}: "RETURN WITH THE MARK OF KINGS."`);
          continue;
        }
        ch.level++;
        ch.maxhp = ch.level * 100 + 50;
        ch.hp = ch.maxhp;
        g.log(`${ch.name} RISES TO LEVEL ${ch.level}!`);
        any = true;
      }
    }
    if (!any) g.log('"GO FORTH AND EARN MORE EXPERIENCE!"');
  }
}
