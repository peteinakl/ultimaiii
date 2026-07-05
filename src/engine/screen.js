// Virtual 368x240 screen: 11x11 tile viewport, right party panel,
// bottom scrolling message console — the classic layout.
import { PALETTE } from './palette.js';
import { drawText } from './font.js';

export const SCREEN_W = 368;
export const SCREEN_H = 240;

// regions
export const VIEW = { x: 8, y: 8, tiles: 11, w: 176, h: 176 };
export const PANEL = { x: 192, y: 8, w: 168, h: 176 };
// 4 history lines plus a fixed prompt row keeps everything inside the border
export const CONSOLE = { x: 8, y: 192, w: 352, lines: 4 };

export class Screen {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.lines = [];       // console history (last N)
    this.inputEcho = null; // active prompt echo, drawn under the log
  }

  clear(color = 0) {
    this.ctx.fillStyle = PALETTE[color];
    this.ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }

  // plain outer border (title screens etc.)
  border() {
    const c = this.ctx;
    c.fillStyle = PALETTE[1];
    c.fillRect(0, 0, SCREEN_W, 2);
    c.fillRect(0, SCREEN_H - 2, SCREEN_W, 2);
    c.fillRect(0, 0, 2, SCREEN_H);
    c.fillRect(SCREEN_W - 2, 0, 2, SCREEN_H);
  }

  // classic in-game chrome: outer border + viewport box + console separator
  frame() {
    const c = this.ctx;
    this.border();
    c.fillStyle = PALETTE[1];
    c.fillRect(VIEW.x - 3, VIEW.y - 3, VIEW.w + 6, 1);
    c.fillRect(VIEW.x - 3, VIEW.y + VIEW.h + 2, VIEW.w + 6, 1);
    c.fillRect(VIEW.x - 3, VIEW.y - 3, 1, VIEW.h + 6);
    c.fillRect(VIEW.x + VIEW.w + 2, VIEW.y - 3, 1, VIEW.h + 6);
    c.fillRect(0, CONSOLE.y - 4, SCREEN_W, 1);
  }

  text(str, x, y, color = 1, scale = 1) {
    drawText(this.ctx, str, x, y, color, scale);
  }

  centerText(str, y, color = 1, scale = 1) {
    const w = String(str).length * 8 * scale;
    drawText(this.ctx, str, Math.floor((SCREEN_W - w) / 2), y, color, scale);
  }

  // ---- message console ----
  log(msg) {
    const width = Math.floor(CONSOLE.w / 8);
    for (const raw of String(msg).split('\n')) {
      let line = raw;
      while (line.length > width) {
        let cut = line.lastIndexOf(' ', width);
        if (cut <= 0) cut = width;
        this.lines.push(line.slice(0, cut));
        line = line.slice(cut).trimStart();
      }
      this.lines.push(line);
    }
    while (this.lines.length > CONSOLE.lines) this.lines.shift();
  }

  drawConsole(blink) {
    const n = this.lines.length;
    for (let i = 0; i < n; i++) {
      this.text(this.lines[i], CONSOLE.x, CONSOLE.y + i * 8, 1);
    }
    // the prompt/echo row lives on a fixed line below the history
    if (this.inputEcho !== null) {
      const cursor = blink ? '_' : ' ';
      this.text(this.inputEcho + cursor, CONSOLE.x, CONSOLE.y + CONSOLE.lines * 8, 7);
    }
  }
}
