// The deep places: first-person corridors, torchlight, braziers and ladders.
import { VIEW, PANEL } from '../../engine/screen.js';
import { PALETTE } from '../../engine/palette.js';
import { rand, randInt, chance, pick } from '../../engine/rng.js';
import { DUNGEONS } from '../../data/dungeons.js';
import { MONSTERS } from '../../data/monsters.js';
import { CLASSES, maxMp } from '../../data/classes.js';
import { livingMembers, partyDead } from '../state.js';
import { CombatMode } from './combat.js';
import { ZtatsMode } from './ztats.js';
import { beginCast } from '../magic.js';
import { equipFlow } from '../equip.js';

// facing: 0 N, 1 E, 2 S, 3 W
const FORWARD = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const MARK_NAMES = { kings: 'KINGS', fire: 'FIRE', force: 'FORCE', snake: 'SNAKE' };
const DEPTH_TIERS = [1, 1, 2, 2, 3, 3, 4, 5]; // monster tier by level

export class DungeonMode {
  constructor(game, dungeonId) {
    this.game = game;
    this.id = dungeonId;
    this.dun = DUNGEONS[dungeonId];
    this.level = 0; // 0-based (displayed +1)
    this.grids = this.dun.levels.map(l => l.map(r => r.split('')));
    this.light = 0;
    this.darkWind = 0;
    this.prompt = null;

    // start at level 1's up ladder, facing east
    const [x, y] = this.findChar(0, 'U');
    this.x = x; this.y = y; this.facing = 1;
  }

  enter() {
    this.game.log(`${this.dun.name} - LEVEL 1`);
    if (this.light <= 0) this.game.log("IT'S DARK! I)GNITE A TORCH!");
  }

  get st() { return this.game.state; }
  get grid() { return this.grids[this.level]; }

