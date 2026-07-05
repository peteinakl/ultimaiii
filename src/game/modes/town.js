// Inside towns and castles: NPCs, doors, fields, shops, guards.
import { VIEW, PANEL } from '../../engine/screen.js';
import { drawTile, TILE_SIZE } from '../../engine/tiles.js';
import { rand, randInt, chance } from '../../engine/rng.js';
import { TOWNS, TOWN_TERRAIN } from '../../data/towns.js';
import { CLASSES, maxMp } from '../../data/classes.js';
import { RACES } from '../../data/races.js';
import { livingMembers, partyDead } from '../state.js';
import { ZtatsMode } from './ztats.js';
import { CombatMode } from './combat.js';
import { ShopMode } from './shop.js';
import { equipFlow } from '../equip.js';
import { beginCast } from '../magic.js';

const HALF = 5;
const DIRS = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

// town law enforcement fights as a stout squad (golem stats hit hard)
const GUARD_SQUAD = { type: 'golem', count: 3 };

export class TownMode {
  constructor(game, townId) {
    this.game = game;
    this.townId = townId;
    this.town = TOWNS[townId];
    this.grid = this.town.map.map(r => r.split(''));
    this.w = this.grid[0].length;
    this.h = this.grid.length;
    this.hostile = false;
    this.prompt = null;
    this.openDoors = []; // {x, y, timer}

    // entry point
    this.px = 1; this.py = this.h - 2;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.grid[y][x] === 'E') {
          this.px = x; this.py = y;
          this.grid[y][x] = '#';
        }
      }
    }
    this.npcs = this.town.npcs.map(n => ({ ...n, alive: true }));
  }

  enter() {
    this.game.log(`${this.town.name}`);
  }

  get st() { return this.game.state; }

  cell(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.grid[y][x];
  }

  terr(x, y) {
    const c = this.cell(x, y);
    return c ? TOWN_TERRAIN[c] : null;
  }

  isDoorOpen(x, y) {
    return this.openDoors.some(d => d.x === x && d.y === y);
  }

  npcAt(x, y) {
    return this.npcs.find(n => n.alive && n.x === x && n.y === y) || null;
  }

  ask(text, handler) {
    this.prompt = { handler };
    this.game.screen.inputEcho = text;
  }

  askLine(text, cb) {
    this.linePrompt = { text, buf: '', cb };
    this.game.screen.inputEcho = text;
  }

  handleLineKey(key) {
    const lp = this.linePrompt;
    if (key === 'ENTER') {
      this.linePrompt = null;
      this.game.screen.inputEcho = null;
      lp.cb(lp.buf.trim());
      return;
    }
    if (key === 'BACK') lp.buf = lp.buf.slice(0, -1);
    else if (key === 'SPACE') lp.buf += ' ';
    else if (/^[A-Z0-9]$/.test(key)) lp.buf += key;
    this.game.screen.inputEcho = lp.text + lp.buf;
  }

  leave() {
    this.game.screen.inputEcho = null;
    this.game.popMode();
    this.game.log('BACK TO SOSARIA.');
  }

  // ---------- turns ----------
  passTurn() {
    const st = this.st;
    st.moves++;
    // doors swing shut
    this.openDoors = this.openDoors.filter(d => --d.timer > 0);
    // NPC wandering / hostile guards chase
    for (const n of this.npcs) {
      if (!n.alive) continue;
      if (this.hostile && n.tile === 'guard') {
        const dx = Math.sign(this.px - n.x), dy = Math.sign(this.py - n.y);
        if (Math.abs(this.px - n.x) + Math.abs(this.py - n.y) === 1) {
          this.game.log('THE GUARD STRIKES!');
          this.startGuardFight();
          return;
        }
        const order = Math.abs(this.px - n.x) >= Math.abs(this.py - n.y)
          ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
        for (const [sx, sy] of order) {
          if (this.canNpcStep(n.x + sx, n.y + sy)) { n.x += sx; n.y += sy; break; }
        }
      } else if (n.monster) {
        // castle guardians hunt intruders relentlessly
        const dist = Math.abs(this.px - n.x) + Math.abs(this.py - n.y);
        if (dist === 1) {
          this.game.log(`THE ${n.name} STRIKES!`);
          this.startGuardianFight(n);
          return;
        }
        if (dist <= 8) {
          const dx = Math.sign(this.px - n.x), dy = Math.sign(this.py - n.y);
          const order = Math.abs(this.px - n.x) >= Math.abs(this.py - n.y)
            ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
          for (const [sx, sy] of order) {
            if ((sx || sy) && this.canNpcStep(n.x + sx, n.y + sy)) { n.x += sx; n.y += sy; break; }
          }
        }
      } else if (n.move === 'wander' && chance(0.4)) {
        const [sx, sy] = [[0, 1], [0, -1], [1, 0], [-1, 0]][rand(4)];
        const nx = n.x + sx, ny = n.y + sy;
        const home = this.town.npcs[this.npcs.indexOf(n)];
        if (Math.abs(nx - home.x) <= 3 && Math.abs(ny - home.y) <= 3 && this.canNpcStep(nx, ny)) {
          n.x = nx; n.y = ny;
        }
      }
    }
    // poison
    if (st.moves % 2 === 0) {
      for (const m of livingMembers(st)) if (m.status === 'P') {
        m.hp = Math.max(0, m.hp - 3);
        if (m.hp === 0) { m.status = 'D'; this.game.log(`${m.name} HAS FALLEN!`); }
      }
    }
  }

  canNpcStep(x, y) {
    const t = this.terr(x, y);
    if (!t || !t.walk) return false;
    if (x === this.px && y === this.py) return false;
    if (this.npcAt(x, y)) return false;
    return true;
  }

  tryMove(dx, dy) {
    const nx = this.px + dx, ny = this.py + dy;
    // stepping off the map leaves town
    if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) { this.leave(); return; }
    const c = this.cell(nx, ny);
    const t = TOWN_TERRAIN[c];
    if (this.npcAt(nx, ny)) { this.game.log('EXCUSE ME!'); this.passTurn(); return; }
    if (t.door && !this.isDoorOpen(nx, ny)) {
      if (t.locked) { this.game.log('LOCKED! (U-NLOCK WITH A KEY)'); this.passTurn(); return; }
      this.openDoors.push({ x: nx, y: ny, timer: 6 });
      this.game.log('THE DOOR OPENS.');
      this.passTurn();
      return;
    }
    if (!t.walk && !(t.door && this.isDoorOpen(nx, ny))) {
      this.game.log('BLOCKED!');
      this.passTurn();
      return;
    }
    this.px = nx; this.py = ny;
    if (t.fire) {
      for (const m of livingMembers(this.st)) {
        if (!m.marks.fire) {
          m.hp = Math.max(0, m.hp - 20);
          if (m.hp === 0) { m.status = 'D'; this.game.log(`${m.name} HAS FALLEN!`); }
        }
      }
      this.game.log('FIRE SEARS THE PARTY!');
    }
    if (t.force) {
      for (const m of livingMembers(this.st)) {
        if (!m.marks.force) {
          m.hp = Math.max(0, m.hp - 60);
          if (m.hp === 0) { m.status = 'D'; this.game.log(`${m.name} HAS FALLEN!`); }
        }
      }
      this.game.log('THE FORCE FIELD CRACKLES!');
    }
    this.passTurn();
    if (partyDead(this.st)) this.dead = true;
  }

  startGuardFight() {
    this.game.pushMode(new CombatMode(this.game, GUARD_SQUAD, '.', (result) => {
      if (result === 'dead') this.dead = true;
      if (result === 'victory') this.game.log('THE LAW LIES BLEEDING.');
    }));
  }

  startGuardianFight(npc) {
    const exoticsOnly = this.townId === 'exoduscastle';
    this.game.pushMode(new CombatMode(this.game,
      { type: npc.monster, count: 2 }, '#',
      (result) => {
        if (result === 'dead') this.dead = true;
        if (result === 'victory') {
          npc.alive = false;
          this.game.log('THE GUARDIAN IS NO MORE.');
        }
      }, { exoticsOnly }));
  }

  // ---------- commands ----------
  onKey(key) {
    const g = this.game;
    if (this.dead) {
      import('./title.js').then(({ TitleMode }) => g.replaceMode(new TitleMode(g)));
      return;
    }
    if (this.linePrompt) { this.handleLineKey(key); return; }
    if (this.prompt) {
      const h = this.prompt.handler;
      this.prompt = null;
      g.screen.inputEcho = null;
      h(key);
      return;
    }
    if (key in DIRS) {
      const [dx, dy] = DIRS[key];
      this.tryMove(dx, dy);
      return;
    }
    switch (key) {
      case 'SPACE': g.log('PASS'); this.passTurn(); break;
      case 'C':
        this.ask('CAST-WHO (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          const ms = this.st.party.members;
          if (!(i >= 0 && i < ms.length) || ms[i].hp <= 0) { g.log('NONE SUCH!'); return; }
          beginCast(this, ms[i], { onDone: () => this.passTurn() });
        });
        break;
      case 'O':
        this.askLine('OTHER COMMAND: ', (cmd) => this.otherCommand(cmd));
        break;
      case 'T':
        this.ask('TRANSACT-DIR?', (k) => {
          if (!(k in DIRS)) { g.log('HUH?'); return; }
          const [dx, dy] = DIRS[k];
          this.transact(dx, dy);
        });
        break;
      case 'U':
        this.ask('UNLOCK-DIR?', (k) => {
          if (!(k in DIRS)) { g.log('HUH?'); return; }
          const [dx, dy] = DIRS[k];
          const x = this.px + dx, y = this.py + dy;
          const t = this.terr(x, y);
          if (!t?.locked) { g.log('NO LOCK THERE!'); return; }
          if (this.st.party.tools.keys < 1) { g.log('NO KEYS!'); return; }
          this.st.party.tools.keys--;
          this.grid[y][x] = 'D';
          this.openDoors.push({ x, y, timer: 6 });
          g.log('THE KEY TURNS... CLICK!');
          this.passTurn();
        });
        break;
      case 'S':
        this.ask('STEAL-DIR?', (k) => {
          if (!(k in DIRS)) { g.log('HUH?'); return; }
          const [dx, dy] = DIRS[k];
          this.steal(dx, dy);
        });
        break;
      case 'Z':
        this.ask('ZTATS OF WHOM (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          if (i >= 0 && i < this.st.party.members.length) g.pushMode(new ZtatsMode(g, i));
          else g.log('NONE SUCH!');
        });
        break;
      case 'A':
        this.ask('ATTACK-DIR?', (k) => {
          if (!(k in DIRS)) { g.log('HUH?'); return; }
          const [dx, dy] = DIRS[k];
          const n = this.npcAt(this.px + dx, this.py + dy);
          if (!n) { g.log('NOTHING TO ATTACK!'); return; }
          g.log('A CRIME! THE GUARDS COME FOR THEE!');
          if (n.tile !== 'guard' && n.tile !== 'lordbritish') n.alive = false;
          this.hostile = true;
          this.passTurn();
        });
        break;
      case 'R':
        equipFlow(this, 'READY', 'weapons', 'weapon');
        break;
      case 'W':
        equipFlow(this, 'WEAR', 'armors', 'armor');
        break;
      case 'X':
        this.leave();
        break;
      default:
        if (/^[A-Y]$/.test(key)) g.log(`${key}: NOT HERE.`);
    }
  }

  shrineHere() {
    return (this.town.shrines || []).find(s =>
      Math.abs(s.x - this.px) <= 1 && Math.abs(s.y - this.py) <= 1) || null;
  }

  otherCommand(cmd) {
    const g = this.game;
    const CARD_NAMES = { love: 'LOVE', sol: 'SOL', moons: 'MOONS', death: 'DEATH' };
    if (cmd === 'SEARCH') {
      const s = this.shrineHere();
      if (!s) { g.log('THOU FINDEST NOTHING.'); this.passTurn(); return; }
      const ms = livingMembers(this.st);
      const newly = ms.filter(m => !m.cards[s.card]);
      if (newly.length === 0) { g.log('THE ALTAR IS BARE.'); this.passTurn(); return; }
      for (const m of newly) m.cards[s.card] = true;
      g.log(`${s.title}: THE CARD OF ${CARD_NAMES[s.card]} IS FOUND!`);
      this.passTurn();
      return;
    }
    if (cmd === 'OFFER') {
      const s = this.shrineHere();
      if (!s) { g.log('NO SHRINE HEARS THEE.'); return; }
      this.ask('WHO OFFERS 100 GP (1-4)? ', (k) => {
        const i = parseInt(k, 10) - 1;
        const ms = this.st.party.members;
        if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); return; }
        const ch = ms[i];
        if (ch.gold < 100) { g.log('NOT ENOUGH GOLD!'); return; }
        if (ch[s.stat] >= RACES[ch.race].max[s.stat]) { g.log('THE SHRINE CAN TEACH THEM NO MORE.'); return; }
        ch.gold -= 100;
        ch[s.stat]++;
        g.log(`${ch.name}'S ${s.stat.toUpperCase()} RISES TO ${ch[s.stat]}!`);
        this.passTurn();
      });
      return;
    }
    if (cmd === 'INSERT') {
      const machine = (this.town.machine || []).find(t =>
        Math.abs(t.x - this.px) + Math.abs(t.y - this.py) === 1);
      if (!machine) { g.log('INSERT INTO WHAT?'); return; }
      const ORDER = ['love', 'sol', 'moons', 'death'];
      const LETTER = { L: 'love', S: 'sol', M: 'moons', D: 'death' };
      this.ask('INSERT WHICH CARD (L/S/M/D)? ', (k) => {
        const card = LETTER[k];
        if (!card) { g.log('HUH?'); return; }
        if (!livingMembers(this.st).some(m => m.cards[card])) {
          g.log('THOU DOST NOT HOLD THAT CARD!');
          return;
        }
        const st = this.st;
        st.flags.cardsInserted = st.flags.cardsInserted || 0;
        if (card === ORDER[st.flags.cardsInserted]) {
          st.flags.cardsInserted++;
          g.log(`THE CARD OF ${card.toUpperCase()} SLIDES IN. THE MACHINE HOWLS!`);
          if (st.flags.cardsInserted === 4) {
            import('./ending.js').then(({ EndingMode }) => {
              this.game.replaceMode(new EndingMode(this.game));
            });
          }
        } else {
          st.flags.cardsInserted = 0;
          g.log('WRONG! LIGHTNING ARCS THROUGH THE PARTY!');
          for (const m of livingMembers(st)) {
            m.hp = Math.max(0, m.hp - 150);
            if (m.hp === 0) { m.status = 'D'; g.log(`${m.name} HAS FALLEN!`); }
          }
          if (partyDead(st)) this.dead = true;
        }
      });
      return;
    }
    if (cmd === 'PRAY') {
      const c = this.town.circle;
      if (c && Math.abs(this.px - c.x) <= 1 && Math.abs(this.py - c.y) <= 1) {
        if (!this.st.flags.evocare) {
          this.st.flags.evocare = true;
          g.log('A VOICE THUNDERS: "THE WORD IS EVOCARE!"');
        } else {
          g.log('THE LIGHT WARMS THEE. THOU KNOWEST THE WORD.');
        }
      } else {
        g.log('THY PRAYER ECHOES UNANSWERED.');
      }
      this.passTurn();
      return;
    }
    if (cmd === 'BRIBE') {
      const guard = this.npcs.find(n => n.alive && n.bribable
        && Math.abs(n.x - this.px) + Math.abs(n.y - this.py) === 1);
      if (!guard) { g.log('NONE HERE WANTS THY COIN.'); return; }
      this.ask('WHO PAYS 100 GP (1-4)? ', (k) => {
        const i = parseInt(k, 10) - 1;
        const ms = this.st.party.members;
        if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); return; }
        if (ms[i].gold < 100) { g.log('NOT ENOUGH GOLD!'); return; }
        ms[i].gold -= 100;
        guard.alive = false;
        g.log('THE GUARD POCKETS THY GOLD AND WANDERS OFF.');
        this.passTurn();
      });
      return;
    }
    g.log('NOTHING HAPPENS.');
  }

  transact(dx, dy) {
    const g = this.game;
    let x = this.px + dx, y = this.py + dy;
    let n = this.npcAt(x, y);
    if (!n && this.cell(x, y) === '=') {
      n = this.npcAt(x + dx, y + dy); // across the counter
    }
    if (!n) { g.log('NO ONE TO TALK TO!'); return; }
    if (n.shop) {
      g.pushMode(new ShopMode(g, n.shop, n.name || this.town.name, this.townId));
    } else {
      const line = n.lines ? n.lines[rand(n.lines.length)] : 'GOOD DAY.';
      g.log(`${n.name || 'CITIZEN'}: ${line}`);
    }
    this.passTurn();
  }

  steal(dx, dy) {
    const g = this.game;
    const x = this.px + dx, y = this.py + dy;
    if (this.cell(x, y) !== '=') { g.log('NAUGHT TO STEAL!'); return; }
    const thiefly = this.st.party.members.some(m => CLASSES[m.cls].thiefly && m.hp > 0);
    if (chance(thiefly ? 0.5 : 0.25)) {
      const loot = randInt(20, 80);
      const alive = livingMembers(this.st);
      alive[rand(alive.length)].gold += loot;
      g.log(`FILCHED ${loot} GOLD!`);
    } else {
      g.log('CAUGHT RED-HANDED! GUARDS!');
      this.hostile = true;
    }
    this.passTurn();
  }

  // ---------- drawing ----------
  cellVisible(dx, dy) {
    if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) return true;
    const steps = Math.max(Math.abs(dx), Math.abs(dy)) * 2;
    for (let i = 1; i < steps; i++) {
      const cx = Math.round((dx * i) / steps);
      const cy = Math.round((dy * i) / steps);
      if (cx === 0 && cy === 0) continue;
      if (cx === dx && cy === dy) break;
      const t = this.terr(this.px + cx, this.py + cy);
      if (!t) return false;
      if (t.opaque && !(t.door && this.isDoorOpen(this.px + cx, this.py + cy))) return false;
    }
    return true;
  }

  draw() {
    const s = this.game.screen;
    const g = this.game;
    s.clear();
    s.frame();

    for (let dy = -HALF; dy <= HALF; dy++) {
      for (let dx = -HALF; dx <= HALF; dx++) {
        const px = VIEW.x + (dx + HALF) * TILE_SIZE;
        const py = VIEW.y + (dy + HALF) * TILE_SIZE;
        const x = this.px + dx, y = this.py + dy;
        const c = this.cell(x, y);
        if (!c || !this.cellVisible(dx, dy)) {
          drawTile(s.ctx, 'dark', px, py, 0);
          continue;
        }
        const t = TOWN_TERRAIN[c];
        let tile = t.tile;
        if (t.door && this.isDoorOpen(x, y)) tile = 'brick';
        drawTile(s.ctx, tile, px, py, g.animFrame);
        const n = this.npcAt(x, y);
        if (n) drawTile(s.ctx, n.tile, px, py, g.animFrame);
      }
    }
    drawTile(s.ctx, 'player', VIEW.x + HALF * TILE_SIZE, VIEW.y + HALF * TILE_SIZE, g.animFrame);

    // panel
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
    const gold = this.st.party.members.reduce((t2, m) => t2 + m.gold, 0);
    s.text(`${this.town.name.slice(0, 20)}`, x, y, 3); y += 10;
    s.text(`GOLD ${String(gold).padStart(5)}`, x, y, 7); y += 10;
    s.text('T)ALK S)TEAL U)NLOCK', x, y, 11); y += 9;
    s.text('WALK OFF EDGE TO EXIT', x, y, 11);

    s.drawConsole(g.blink);

    if (this.dead) {
      s.text('ALL ARE DEAD - PRESS A KEY', VIEW.x + 8, VIEW.y + 80, 2);
    }
  }
}
