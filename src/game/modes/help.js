// The sage's scroll: every key, plus counsel for the quest. Opened with ? anywhere.
import { SCREEN_W } from '../../engine/screen.js';

const PAGE_KEYS = [
  ['A', 'ATTACK'],
  ['B', 'BOARD SHIP (WALK)'],
  ['C', 'CAST A SPELL'],
  ['D', 'DESCEND LADDER'],
  ['E', 'ENTER A PLACE'],
  ['F', 'FIRE CANNONS'],
  ['G', 'GET A CHEST'],
  ['I', 'IGNITE A TORCH'],
  ['J', 'JOIN GOLD TO ONE'],
  ['K', 'KLIMB A LADDER'],
  ['M', 'MODIFY ORDER'],
  ['N', 'NEGATE TIME'],
  ['O', 'OTHER: TYPE WORD'],
  ['P', 'PEER AT A GEM'],
  ['Q', 'QUIT + SAVE'],
  ['R', 'READY A WEAPON'],
  ['S', 'STEAL AT COUNTER'],
  ['T', 'TALK AND SHOP'],
  ['U', 'UNLOCK (KEY)'],
  ['V', 'VOLUME ON/OFF'],
  ['W', 'WEAR ARMOUR'],
  ['X', 'EXIT SHIP/HORSE'],
  ['Y', 'YELL A WORD'],
  ['Z', 'ZTATS SHEET'],
];

const PAGE_COUNSEL = [
  ['', 'O)THER COMMANDS ARE TYPED, THEN ENTER:'],
  ['PRAY', 'AT THE CIRCLE OF LIGHT IN YEW'],
  ['BRIBE', 'A GUARD WHOSE PALM ITCHES'],
  ['DIG', 'WHERE EXOTIC ARMS LIE BURIED'],
  ['SEARCH', 'AT THE SHRINES OF AMBROSIA'],
  ['OFFER', 'GOLD AT A SHRINE FOR STATS'],
  ['INSERT', 'CARDS INTO THE FINAL MACHINE'],
  ['', ''],
  ['', 'COUNSEL FOR THE QUEST:'],
  ['', 'FORM FOUR ADVENTURERS AT THE TITLE.'],
  ['', 'LORD BRITISH RAISES LEVELS; PAST FIVE'],
  ['', ' ONLY WITH THE MARK OF KINGS.'],
  ['', 'CARRY TORCHES BEFORE BRAVING DUNGEONS.'],
  ['', 'GLOWING RODS BELOW BRAND THE MARKS.'],
  ['', 'DAWN RISES WHEN BOTH MOONS ARE DARK.'],
  ['', 'PIRATES CAN BE PARTED FROM THEIR SHIPS.'],
  ['', 'THE WHIRLPOOL IS A DOOR, NOT A GRAVE.'],
  ['', 'TOWNSFOLK KNOW MORE THAN THEY LET ON.'],
];

export class HelpMode {
  constructor(game) {
    this.game = game;
    this.page = 0;
  }

  draw() {
    const s = this.game.screen;
    s.clear();
    s.border();
    if (this.page === 0) {
      s.centerText('THE KEYS OF SOSARIA', 10, 3);
      s.text('ARROWS', 16, 26, 7);
      s.text('MOVE (TURN IN DUNGEONS)', 72, 26, 1);
      s.text('SPACE', 16, 36, 7);
      s.text('PASS A TURN', 72, 36, 1);
      // A-Z in two tight columns
      const half = Math.ceil(PAGE_KEYS.length / 2);
      PAGE_KEYS.forEach(([k, desc], i) => {
        const col = i < half ? 0 : 1;
        const row = i % half;
        const x = 16 + col * 180;
        const y = 52 + row * 13;
        s.text(k, x, y, 7);
        s.text(desc, x + 16, y, 1);
      });
    } else {
      s.centerText('WORDS AND WISDOM', 10, 3);
      PAGE_COUNSEL.forEach(([k, desc], i) => {
        const y = 28 + i * 10;
        if (k) {
          s.text(k.padStart(6), 16, y, 7);
          s.text(desc, 76, y, 1);
        } else {
          s.text(desc, 16, y, 12);
        }
      });
    }
    s.centerText(`PAGE ${this.page + 1}/2 - SPACE FLIPS, ESC OR ? RETURNS`, 224, 11);
  }

  onKey(key) {
    if (key === 'SPACE' || key === 'LEFT' || key === 'RIGHT') {
      this.page = 1 - this.page;
    } else if (key === 'ESC' || key === '?' || key === 'ENTER') {
      this.game.popMode();
    }
  }
}
