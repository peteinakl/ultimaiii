// Z-stats: full character sheet, one member at a time.
import { RACES } from '../../data/races.js';
import { CLASSES, maxMp } from '../../data/classes.js';
import { WEAPONS, ARMORS } from '../../data/items.js';

export class ZtatsMode {
  constructor(game, index = 0) {
    this.game = game;
    this.index = index;
  }

  get members() { return this.game.state.party.members; }

  draw() {
    const s = this.game.screen;
    const ch = this.members[this.index];
    s.clear();
    s.border();
    if (!ch) { s.centerText('NO SUCH ADVENTURER', 100, 11); return; }

    s.centerText(ch.name, 14, 3);
    s.centerText(`${ch.sex} ${RACES[ch.race].name} ${CLASSES[ch.cls].name}  [${ch.status}]`, 26, 12);

    let y = 46;
    const col1 = 32, col2 = 200;
    s.text(`STR ${String(ch.str).padStart(2)}`, col1, y, 1);
    s.text(`LEVEL ${ch.level}`, col2, y, 1); y += 10;
    s.text(`DEX ${String(ch.dex).padStart(2)}`, col1, y, 1);
    s.text(`EXP   ${ch.xp}`, col2, y, 1); y += 10;
    s.text(`INT ${String(ch.int).padStart(2)}`, col1, y, 1);
    s.text(`HP    ${ch.hp}/${ch.maxhp}`, col2, y, 1); y += 10;
    s.text(`WIS ${String(ch.wis).padStart(2)}`, col1, y, 1);
    s.text(`MP    ${ch.mp}/${maxMp(ch)}`, col2, y, 1); y += 14;
    s.text(`FOOD  ${ch.food}`, col1, y, 7);
    s.text(`GOLD  ${ch.gold}`, col2, y, 7); y += 16;

    s.text('ARMS:', col1, y, 3); y += 10;
    for (const [id, n] of Object.entries(ch.weapons)) {
      if (n <= 0) continue;
      const eq = ch.weapon === id ? '=' : ' ';
      s.text(`${eq}${WEAPONS[id].name} x${n}`, col1 + 8, y, 1); y += 9;
    }
    for (const [id, n] of Object.entries(ch.armors)) {
      if (n <= 0) continue;
      const eq = ch.armor === id ? '=' : ' ';
      s.text(`${eq}${ARMORS[id].name} x${n}`, col1 + 8, y, 1); y += 9;
    }

    let y2 = y + 6;
    const marks = Object.keys(ch.marks).filter(m => ch.marks[m]);
    const cards = Object.keys(ch.cards).filter(c => ch.cards[c]);
    if (marks.length) { s.text(`MARKS: ${marks.join(' ').toUpperCase()}`, col1, y2, 5); y2 += 10; }
    if (cards.length) { s.text(`CARDS: ${cards.join(' ').toUpperCase()}`, col1, y2, 5); y2 += 10; }

    const t = this.game.state.party.tools;
    s.text(`TORCH ${t.torches}  KEY ${t.keys}  GEM ${t.gems}  PWDR ${t.powders}`, 32, 206, 12);
    s.centerText('LEFT/RIGHT) OTHERS  ESC) DONE', 224, 11);
  }

  onKey(key) {
    const n = this.members.length;
    if (key === 'LEFT') this.index = (this.index + n - 1) % n;
    else if (key === 'RIGHT') this.index = (this.index + 1) % n;
    else if (key === 'ESC' || key === 'ENTER' || key === 'SPACE' || key === 'Z') this.game.popMode();
  }
}
