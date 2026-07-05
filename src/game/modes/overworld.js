// Overworld: the 11x11 windowed view of Sosaria with LOS, moons and moongates.
import { VIEW, PANEL } from '../../engine/screen.js';
import { PALETTE } from '../../engine/palette.js';
import { drawTile, TILE_SIZE } from '../../engine/tiles.js';
import { saveGame } from '../../engine/save.js';
import { maxMp, CLASSES } from '../../data/classes.js';
import {
  WORLD_W, WORLD_H, TERRAIN, terrainAt, locationAt, LOCATIONS, MOONGATES, SERPENT, DIG_SPOTS,
} from '../../data/world.js';
import { livingMembers, partyDead } from '../state.js';
import { ZtatsMode } from './ztats.js';
import { CombatMode } from './combat.js';
import { MONSTERS, spawnTable, SEA_SPAWNS } from '../../data/monsters.js';
import { rand, randInt, chance, pick } from '../../engine/rng.js';
import { TOWNS } from '../../data/towns.js';
import { TownMode } from './town.js';
import { DUNGEONS } from '../../data/dungeons.js';
import { DungeonMode } from './dungeon.js';
import { equipFlow } from '../equip.js';
import { beginCast } from '../magic.js';
import { SFX, toggleSound } from '../../engine/sound.js';

const HALF = 5; // viewport radius in tiles

const DIRS = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

export class OverworldMode {
  constructor(game) {
    this.game = game;
    this.peering = false;
    this.prompt = null; // { text, handler(key) }
  }

  enter() {
    this.game.log('JOURNEY ONWARD! (? FOR KEYS & COUNSEL)');
  }

  get st() { return this.game.state; }

  ask(text, handler) {
    this.prompt = { text, handler };
    this.game.screen.inputEcho = text;
  }

  clearPrompt() {
    this.prompt = null;
    this.game.screen.inputEcho = null;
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

  // ---------- world queries ----------
  wrap(x, y) {
    return [((x % WORLD_W) + WORLD_W) % WORLD_W, ((y % WORLD_H) + WORLD_H) % WORLD_H];
  }

  opaque(x, y) {
    const [wx, wy] = this.wrap(x, y);
    return TERRAIN[terrainAt(wx, wy)].opaque;
  }

  activeGate() {
    return MOONGATES[this.st.moons.trammel];
  }

  dawnVisible() {
    return this.st.moons.trammel === 0 && this.st.moons.felucca === 0;
  }

  // ---------- turn engine ----------
  passTurn() {
    const st = this.st;
    st.moves++;
    const alive = livingMembers(st);

    if (st.moves % 4 === 0) {
      // food & starvation
      for (const m of alive) {
        if (m.food > 0) m.food--;
        else this.hurt(m, 5, 'STARVING!!');
      }
      // magic recovery
      for (const m of alive) {
        const regen = CLASSES[m.cls].regen2x ? 2 : 1;
        m.mp = Math.min(maxMp(m), m.mp + regen);
      }
      // moons: Felucca shifts every 4 moves; Trammel every third shift
      st.moons.felucca = (st.moons.felucca + 1) % 8;
      st.felTicks++;
      if (st.felTicks % 3 === 0) st.moons.trammel = (st.moons.trammel + 1) % 8;
    }
    // poison gnaws
    if (st.moves % 2 === 0) {
      for (const m of alive) if (m.status === 'P') this.hurt(m, 3);
    }
    this.spawnMonsters();
    this.moveMonsters();
    this.checkDeath();
  }

  maxLevel() {
    return Math.max(1, ...this.st.party.members.map(m => m.level));
  }

  spawnMonsters() {
    const st = this.st;
    if (st.monsters.length >= 4 || !chance(0.07)) return;
    const sailing = st.party.transport === 'ship';
    const type = sailing ? pick(SEA_SPAWNS) : pick(spawnTable(this.maxLevel()));
    const aquatic = !!MONSTERS[type].aquatic;
    for (let tries = 0; tries < 24; tries++) {
      const dx = randInt(-7, 7), dy = randInt(-7, 7);
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) continue;
      const [x, y] = this.wrap(st.party.x + dx, st.party.y + dy);
      const t = TERRAIN[terrainAt(x, y)];
      const habitable = aquatic ? t.name === 'water' : (t.walk && t.name !== 'lava');
      if (!habitable || locationAt(x, y)) continue;
      if (st.monsters.some(m => m.x === x && m.y === y)) continue;
      st.monsters.push({ type, x, y, count: randInt(2, Math.min(8, 2 + this.maxLevel())) });
      return;
    }
  }

