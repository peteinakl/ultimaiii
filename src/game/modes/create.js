// Character creation: name -> sex -> race -> class -> allocate 50 points.
import { RACES, raceByKey } from '../../data/races.js';
import { CLASSES, classByKey } from '../../data/classes.js';
import { newCharacter, saveRegister, MAX_ROSTER } from '../roster.js';

const STATS = ['str', 'dex', 'int', 'wis'];
const STAT_NAMES = { str: 'STRENGTH', dex: 'DEXTERITY', int: 'INTELLIGENCE', wis: 'WISDOM' };

export class CreateMode {
  constructor(game, register) {
    this.game = game;
    this.reg = register;
    this.step = 'name';
    this.name = '';
    this.sex = null;
    this.race = null;
    this.cls = null;
    this.alloc = { str: 5, dex: 5, int: 5, wis: 5 };
    this.cursor = 0;
  }

  get pointsLeft() {
    return 50 - STATS.reduce((s, k) => s + this.alloc[k], 0);
  }

  draw() {
    const s = this.game.screen;
    s.clear();
    s.border();
    s.centerText('CREATE A CHARACTER', 12, 3);

    let y = 36;
    s.text(`NAME: ${this.name}${this.step === 'name' && this.game.blink ? '_' : ''}`, 24, y, 1); y += 14;
    if (this.step !== 'name') {
      s.text(`SEX:  ${this.sex ?? ''}`, 24, y, 1);
    }
    y += 14;
    if (this.step === 'sex') s.text('M)ALE, F)EMALE, O)THER?', 40, y, 7);

    if (this.race) s.text(`RACE: ${RACES[this.race].name}`, 24, y - 14, 1);
    if (this.step === 'race') {
      s.text('CHOOSE THY RACE:', 40, y, 7); y += 10;
      for (const id of Object.keys(RACES)) {
        const r = RACES[id];
        s.text(`${r.key}) ${r.name}`, 48, y, 12); y += 9;
      }
    }
    if (this.cls) s.text(`TYPE: ${CLASSES[this.cls].name}`, 24, y - 14, 1);
    if (this.step === 'cls') {
      s.text('CHOOSE THY PROFESSION:', 40, y, 7); y += 10;
      const ids = Object.keys(CLASSES);
      ids.forEach((id, i) => {
        const c = CLASSES[id];
        const col = i % 2, row = Math.floor(i / 2);
        s.text(`${c.key}) ${c.name}`, 48 + col * 140, y + row * 9, 12);
      });
      y += Math.ceil(ids.length / 2) * 9;
    }

    if (this.step === 'stats') {
      y = 92;
      s.text('DIVIDE 50 POINTS (5..25 EACH):', 24, y, 7); y += 14;
      const caps = RACES[this.race].max;
      STATS.forEach((k, i) => {
        const sel = i === this.cursor;
        s.text(`${sel ? '>' : ' '} ${STAT_NAMES[k].padEnd(13)} ${String(this.alloc[k]).padStart(2)}  (MAX ${caps[k]})`,
          24, y, sel ? 7 : 12);
        y += 10;
      });
      y += 6;
      s.text(`POINTS LEFT: ${this.pointsLeft}`, 24, y, this.pointsLeft === 0 ? 5 : 2); y += 12;
      s.text(this.pointsLeft === 0
        ? 'ENTER) SEAL THY FATE'
        : 'ARROWS ADJUST - SPEND ALL, THEN ENTER', 24, y, this.pointsLeft === 0 ? 5 : 11);
    }

    if (this.notice) s.centerText(this.notice, 204, 10);
    s.centerText('ESC) ABANDON', 220, 11);
  }

  onKey(key, raw) {
    this.notice = null;
    if (key === 'ESC') { this.game.popMode(); return; }
    switch (this.step) {
      case 'name': this.keyName(key, raw); break;
      case 'sex':  this.keySex(key); break;
      case 'race': this.keyRace(key); break;
      case 'cls':  this.keyCls(key); break;
      case 'stats': this.keyStats(key); break;
    }
  }

  keyName(key, raw) {
    if (key === 'ENTER') {
      if (this.name.length > 0) this.step = 'sex';
    } else if (key === 'BACK') {
      this.name = this.name.slice(0, -1);
    } else if (/^[A-Z0-9]$/.test(key) && this.name.length < 13) {
      this.name += key;
    } else if (key === 'SPACE' && this.name.length > 0 && this.name.length < 13) {
      this.name += ' ';
    }
  }

  keySex(key) {
    if (['M', 'F', 'O'].includes(key)) { this.sex = key; this.step = 'race'; }
  }

  keyRace(key) {
    const id = raceByKey(key);
    if (id) { this.race = id; this.step = 'cls'; }
  }

  keyCls(key) {
    const id = classByKey(key);
    if (id) { this.cls = id; this.step = 'stats'; }
  }

  keyStats(key) {
    const k = STATS[this.cursor];
    const caps = RACES[this.race].max;
    if (key === 'UP') this.cursor = (this.cursor + 3) % 4;
    else if (key === 'DOWN') this.cursor = (this.cursor + 1) % 4;
    else if (key === 'RIGHT' || key === '+') {
      if (this.pointsLeft > 0 && this.alloc[k] < Math.min(25, caps[k])) this.alloc[k]++;
    } else if (key === 'LEFT' || key === '-') {
      if (this.alloc[k] > 5) this.alloc[k]--;
    } else if (key === 'ENTER') {
      if (this.pointsLeft > 0) {
        this.notice = `SPEND ALL THY POINTS! ${this.pointsLeft} REMAIN.`;
        return;
      }
      if (this.reg.chars.length >= MAX_ROSTER) {
        this.notice = 'THE REGISTER IS FULL! T)ERMINATE SOMEONE FIRST.';
        return;
      }
      const ch = newCharacter({
        name: this.name, sex: this.sex, race: this.race, cls: this.cls,
        ...this.alloc,
      });
      this.reg.chars.push(ch);
      saveRegister(this.reg);
      this.game.popMode();
    }
  }
}
