// Prerenders tile art strings into offscreen canvases; draws by name+frame.
import { PALETTE } from './palette.js';
import { TILE_ART } from '../data/tiles.def.js';

export const TILE_SIZE = 16;

const rendered = new Map(); // name -> [canvas frame0, canvas frame1]

function renderFrame(rows) {
  const cv = document.createElement('canvas');
  cv.width = TILE_SIZE; cv.height = TILE_SIZE;
  const c = cv.getContext('2d');
  for (let y = 0; y < TILE_SIZE; y++) {
    const row = rows[y];
    for (let x = 0; x < TILE_SIZE; x++) {
      const ch = row[x];
      const idx = ch === '.' ? 0 : parseInt(ch, 16);
      c.fillStyle = PALETTE[idx];
      c.fillRect(x, y, 1, 1);
    }
  }
  return cv;
}

function hflip(cv) {
  const out = document.createElement('canvas');
  out.width = cv.width; out.height = cv.height;
  const c = out.getContext('2d');
  c.translate(cv.width, 0);
  c.scale(-1, 1);
  c.drawImage(cv, 0, 0);
  return out;
}

export function initTiles() {
  // first pass: direct art
  for (const [name, def] of Object.entries(TILE_ART)) {
    if (!def.frames) continue;
    const frames = def.frames.map(renderFrame);
    if (frames.length === 1) frames.push(frames[0]);
    rendered.set(name, frames);
  }
  // second pass: derived flips
  for (const [name, def] of Object.entries(TILE_ART)) {
    if (!def.hflip) continue;
    const src = rendered.get(def.hflip);
    rendered.set(name, src.map(hflip));
  }
}

export function drawTile(ctx, name, x, y, frame = 0) {
  const frames = rendered.get(name);
  if (!frames) {
    ctx.fillStyle = '#f0f';
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    return;
  }
  ctx.drawImage(frames[frame & 1], x, y);
}

export function hasTile(name) {
  return rendered.has(name);
}
