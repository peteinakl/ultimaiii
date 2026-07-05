// The victory: Exodus is no more.
import { SCREEN_W } from '../../engine/screen.js';
import { drawTile, TILE_SIZE } from '../../engine/tiles.js';
import { clearSave } from '../../engine/save.js';

export class EndingMode {
  constructor(game) {
    this.game = game;
    this.at = Date.now();
  }

  enter() {
    clearSave();
  }

  draw() {
    const s = this.game.screen;
    const g = this.game;
    s.clear();
    s.border();

    const flicker = g.animFrame ? 2 : 7;
    s.centerText('EXODUS IS DESTROYED!', 30, flicker, 2);
    s.centerText('THE MACHINE SHRIEKS, BUCKLES, AND DIES.', 66, 1);
    s.centerText('FIRE RAINS UPON THE ISLE AS THE', 78, 1);
    s.centerText('CASTLE CRUMBLES INTO THE SEA.', 90, 1);

    s.centerText('SOSARIA IS FREE!', 112, 5, 2);

    const ms = g.state?.party?.members || [];
    let y = 146;
    for (const m of ms) {
      s.centerText(`${m.name} - LEVEL ${m.level} - ${m.xp} EXP`, y, 3);
      y += 10;
    }
    s.centerText(`THE QUEST TOOK ${g.state?.moves ?? '?'} MOVES.`, y + 6, 12);

    const strip = ['player', 'fig_fighter', 'fig_cleric', 'fig_wizard', 'fig_thief'];
    const x0 = Math.floor((SCREEN_W - strip.length * TILE_SIZE) / 2);
    strip.forEach((t, i) => drawTile(s.ctx, t, x0 + i * TILE_SIZE, 196, g.animFrame));

    s.centerText('AN ULTIMA III TRIBUTE - THANKS FOR PLAYING', 224, 11);
  }

  onKey() {
    import('./title.js').then(({ TitleMode }) => {
      this.game.state = null;
      this.game.replaceMode(new TitleMode(this.game));
    });
  }
}
