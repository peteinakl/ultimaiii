// Title screen: big EXODUS logo over an animated tile strip, plus menu.
import { SCREEN_W } from '../../engine/screen.js';
import { drawTile, TILE_SIZE } from '../../engine/tiles.js';
import { hasSave, loadGame, clearSave } from '../../engine/save.js';
import { newGameState } from '../state.js';
import { loadRegister, partyMembers } from '../roster.js';
import { OverworldMode } from './overworld.js';
import { OrganizeMode } from './organize.js';

export class TitleMode {
  constructor(game) {
    this.game = game;
    this.notice = null;
  }

  enter() {
    this.game.screen.lines = [];
  }

  resume() { this.notice = null; this.soloWarned = false; }

  draw() {
    const s = this.game.screen;
    const g = this.game;
    s.clear();
    s.border();

    s.centerText('E X O D U S', 40, 1, 3);
    s.centerText('AN ULTIMA III TRIBUTE', 78, 3);

    // animated terrain strip
    const strip = ['water', 'grass', 'brush', 'forest', 'mountain', 'lava',
                   'town', 'castle', 'dungeon', 'moongate', 'whirlpool',
                   'serpent', 'ship_w', 'horse_e', 'player', 'chest'];
    const y = 100;
    const x0 = Math.floor((SCREEN_W - strip.length * TILE_SIZE) / 2);
    strip.forEach((t, i) => drawTile(s.ctx, t, x0 + i * TILE_SIZE, y, g.animFrame));

    s.centerText('O) ORGANIZE A PARTY', 136, 7);
    s.centerText('J) JOURNEY ONWARD', 148, 7);
    if (hasSave()) {
      s.centerText('C) CONTINUE THY QUEST', 160, 7);
      s.centerText('X) FORGET THE OLD SAVE', 172, 11);
    }
    if (this.notice) {
      this.notice.split('\n').forEach((line, i) => s.centerText(line, 188 + i * 10, 10));
    }
    s.centerText('?) KEYS & COUNSEL', 208, 12);
    s.centerText('A TRIBUTE BUILT FROM SCRATCH. 1983 FOREVER.', 222, 11);
  }

  onKey(key) {
    const g = this.game;
    if (key === 'O') {
      g.pushMode(new OrganizeMode(g));
    } else if (key === 'J') {
      const reg = loadRegister();
      if (reg.party.length === 0) {
        this.notice = 'FIRST ORGANIZE A PARTY, STRANGER!';
        return;
      }
      // going out short-handed is legal but rarely wise — ask twice
      if (reg.party.length < 4 && !this.soloWarned) {
        this.soloWarned = true;
        this.notice = `ONLY ${reg.party.length} STAND READY!\nJ AGAIN TO GO - O TO ADD MORE`;
        return;
      }
      g.state = newGameState(partyMembers(reg));
      g.replaceMode(new OverworldMode(g));
    } else if (key === 'C' && hasSave()) {
      const loaded = loadGame();
      if (loaded) {
        g.state = loaded;
        g.replaceMode(new OverworldMode(g));
      }
    } else if (key === 'X' && hasSave()) {
      clearSave();
      this.notice = 'THE OLD SAVE FADES AWAY.';
    }
  }
}
