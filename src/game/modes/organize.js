// Party organization: register, create, form, disperse, terminate.
import { RACES } from '../../data/races.js';
import { CLASSES } from '../../data/classes.js';
import { loadRegister, saveRegister, disperseParty } from '../roster.js';
import { loadGame } from '../../engine/save.js';
import { CreateMode } from './create.js';

export class OrganizeMode {
  constructor(game) {
    this.game = game;
    this.reg = loadRegister();
    this.view = 'menu'; // menu | register | form | terminate
    this.cursor = 0;
    this.picked = [];
  }

  resume() { /* returning from CreateMode: register already updated */ }

  charLine(ch, i) {
    const flag = this.reg.party.includes(i) ? '◆' : ' ';
    const s = ch.sex[0];
    const r = RACES[ch.race].name[0];
    const c = CLASSES[ch.cls].key;
    return `${String(i + 1).padStart(2)}${flag}${s}${r}${c}${ch.status} ${ch.name}`;
  }

  draw() {
    const s = this.game.screen;
    s.clear();
    s.border();

    if (this.view === 'menu') {
      s.centerText('ORGANIZE A PARTY', 24, 3);
      const items = [
        'E) EXAMINE THE REGISTER',
        'C) CREATE A CHARACTER',
        'F) FORM A PARTY',
        'D) DISPERSE THE PARTY',
        'T) TERMINATE A CHARACTER',
        'M) MAIN MENU',
      ];
      items.forEach((t, i) => s.centerText(t, 70 + i * 14, 1));
      const formed = this.reg.party.length;
      s.centerText(formed ? `PARTY OF ${formed} STANDS READY` : 'NO PARTY IS FORMED', 180, formed ? 5 : 11);
      s.centerText('UP TO FOUR MAY MARCH TOGETHER.', 196, 11);
      s.centerText('CREATE SEVERAL, THEN F)ORM THY BAND.', 206, 11);
      if (this.notice) s.centerText(this.notice, 166, 10);
      return;
    }

    if (this.view === 'register' || this.view === 'terminate' || this.view === 'form') {
      const titles = { register: 'THE REGISTER', terminate: 'TERMINATE WHOM?', form: 'FORM A PARTY (SPACE PICKS, ENTER SEALS)' };
      s.centerText(titles[this.view], 14, 3);
      if (this.reg.chars.length === 0) {
        s.centerText('THE REGISTER IS EMPTY', 100, 11);
      }
      this.reg.chars.forEach((ch, i) => {
        const y = 30 + i * 9;
        const sel = (this.view !== 'register') && i === this.cursor;
        const pickPos = this.view === 'form' ? this.picked.indexOf(i) : -1;
        const marker = pickPos >= 0 ? String(pickPos + 1) : ' ';
        s.text(`${sel ? '>' : ' '}${marker}${this.charLine(ch, i)}`, 24, y, sel ? 7 : pickPos >= 0 ? 5 : 1);
      });
      if (this.view === 'form') {
        s.text(`PICKED: ${this.picked.length}/4`, 260, 30, 5);
      }
      s.centerText('ESC) BACK', 224, 11);
    }
  }

  onKey(key) {
    const g = this.game;
    if (key === 'ESC') {
      if (this.view === 'menu') g.popMode();
      else { this.view = 'menu'; this.picked = []; }
      return;
    }
    this.notice = null;
    if (this.view === 'menu') {
      switch (key) {
        case 'E': this.view = 'register'; break;
        case 'C':
          if (this.reg.chars.length >= 20) {
            this.notice = 'THE REGISTER IS FULL! T)ERMINATE SOMEONE.';
            break;
          }
          g.pushMode(new CreateMode(g, this.reg));
          break;
        case 'F': this.view = 'form'; this.cursor = 0; this.picked = []; break;
        case 'D': {
          const save = loadGame();
          disperseParty(this.reg, save?.party?.members);
          break;
        }
        case 'T': this.view = 'terminate'; this.cursor = 0; break;
        case 'M': g.popMode(); break;
      }
      return;
    }
    const n = this.reg.chars.length;
    if (n > 0 && (this.view === 'form' || this.view === 'terminate')) {
      if (key === 'UP') this.cursor = (this.cursor + n - 1) % n;
      if (key === 'DOWN') this.cursor = (this.cursor + 1) % n;
    }
    if (this.view === 'form') {
      if (key === 'SPACE') {
        const i = this.cursor;
        const at = this.picked.indexOf(i);
        if (at >= 0) this.picked.splice(at, 1);
        else if (this.picked.length < 4 && this.reg.chars[i].status !== 'D' && this.reg.chars[i].status !== 'A') {
          this.picked.push(i);
        }
      } else if (key === 'ENTER' && this.picked.length > 0) {
        // sealing a new band dissolves the old one, banking its progress first
        const save = loadGame();
        disperseParty(this.reg, save?.party?.members);
        this.reg.party = [...this.picked];
        saveRegister(this.reg);
        this.picked = [];
        this.view = 'menu';
      }
    } else if (this.view === 'terminate') {
      if (key === 'ENTER' && n > 0) {
        const i = this.cursor;
        if (!this.reg.party.includes(i)) {
          this.reg.chars.splice(i, 1);
          this.reg.party = this.reg.party.map(p => (p > i ? p - 1 : p));
          saveRegister(this.reg);
          this.cursor = Math.max(0, this.cursor - 1);
        }
      }
    }
  }
}
