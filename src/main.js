// Boot + game loop + mode stack.
import { Screen } from './engine/screen.js';
import { initTiles } from './engine/tiles.js';
import { initInput } from './engine/input.js';
import { TitleMode } from './game/modes/title.js';
import { HelpMode } from './game/modes/help.js';

class Game {
  constructor(canvas) {
    this.screen = new Screen(canvas);
    this.state = null;   // set on new game / load
    this.modes = [];
    this.animFrame = 0;  // global 2-frame tile animation clock
    this.blink = false;  // cursor blink clock
  }

  get mode() { return this.modes[this.modes.length - 1]; }

  pushMode(m) { this.modes.push(m); m.enter?.(); }
  popMode()   { const m = this.modes.pop(); m.exit?.(); this.mode?.resume?.(); }
  replaceMode(m) { this.modes.pop()?.exit?.(); this.pushMode(m); }

  log(msg) { this.screen.log(msg); }

  onKey(key, raw) {
    // the sage's scroll opens from anywhere
    if (key === '?' && !(this.mode instanceof HelpMode)) {
      this.pushMode(new HelpMode(this));
      return;
    }
    this.mode?.onKey(key, raw);
  }

  run() {
    const step = (t) => {
      this.animFrame = Math.floor(t / 350) & 1;
      this.blink = Math.floor(t / 400) % 2 === 0;
      this.mode?.draw();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

const canvas = document.getElementById('screen');
const game = new Game(canvas);
window.game = game; // debug access

initTiles();
initInput((key, raw) => game.onKey(key, raw));
game.pushMode(new TitleMode(game));
game.run();