  moveMonsters() {
    const st = this.st;
    if (st.timeStop > 0) { st.timeStop--; return; }
    for (const m of st.monsters) {
      if (!chance(0.6)) continue;
      // shortest wrapped delta to the party
      let dx = st.party.x - m.x, dy = st.party.y - m.y;
      if (dx > WORLD_W / 2) dx -= WORLD_W; if (dx < -WORLD_W / 2) dx += WORLD_W;
      if (dy > WORLD_H / 2) dy -= WORLD_H; if (dy < -WORLD_H / 2) dy += WORLD_H;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) continue; // too far to care
      const order = Math.abs(dx) >= Math.abs(dy)
        ? [[Math.sign(dx), 0], [0, Math.sign(dy)]]
        : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
      for (const [sx, sy] of order) {
        if (sx === 0 && sy === 0) continue;
        const [nx, ny] = this.wrap(m.x + sx, m.y + sy);
        if (nx === st.party.x && ny === st.party.y) {
          this.game.log(`${MONSTERS[m.type].name}S AMBUSH THEE!`);
          this.startCombat(m);
          return;
        }
        const t = TERRAIN[terrainAt(nx, ny)];
        const aquatic = !!MONSTERS[m.type].aquatic;
        const passable = aquatic ? t.name === 'water' : (t.walk && t.name !== 'lava');
        if (!passable || locationAt(nx, ny)) continue;
        if (st.monsters.some(o => o !== m && o.x === nx && o.y === ny)) continue;
        m.x = nx; m.y = ny;
        break;
      }
    }
    // the whirlpool drifts
    if (chance(0.5)) {
      const [sx, sy] = pick([[0, 1], [0, -1], [1, 0], [-1, 0]]);
      const [wx, wy] = this.wrap(st.whirlpool.x + sx, st.whirlpool.y + sy);
      if (TERRAIN[terrainAt(wx, wy)].name === 'water') {
        st.whirlpool.x = wx; st.whirlpool.y = wy;
      }
    }
    // swallowed?
    if (st.party.transport === 'ship'
        && st.party.x === st.whirlpool.x && st.party.y === st.whirlpool.y) {
      this.swallowedByWhirlpool();
    }
  }

  swallowedByWhirlpool() {
    const g = this.game;
    const st = this.st;
    g.log('THE WHIRLPOOL DRAGS THE SHIP UNDER!');
    st.party.transport = 'foot';
    st.party.x = 42; st.party.y = 20; // where they will stand upon returning
    g.log('...THOU AWAKEST ON A STRANGE SHORE.');
    g.pushMode(new TownMode(g, 'ambrosia'));
  }

  otherCommand(cmd) {
    const g = this.game;
    const st = this.st;
    if (cmd === 'DIG') {
      const spot = DIG_SPOTS.find(d => d.x === st.party.x && d.y === st.party.y);
      if (!spot) { g.log('THY SHOVEL FINDS ONLY DIRT.'); this.passTurn(); return; }
      if (st.flags.exoticsDug[spot.item]) { g.log('ONLY AN EMPTY HOLE REMAINS.'); return; }
      st.flags.exoticsDug[spot.item] = true;
      const isWeapon = spot.item === 'exoticWeapon';
      for (const m of livingMembers(st)) {
        const inv = isWeapon ? m.weapons : m.armors;
        inv.exotic = (inv.exotic || 0) + 1;
      }
      g.log(isWeapon
        ? 'EXOTIC WEAPONS UNEARTHED! ONE FOR EACH HAND!'
        : 'EXOTIC ARMOUR UNEARTHED! GLEAMING AND WEIGHTLESS!');
      this.passTurn();
      return;
    }
    g.log('NOTHING HAPPENS.');
  }

  startCombat(monsterEntity) {
    const st = this.st;
    const terrain = terrainAt(st.party.x, st.party.y);
    this.game.pushMode(new CombatMode(this.game,
      { type: monsterEntity.type, count: monsterEntity.count },
      terrain,
      (result, goldLeft) => {
        if (result === 'victory') {
          st.monsters.splice(st.monsters.indexOf(monsterEntity), 1);
          if (MONSTERS[monsterEntity.type].dropsShip) {
            st.ships.push({ x: monsterEntity.x, y: monsterEntity.y });
            this.game.log('THE PIRATE FRIGATE IS THINE FOR THE TAKING!');
          }
          if (goldLeft > 0) {
            st.chests.push({ x: st.party.x, y: st.party.y, gold: goldLeft });
            this.game.log('A CHEST REMAINS. G)ET IT!');
          }
        } else if (result === 'dead') {
          this.checkDeath();
        } else {
          this.game.log('THE PARTY ESCAPES!');
        }
      }));
  }

  hurt(member, dmg, msg) {
    member.hp -= dmg;
    if (msg) this.game.log(msg);
    if (member.hp <= 0) {
      member.hp = 0;
      member.status = 'D';
      this.game.log(`${member.name} HAS FALLEN!`);
    }
  }

  checkDeath() {
    if (partyDead(this.st)) {
      this.game.log('ALL THE PARTY HAS PERISHED...');
      this.dead = true;
    }
  }

  tryMove(dx, dy) {
    const st = this.st;
    const [nx, ny] = this.wrap(st.party.x + dx, st.party.y + dy);
    const terr = TERRAIN[terrainAt(nx, ny)];
    const sailing = st.party.transport === 'ship';

    if (dx < 0) st.party.facing = 'w';
    if (dx > 0) st.party.facing = 'e';
    if (dy < 0) st.party.facing = 'n';
    if (dy > 0) st.party.facing = 's';

    if (!st.flags.serpentGone && nx === SERPENT.x && ny === SERPENT.y) {
      this.game.log('THE GREAT EARTH SERPENT BLOCKS THY WAY!');
      this.passTurn();
      return;
    }

    const foe = st.monsters.find(m => m.x === nx && m.y === ny);
    if (foe) {
      this.startCombat(foe);
      return;
    }

    // step aboard a moored frigate
    const shipIdx = st.ships.findIndex(s2 => s2.x === nx && s2.y === ny);
    if (shipIdx >= 0 && !sailing) {
      st.ships.splice(shipIdx, 1);
      st.party.transport = 'ship';
      st.party.x = nx; st.party.y = ny;
      this.game.log('THE PARTY BOARDS THE FRIGATE!');
      this.passTurn();
      return;
    }

    const ok = sailing ? terr.sail : terr.walk;
    if (!ok) {
      this.game.log('BLOCKED!');
      SFX.blocked();
      this.passTurn();
      return;
    }

    st.party.x = nx; st.party.y = ny;
    SFX.step();
    if (sailing && nx === st.whirlpool.x && ny === st.whirlpool.y) {
      this.swallowedByWhirlpool();
      return;
    }
    const locHere = locationAt(nx, ny);
    if (locHere && !(locHere.hidden && !this.dawnVisible())) {
      this.game.log(`${locHere.name} - E)NTER`);
    }
    if (terr.name === 'lava') {
      for (const m of livingMembers(st)) {
        if (!m.marks.fire) this.hurt(m, 25);
      }
      this.game.log('BURNING LAVA SCORCHES THEE!');
    }
    this.passTurn();

    // moongate transport
    const [gx, gy] = this.activeGate();
    if (nx === gx && ny === gy) {
      const { trammel, felucca } = this.st.moons;
      if (felucca === trammel) {
        this.game.log('THE GATE FOLDS UPON ITSELF!');
      } else {
        const [dxg, dyg] = MOONGATES[felucca];
        st.party.x = dxg; st.party.y = dyg;
        this.game.log('THROUGH THE MOONGATE...');
        SFX.gate();
      }
    }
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
      this.clearPrompt();
      h(key);
      return;
    }
    if (this.peering) { this.peering = false; return; }
    if (key in DIRS) {
      const [dx, dy] = DIRS[key];
      this.tryMove(dx, dy);
      return;
    }
    switch (key) {
      case 'SPACE':
        g.log('PASS');
        this.passTurn();
        break;
      case 'A':
        this.ask('ATTACK-DIR?', (k) => {
          if (!(k in DIRS)) { g.log('HUH?'); return; }
          const [dx, dy] = DIRS[k];
          const [tx, ty] = this.wrap(this.st.party.x + dx, this.st.party.y + dy);
          const foe = this.st.monsters.find(m => m.x === tx && m.y === ty);
          if (foe) this.startCombat(foe);
          else { g.log('NOTHING TO ATTACK!'); this.passTurn(); }
        });
        break;
      case 'G': {
        const st = this.st;
        const ci = st.chests.findIndex(c => c.x === st.party.x && c.y === st.party.y);
        if (ci < 0) { g.log('NO CHEST HERE!'); break; }
        this.ask('WHO OPENS (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          const ms = st.party.members;
          if (!(i >= 0 && i < ms.length) || ms[i].hp <= 0) { g.log('NONE SUCH!'); return; }
          const ch = ms[i];
          const chest = st.chests.splice(ci, 1)[0];
          const trapChance = CLASSES[ch.cls].thiefly ? 0.12 : 0.35;
          if (chance(trapChance)) {
            if (rand(2) === 0) {
              g.log('POISON TRAP!');
              if (ch.status === 'G') ch.status = 'P';
            } else {
              g.log('BOMB TRAP!');
              this.hurt(ch, randInt(10, 30));
            }
          }
          ch.gold += chest.gold;
          g.log(`${chest.gold} GOLD!`);
          this.passTurn();
        });
        break;
      }
      case 'E': {
        const loc = locationAt(this.st.party.x, this.st.party.y);
        if (!loc || (loc.hidden && !this.dawnVisible())) { g.log('ENTER WHAT?'); break; }
        g.log(`ENTER ${loc.name}`);
        const townId = loc.id === 'lb' ? 'lbcastle' : loc.id === 'exodus' ? 'exoduscastle' : loc.id;
        if ((loc.type === 'town' || loc.type === 'castle') && TOWNS[townId]) {
          g.pushMode(new TownMode(g, townId));
        } else if (loc.type === 'dungeon' && DUNGEONS[loc.id]) {
          g.pushMode(new DungeonMode(g, loc.id));
        } else {
          g.log('...BUT THE GATES ARE NOT YET BUILT. (SOON!)');
        }
        break;
      }
      case 'C':
        this.ask('CAST-WHO (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          const ms = this.st.party.members;
          if (!(i >= 0 && i < ms.length) || ms[i].hp <= 0) { g.log('NONE SUCH!'); return; }
          beginCast(this, ms[i], { onDone: () => this.passTurn() });
        });
        break;
      case 'N': {
        const tools = this.st.party.tools;
        if (tools.powders < 1) { g.log('NO POWDERS!'); break; }
        tools.powders--;
        this.st.timeStop = (this.st.timeStop || 0) + 8;
        g.log('THE SANDS FREEZE TIME!');
        this.passTurn();
        break;
      }
      case 'X': {
        const st = this.st;
        if (st.party.transport === 'horse') {
          st.party.transport = 'foot';
          g.log('THE HORSE TROTS AWAY.');
        } else if (st.party.transport === 'ship') {
          const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
          let landed = false;
          for (const [dx, dy] of dirs) {
            const [lx, ly] = this.wrap(st.party.x + dx, st.party.y + dy);
            if (TERRAIN[terrainAt(lx, ly)].walk && !locationAt(lx, ly)) {
              st.ships.push({ x: st.party.x, y: st.party.y });
              st.party.transport = 'foot';
              st.party.x = lx; st.party.y = ly;
              g.log('THE PARTY GOES ASHORE.');
              landed = true;
              break;
            }
          }
          if (!landed) g.log('NO SHORE NEARBY!');
        } else {
          g.log('EXIT WHAT?');
        }
        this.passTurn();
        break;
      }
      case 'F': {
        const st = this.st;
        if (st.party.transport !== 'ship') { g.log('NO CANNONS AT HAND!'); break; }
        this.ask('FIRE-DIR?', (k) => {
          if (!(k in DIRS)) { g.log('HUH?'); return; }
          const [dx, dy] = DIRS[k];
          let cx = st.party.x, cy = st.party.y;
          for (let i = 0; i < 3; i++) {
            [cx, cy] = this.wrap(cx + dx, cy + dy);
            const foe = st.monsters.find(m => m.x === cx && m.y === cy);
            if (foe) {
              st.monsters.splice(st.monsters.indexOf(foe), 1);
              g.log(`BOOM! THE ${MONSTERS[foe.type].name} IS BLASTED APART!`);
              if (MONSTERS[foe.type].dropsShip) st.ships.push({ x: cx, y: cy });
              this.passTurn();
              return;
            }
            if (!st.flags.serpentGone && cx === SERPENT.x && cy === SERPENT.y) {
              g.log('THE CANNONBALL BOUNCES OFF THE GREAT SERPENT!');
              this.passTurn();
              return;
            }
          }
          g.log('THE SHOT SPLASHES HARMLESSLY.');
          this.passTurn();
        });
        break;
      }
      case 'O':
        this.askLine('OTHER COMMAND: ', (cmd) => this.otherCommand(cmd));
        break;
      case 'Y':
        this.askLine('YELL WHAT? ', (word) => {
          const st = this.st;
          const nearSerpent = Math.abs(st.party.x - SERPENT.x) + Math.abs(st.party.y - SERPENT.y) <= 2;
          if (word === 'EVOCARE' && nearSerpent && !st.flags.serpentGone) {
            if (!st.flags.evocare) { g.log('THE WORD RINGS HOLLOW IN THY UNTUTORED MOUTH.'); return; }
            const marked = livingMembers(st).every(m => m.marks.snake);
            if (!marked) { g.log('THE SERPENT STIRS NOT. THE PARTY LACKS ITS MARK.'); return; }
            st.flags.serpentGone = true;
            g.log('EVOCARE! THE GREAT EARTH SERPENT SINKS BENEATH THE WAVES!');
          } else {
            g.log(`"${word || '...'}!" ECHOES ACROSS THE LAND.`);
          }
        });
        break;
      case 'R':
        equipFlow(this, 'READY', 'weapons', 'weapon');
        break;
      case 'W':
        equipFlow(this, 'WEAR', 'armors', 'armor');
        break;
      case 'P':
        if (this.st.party.tools.gems > 0) {
          this.st.party.tools.gems--;
          this.peering = true;
          g.log('PEER AT A GEM: THE WORLD UNFOLDS...');
        } else {
          g.log('NO GEMS!');
        }
        break;
      case 'J':
        this.ask('GIVE ALL GOLD TO WHOM (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          const ms = this.st.party.members;
          if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); return; }
          let total = 0;
          for (const m of ms) { total += m.gold; m.gold = 0; }
          ms[i].gold = total;
          g.log(`${ms[i].name} HOLDS ${total} GOLD.`);
        });
        break;
      case 'M':
        this.ask('SWAP WHOM (1-4)? ', (a) => {
          const i = parseInt(a, 10) - 1;
          const ms = this.st.party.members;
          if (!(i >= 0 && i < ms.length)) { g.log('NONE SUCH!'); return; }
          this.ask('WITH WHOM (1-4)? ', (b) => {
            const j = parseInt(b, 10) - 1;
            if (!(j >= 0 && j < ms.length)) { g.log('NONE SUCH!'); return; }
            [ms[i], ms[j]] = [ms[j], ms[i]];
            g.log('THE ORDER SHIFTS.');
          });
        });
        break;
      case 'V':
        g.log(toggleSound() ? 'SOUND ON' : 'SOUND OFF');
        break;
      case 'Q':
        saveGame(this.st);
        g.log('QUIT & SAVE... DONE. PRESS ON!');
        break;
      case 'Z':
        this.ask('ZTATS OF WHOM (1-4)? ', (k) => {
          const i = parseInt(k, 10) - 1;
          const ms = this.st.party.members;
          if (i >= 0 && i < ms.length) g.pushMode(new ZtatsMode(g, i));
          else g.log('NONE SUCH!');
        });
        break;
      default:
        if (/^[A-Y]$/.test(key)) g.log(`${key}: NOT YET, WANDERER.`);
    }
  }

  // ---------- drawing ----------
  computeVisible() {
    const vis = [];
    for (let dy = -HALF; dy <= HALF; dy++) {
      const row = [];
      for (let dx = -HALF; dx <= HALF; dx++) {
        row.push(this.cellVisible(dx, dy));
      }
      vis.push(row);
    }
    return vis;
  }

  cellVisible(dx, dy) {
    if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) return true;
    const st = this.st;
    const steps = Math.max(Math.abs(dx), Math.abs(dy)) * 2;
    for (let i = 1; i < steps; i++) {
      const cx = Math.round((dx * i) / steps);
      const cy = Math.round((dy * i) / steps);
      if (cx === 0 && cy === 0) continue;
      if (cx === dx && cy === dy) break;
      if (this.opaque(st.party.x + cx, st.party.y + cy)) return false;
    }
    return true;
  }

  draw() {
    const s = this.game.screen;
    const g = this.game;
    s.clear();
    s.frame();

    if (this.peering) this.drawPeer();
    else this.drawViewport();
    this.drawPanel();
    s.drawConsole(g.blink);

    if (this.dead) {
      s.ctx.fillStyle = PALETTE[0];
      s.ctx.fillRect(VIEW.x + 16, VIEW.y + 60, VIEW.w - 32, 48);
      s.text('ALL ARE DEAD', VIEW.x + 42, VIEW.y + 72, 2);
      s.text('PRESS A KEY', VIEW.x + 46, VIEW.y + 90, 11);
    }
  }

  drawViewport() {
    const s = this.game.screen;
    const g = this.game;
    const st = this.st;
    const vis = this.computeVisible();
    const [gateX, gateY] = this.activeGate();

    for (let dy = -HALF; dy <= HALF; dy++) {
      for (let dx = -HALF; dx <= HALF; dx++) {
        const px = VIEW.x + (dx + HALF) * TILE_SIZE;
        const py = VIEW.y + (dy + HALF) * TILE_SIZE;
        if (!vis[dy + HALF][dx + HALF]) {
          drawTile(s.ctx, 'dark', px, py, 0);
          continue;
        }
        const [wx, wy] = this.wrap(st.party.x + dx, st.party.y + dy);
        let tile = TERRAIN[terrainAt(wx, wy)].tile;

        const loc = locationAt(wx, wy);
        if (loc && !(loc.hidden && !this.dawnVisible())) {
          tile = loc.type === 'town' ? 'town' : loc.type === 'castle' ? 'castle' : 'dungeon';
        }
        if (wx === gateX && wy === gateY) tile = 'moongate';
        if (wx === st.whirlpool.x && wy === st.whirlpool.y) tile = 'whirlpool';
        if (!st.flags.serpentGone && wx === SERPENT.x && wy === SERPENT.y) tile = 'serpent';
        if (st.chests.some(c => c.x === wx && c.y === wy)) tile = 'chest';
        if (st.ships.some(sh => sh.x === wx && sh.y === wy)) tile = 'ship_w';
        const mon = st.monsters.find(m => m.x === wx && m.y === wy);
        if (mon) tile = MONSTERS[mon.type].tile;

        drawTile(s.ctx, tile, px, py, g.animFrame);
      }
    }
    // the party figure, centered
    const centerX = VIEW.x + HALF * TILE_SIZE;
    const centerY = VIEW.y + HALF * TILE_SIZE;
    const t = this.st.party.transport;
    const figure = t === 'ship' ? `ship_${st.party.facing}`
                 : t === 'horse' ? `horse_${st.party.facing === 'e' ? 'e' : 'w'}`
                 : 'player';
    drawTile(s.ctx, figure, centerX, centerY, g.animFrame);
  }

  drawPeer() {
    // gem view: 2x2 px per tile, centered in the viewport
    const s = this.game.screen;
    const st = this.st;
    const colors = { '~': 6, '.': 5, ',': 5, 'T': 5, '^': 8, 'L': 2 };
    const scale = 2;
    const ox = VIEW.x + Math.floor((VIEW.w - WORLD_W * scale) / 2);
    const oy = VIEW.y + Math.floor((VIEW.h - WORLD_H * scale) / 2);
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        const ch = terrainAt(x, y);
        s.ctx.fillStyle = PALETTE[colors[ch] ?? 0];
        s.ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }
    for (const loc of LOCATIONS) {
      if (loc.hidden && !this.dawnVisible()) continue;
      s.ctx.fillStyle = loc.type === 'dungeon' ? PALETTE[0] : PALETTE[1];
      s.ctx.fillRect(ox + loc.x * scale, oy + loc.y * scale, scale, scale);
    }
    if (this.game.blink) {
      s.ctx.fillStyle = PALETTE[7];
      s.ctx.fillRect(ox + st.party.x * scale, oy + st.party.y * scale, scale, scale);
    }
  }

  drawPanel() {
    const s = this.game.screen;
    const st = this.st;
    const x = PANEL.x;
    let y = PANEL.y;

    st.party.members.forEach((m, i) => {
      const nameCol = m.status === 'D' || m.status === 'A' ? 11 : 1;
      s.text(`${i + 1} ${m.name.slice(0, 13)}`, x, y, nameCol);
      s.text(m.status, x + 152, y, m.status === 'G' ? 5 : m.status === 'P' ? 5 : 2);
      y += 9;
      s.text(`  HP${String(m.hp).padStart(4)} MP${String(m.mp).padStart(3)}`, x, y, 12);
      y += 12;
    });

    y = PANEL.y + 4 * 21 + 8;
    const food = st.party.members.reduce((t, m) => t + m.food, 0);
    const gold = st.party.members.reduce((t, m) => t + m.gold, 0);
    s.text(`FOOD ${String(food).padStart(5)}`, x, y, 7); y += 10;
    s.text(`GOLD ${String(gold).padStart(5)}`, x, y, 7); y += 12;

    const { trammel, felucca } = st.moons;
    s.text(`MOONS  T:${trammel} F:${felucca}`, x, y, 3); y += 10;
    s.text(`MOVES ${st.moves}`, x, y, 11);
  }
}