  findChar(lv, ch) {
    const g = this.grids[lv];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (g[y][x] === ch) return [x, y];
      }
    }
    return [1, 1];
  }

  cell(x, y) {
    if (x < 0 || y < 0 || x > 15 || y > 15) return '#';
    return this.grid[y][x];
  }

  isWall(x, y) {
    return this.cell(x, y) === '#';
  }

  ask(text, handler) {
    this.prompt = { handler };
    this.game.screen.inputEcho = text;
  }

  // ---------- turn upkeep ----------
  passTurn() {
    const st = this.st;
    st.moves++;
    if (this.light > 0) this.light--;
    if (this.darkWind > 0) this.darkWind--;
    const alive = livingMembers(st);
    if (st.moves % 4 === 0) {
      for (const m of alive) {
        if (m.food > 0) m.food--; else this.hurt(m, 5);
        const regen = CLASSES[m.cls].regen2x ? 2 : 1;
        m.mp = Math.min(maxMp(m), m.mp + regen);
      }
    }
    if (st.moves % 2 === 0) {
      for (const m of alive) if (m.status === 'P') this.hurt(m, 3);
    }
    // wandering horrors
    if (chance(0.08)) this.encounter();
    if (partyDead(st)) this.dead = true;
  }

  hurt(m, dmg) {
    m.hp = Math.max(0, m.hp - dmg);
    if (m.hp === 0 && (m.status === 'G' || m.status === 'P')) {
      m.status = 'D';
      this.game.log(`${m.name} HAS FALLEN!`);
    }
  }

  encounter() {
    const tier = DEPTH_TIERS[this.level];
    const types = Object.keys(MONSTERS).filter(id =>
      !MONSTERS[id].aquatic && MONSTERS[id].tier <= tier && MONSTERS[id].tier >= Math.max(1, tier - 1));
    const type = pick(types);
    this.game.log(`${MONSTERS[type].name}S EMERGE FROM THE DARK!`);
    this.game.pushMode(new CombatMode(this.game,
      { type, count: randInt(2, 4 + Math.floor(this.level / 2)) }, '^',
      (result, goldLeft) => {
        if (result === 'dead') this.dead = true;
        else if (goldLeft > 0) {
          const ch = livingMembers(this.st)[0];
          if (ch) { ch.gold += goldLeft; this.game.log(`${goldLeft} GOLD GATHERED FROM THE FALLEN.`); }
        }
      }));
  }

  // ---------- movement ----------
  stepForward(back = false) {
    const [dx, dy] = FORWARD[back ? (this.facing + 2) % 4 : this.facing];
    const nx = this.x + dx, ny = this.y + dy;
    if (this.isWall(nx, ny)) {
      this.game.log('BLOCKED!');
      this.passTurn();
      return;
    }
    this.x = nx; this.y = ny;
    this.passTurn();
    this.arrive();
  }

  arrive() {
    const g = this.game;
    const c = this.cell(this.x, this.y);
    switch (c) {
      case 'C': g.log('A CHEST! G)ET IT.'); break;
      case 'U': g.log(this.level === 0 ? 'A LADDER UP. K)LIMB TO THE SURFACE.' : 'A LADDER UP. K)LIMB.'); break;
      case 'L': g.log('A LADDER DOWN. D)ESCEND.'); break;
      case 'F': this.fountain(); break;
      case 'M': this.brazier(); break;
      case 'Z': this.timeLord(); break;
      case 'g': this.gremlins(); break;
      case 'P': this.pitTrap(); break;
      case 'w': this.wind(); break;
    }
  }

  fountain() {
    this.ask('A FOUNTAIN BUBBLES. DRINK (Y/N)? ', (k) => {
      if (k !== 'Y') { this.game.log('THE WATERS SWIRL ON.'); return; }
      const roll = rand(4);
      const ms = livingMembers(this.st);
      if (roll === 0) {
        for (const m of ms) m.hp = m.maxhp;
        this.game.log('SWEET WATERS! ALL ARE HEALED!');
      } else if (roll === 1) {
        for (const m of ms) if (m.status === 'P') m.status = 'G';
        this.game.log('THE POISON IS WASHED AWAY!');
      } else if (roll === 2) {
        for (const m of ms) if (chance(0.5) && m.status === 'G') m.status = 'P';
        this.game.log('FOUL WATER! POISON!');
      } else {
        for (const m of ms) this.hurt(m, randInt(10, 30));
        this.game.log('THE WATER BURNS LIKE ACID!');
      }
    });
  }

  brazier() {
    const mark = this.dun.marks[this.level + 1];
    if (!mark) { this.game.log('A COLD BRAZIER.'); return; }
    this.ask(`A GLOWING ROD! TOUCH IT (Y/N)? `, (k) => {
      if (k !== 'Y') { this.game.log('THE ROD SEETHES, UNTOUCHED.'); return; }
      let newly = 0;
      for (const m of livingMembers(this.st)) {
        this.hurt(m, randInt(30, 80));
        if (m.hp > 0 && !m.marks[mark]) { m.marks[mark] = true; newly++; }
      }
      this.game.log(`SEARING PAIN! THE MARK OF ${MARK_NAMES[mark]} IS BRANDED!`);
      if (partyDead(this.st)) this.dead = true;
    });
  }

  timeLord() {
    this.game.log('A BEING OF PURE LIGHT SPEAKS:');
    this.game.log('"THE ORDER IS LOVE, SOL, MOONS, DEATH. GO NOW, AND END EXODUS!"');
    this.st.flags.timeLordMet = true;
  }

  gremlins() {
    this.grid[this.y][this.x] = '.';
    for (const m of livingMembers(this.st)) m.food = Math.floor(m.food / 2);
    this.game.log('GREMLINS! HALF THY FOOD IS GONE!');
  }

  pitTrap() {
    if (this.level >= 7) return;
    this.game.log('A TRAP DOOR! THE PARTY FALLS!');
    for (const m of livingMembers(this.st)) this.hurt(m, randInt(5, 20));
    this.level++;
    if (this.isWall(this.x, this.y)) {
      const [x, y] = this.findChar(this.level, 'U');
      this.x = x; this.y = y;
    }
    this.game.log(`LEVEL ${this.level + 1}.`);
    if (partyDead(this.st)) this.dead = true;
  }

  wind() {
    this.light = 0;
    this.darkWind = 4;
    this.game.log('A DARK WIND SNUFFS THY LIGHT!');
  }

  // ---------- magic hooks ----------
  spellMove(effect) {
    const g = this.game;
    if (effect === 'downLevel') {
      if (this.level < 7) { this.level++; this.safeSpot(); g.log(`LEVEL ${this.level + 1}.`); }
      else g.log('THE ROCK BELOW IS UNYIELDING.');
    } else if (effect === 'upLevel') {
      if (this.level > 0) { this.level--; this.safeSpot(); g.log(`LEVEL ${this.level + 1}.`); }
      else { this.exit(); }
    } else if (effect === 'exitDungeon') {
      this.exit();
    } else if (effect === 'teleportLevel') {
      for (let tries = 0; tries < 99; tries++) {
        const x = randInt(1, 14), y = randInt(1, 14);
        if (!this.isWall(x, y)) { this.x = x; this.y = y; break; }
      }
      g.log('THE WALLS BLUR AND SHIFT...');
    }
  }

  safeSpot() {
    if (this.isWall(this.x, this.y)) {
      const [x, y] = this.findChar(this.level, 'U');
      this.x = x; this.y = y;
    }
  }

  peer() {
    this.peering = true;
    this.game.log('THE LEVEL UNFOLDS BEFORE THEE...');
  }

  exit() {
    this.game.log('SUNLIGHT! THE SURFACE!');
    this.game.popMode();
  }

  // ---------- commands ----------
  onKey(key) {
    const g = this.game;
    if (this.dead) {
      import('./title.js').then(({ TitleMode }) => g.replaceMode(new TitleMode(g)));
      return;
    }
    if (this.prompt) {
      const h = this.prompt.handler;
      this.prompt = null;
      g.screen.inputEcho = null;
      h(key);
      return;
    }
    if (this.peering) { this.peering = false; return; }
    switch (key) {
      case 'UP': this.stepForward(); break;
      case 'DOWN': this.stepForward(true); break;
      case 'LEFT': this.facing = (this.facing + 3) % 4; break;
      case 'RIGHT': this.facing = (this.facing + 1) % 4; break;
      case 'SPACE': g.log('PASS'); this.passTurn(); break;
      case 'I': {
        const tools = this.st.party.tools;
        if (tools.torches < 1) { g.log('NO TORCHES!'); break; }
        tools.torches--;
        this.light = 150;
        g.log('THE TORCH FLARES TO LIFE.');
        break;
      }
      case 'K':
        if (this.cell(this.x, this.y) !== 'U') { g.log('NO LADDER UP HERE!'); break; }
        if (this.level === 0) this.exit();
        else {
          this.level--;
          g.log(`LEVEL ${this.level + 1}.`);
        }
        break;
      case 'D':
        if (this.cell(this.x, this.y) !== 'L') { g.log('NO LADDER DOWN HERE!'); break; }
        this.level++;
        g.log(`LEVEL ${this.level + 1}.`);
        break;
      case 'G': {
        if (this.cell(this.x, this.y) !== 'C') { g.log('NO CHEST HERE!'); break; }
        this.grid[this.y][this.x] = '.';
        this.ask('WHO OPENS (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          const ms = this.st.party.members;
          if (!(i >= 0 && i < ms.length) || ms[i].hp <= 0) { g.log('NONE SUCH!'); return; }
          const ch = ms[i];
          const gold = randInt(20, 60) * (this.level + 1);
          const trapChance = CLASSES[ch.cls].thiefly ? 0.15 : 0.4;
          if (chance(trapChance)) {
            if (rand(2) === 0) { g.log('POISON TRAP!'); if (ch.status === 'G') ch.status = 'P'; }
            else { g.log('GAS TRAP!'); for (const m of livingMembers(this.st)) this.hurt(m, randInt(5, 15)); }
          }
          ch.gold += gold;
          g.log(`${gold} GOLD!`);
          if (partyDead(this.st)) this.dead = true;
        });
        break;
      }
      case 'P': {
        const tools = this.st.party.tools;
        if (tools.gems < 1) { g.log('NO GEMS!'); break; }
        tools.gems--;
        this.peer();
        break;
      }
      case 'C':
        this.ask('CAST-WHO (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          const ms = this.st.party.members;
          if (!(i >= 0 && i < ms.length) || ms[i].hp <= 0) { g.log('NONE SUCH!'); return; }
          beginCast(this, ms[i], { dungeon: this, onDone: () => this.passTurn() });
        });
        break;
      case 'R': equipFlow(this, 'READY', 'weapons', 'weapon'); break;
      case 'W': equipFlow(this, 'WEAR', 'armors', 'armor'); break;
      case 'Z':
        this.ask('ZTATS OF WHOM (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          if (i >= 0 && i < this.st.party.members.length) g.pushMode(new ZtatsMode(g, i));
          else g.log('NONE SUCH!');
        });
        break;
      case 'Q': g.log('NOT IN THE DEPTHS!'); break;
      default:
        if (/^[A-Y]$/.test(key)) g.log(`${key}: NOT DOWN HERE.`);
    }
  }

  // ---------- drawing ----------
  draw() {
    const s = this.game.screen;
    const g = this.game;
    s.clear();
    s.frame();

    if (this.peering) this.drawPeer();
    else if (this.light > 0) this.drawCorridor();
    else this.drawDarkness();

    this.drawPanel();
    s.drawConsole(g.blink);
    if (this.dead) {
      s.text('ALL ARE DEAD - PRESS A KEY', VIEW.x + 8, VIEW.y + 80, 2);
    }
  }

  drawDarkness() {
    const s = this.game.screen;
    s.text('DARKNESS...', VIEW.x + 44, VIEW.y + 80, 11);
  }

  // first-person filled-vector corridor
  drawCorridor() {
    const ctx = this.game.screen.ctx;
    const V = VIEW;
    // depth slice frame x-insets (out of 88 = half width)
    const insets = [0, 26, 46, 60, 70];
    const [fdx, fdy] = FORWARD[this.facing];
    const [ldx, ldy] = FORWARD[(this.facing + 3) % 4];
    const [rdx, rdy] = FORWARD[(this.facing + 1) % 4];

    ctx.fillStyle = PALETTE[0];
    ctx.fillRect(V.x, V.y, V.w, V.h);

    const half = V.w / 2;
    const rect = (inset) => ({
      x0: V.x + inset, x1: V.x + V.w - inset,
      y0: V.y + inset, y1: V.y + V.h - inset,
    });

    for (let d = 0; d < 4; d++) {
      const cx = this.x + fdx * d, cy = this.y + fdy * d;
      const near = rect(insets[d]);
      const far = rect(insets[d + 1]);

      // side walls
      const leftWall = this.isWall(cx + ldx, cy + ldy);
      const rightWall = this.isWall(cx + rdx, cy + rdy);

      ctx.fillStyle = PALETTE[11];
      ctx.strokeStyle = PALETTE[1];
      ctx.lineWidth = 1;

      if (leftWall) {
        ctx.beginPath();
        ctx.moveTo(near.x0, near.y0);
        ctx.lineTo(far.x0, far.y0);
        ctx.lineTo(far.x0, far.y1);
        ctx.lineTo(near.x0, near.y1);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else {
        // opening: draw the corridor mouth frame
        ctx.strokeRect(near.x0 - 0.5, far.y0 - 0.5, far.x0 - near.x0, far.y1 - far.y0);
      }
      if (rightWall) {
        ctx.beginPath();
        ctx.moveTo(near.x1, near.y0);
        ctx.lineTo(far.x1, far.y0);
        ctx.lineTo(far.x1, far.y1);
        ctx.lineTo(near.x1, near.y1);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else {
        ctx.strokeRect(far.x1 - 0.5, far.y0 - 0.5, near.x1 - far.x1, far.y1 - far.y0);
      }
      // ceiling / floor wedges
      ctx.fillStyle = PALETTE[0];
      ctx.beginPath();
      ctx.moveTo(near.x0, near.y0); ctx.lineTo(near.x1, near.y0);
      ctx.lineTo(far.x1, far.y0); ctx.lineTo(far.x0, far.y0);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(near.x0, near.y1); ctx.lineTo(near.x1, near.y1);
      ctx.lineTo(far.x1, far.y1); ctx.lineTo(far.x0, far.y1);
      ctx.closePath(); ctx.fill();

      // feature billboard in this cell (not the one we stand on)
      if (d > 0) this.drawFeature(this.cell(cx, cy), far, d);

      // front wall?
      const nx = cx + fdx, ny = cy + fdy;
      if (this.isWall(nx, ny)) {
        const f = rect(insets[d + 1]);
        ctx.fillStyle = PALETTE[12];
        ctx.fillRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
        ctx.strokeStyle = PALETTE[1];
        ctx.strokeRect(f.x0 + 0.5, f.y0 + 0.5, f.x1 - f.x0 - 1, f.y1 - f.y0 - 1);
        break;
      }
    }
    // feature underfoot indicator
    this.drawFeature(this.cell(this.x, this.y), rect(insets[0]), 0, true);
  }

  drawFeature(c, r, depth, underfoot = false) {
    const ctx = this.game.screen.ctx;
    const w = r.x1 - r.x0, h = r.y1 - r.y0;
    const cx = r.x0 + w / 2;
    const size = Math.max(6, 26 - depth * 6);
    const baseY = r.y1 - size - 2;
    const draw = {
      'C': () => { ctx.fillStyle = PALETTE[8]; ctx.fillRect(cx - size / 2, baseY, size, size * 0.7); ctx.strokeStyle = PALETTE[7]; ctx.strokeRect(cx - size / 2 + 0.5, baseY + 0.5, size - 1, size * 0.7 - 1); },
      'U': () => this.drawLadder(cx, r, size, true),
      'L': () => this.drawLadder(cx, r, size, false),
      'F': () => { ctx.fillStyle = PALETTE[14]; ctx.beginPath(); ctx.arc(cx, baseY + size / 2, size / 2, 0, Math.PI * 2); ctx.fill(); },
      'M': () => { ctx.fillStyle = PALETTE[2]; ctx.fillRect(cx - 2, baseY - size * 0.5, 4, size * 1.2); ctx.fillStyle = PALETTE[7]; ctx.fillRect(cx - 4, baseY - size * 0.7, 8, size * 0.3); },
      'Z': () => { ctx.fillStyle = PALETTE[1]; ctx.beginPath(); ctx.arc(cx, baseY, size / 2, 0, Math.PI * 2); ctx.fill(); },
    }[c];
    if (draw) draw();
  }

  drawLadder(cx, r, size, up) {
    const ctx = this.game.screen.ctx;
    const h = size * 1.6;
    const top = up ? r.y0 + 4 : r.y1 - h - 2;
    ctx.strokeStyle = PALETTE[7];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - size / 3, top); ctx.lineTo(cx - size / 3, top + h);
    ctx.moveTo(cx + size / 3, top); ctx.lineTo(cx + size / 3, top + h);
    for (let i = 1; i < 4; i++) {
      ctx.moveTo(cx - size / 3, top + (h * i) / 4);
      ctx.lineTo(cx + size / 3, top + (h * i) / 4);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  drawPeer() {
    const s = this.game.screen;
    const scale = 10;
    const ox = VIEW.x + 8, oy = VIEW.y + 8;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const c = this.grid[y][x];
        s.ctx.fillStyle = c === '#' ? PALETTE[11] : PALETTE[0];
        s.ctx.fillRect(ox + x * scale, oy + y * scale, scale - 1, scale - 1);
        if ('ULCFMZ'.includes(c) && c !== '#') {
          s.ctx.fillStyle = { U: PALETTE[7], L: PALETTE[8], C: PALETTE[7], F: PALETTE[14], M: PALETTE[2], Z: PALETTE[1] }[c];
          s.ctx.fillRect(ox + x * scale + 2, oy + y * scale + 2, scale - 5, scale - 5);
        }
      }
    }
    if (this.game.blink) {
      s.ctx.fillStyle = PALETTE[5];
      s.ctx.fillRect(ox + this.x * scale + 2, oy + this.y * scale + 2, scale - 5, scale - 5);
    }
  }

  drawPanel() {
    const s = this.game.screen;
    const x = PANEL.x;
    let y = PANEL.y;
    this.st.party.members.forEach((m, i) => {
      s.text(`${i + 1} ${m.name.slice(0, 13)}`, x, y, m.hp > 0 ? 1 : 11);
      s.text(m.status, x + 152, y, m.status === 'G' ? 5 : 2);
      y += 9;
      s.text(`  HP${String(m.hp).padStart(4)} MP${String(m.mp).padStart(3)}`, x, y, 12);
      y += 12;
    });
    y = PANEL.y + 4 * 21 + 8;
    const dirName = ['NORTH', 'EAST', 'SOUTH', 'WEST'][this.facing];
    s.text(`${this.dun.name.slice(0, 20)}`, x, y, 3); y += 10;
    s.text(`LEVEL ${this.level + 1}  ${dirName}`, x, y, 7); y += 10;
    s.text(`TORCH ${this.light > 0 ? this.light : '--'}`, x, y, this.light > 30 ? 7 : 2); y += 12;
    s.text('I)GNITE K)LIMB', x, y, 11); y += 9;
    s.text('D)ESCEND G)ET P)EER', x, y, 11);
  }
}
