// Tactical combat: party vs a monster group on an 11x11 battlefield.
import { VIEW, PANEL } from '../../engine/screen.js';
import { drawTile, TILE_SIZE } from '../../engine/tiles.js';
import { rand, randInt, chance } from '../../engine/rng.js';
import { MONSTERS } from '../../data/monsters.js';
import { WEAPONS, ARMORS } from '../../data/items.js';
import { TERRAIN } from '../../data/world.js';
import { TOWN_TERRAIN } from '../../data/towns.js';
import { battlefieldFor } from '../../data/battlefields.js';
import { CLASSES } from '../../data/classes.js';
import { beginCast } from '../magic.js';
import { SFX } from '../../engine/sound.js';

const DIRS = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

const FIGURES = {
  fighter: 'fig_fighter', barbarian: 'fig_fighter', paladin: 'fig_fighter', lark: 'fig_fighter',
  cleric: 'fig_cleric', druid: 'fig_cleric', illusionist: 'fig_cleric',
  wizard: 'fig_wizard', alchemist: 'fig_wizard',
  thief: 'fig_thief',
  ranger: 'player',
};

export class CombatMode {
  // encounter: { type, count } ; onEnd(result: 'victory'|'fled'|'dead', goldLeft)
  constructor(game, encounter, terrainChar, onEnd, opts = {}) {
    this.game = game;
    this.onEnd = onEnd;
    this.exoticsOnly = !!opts.exoticsOnly;
    this.def = MONSTERS[encounter.type];
    this.grid = battlefieldFor(terrainChar).map(r => r.split(''));

    this.fighters = []; // party units {ch, x, y, out}
    this.monsters = []; // {hp, x, y}
    this.chests = [];   // {x, y, gold}

    const members = game.state.party.members;
    for (let y = 0; y < 11; y++) {
      for (let x = 0; x < 11; x++) {
        const c = this.grid[y][x];
        if (c >= '1' && c <= '4') {
          const i = c.charCodeAt(0) - 49;
          if (members[i] && (members[i].status === 'G' || members[i].status === 'P')) {
            this.fighters.push({ ch: members[i], x, y, out: false });
          }
          this.grid[y][x] = '.';
        } else if (c >= 'A' && c <= 'H') {
          const i = c.charCodeAt(0) - 65;
          if (i < encounter.count) this.monsters.push({ hp: this.def.hp, x, y });
          this.grid[y][x] = '.';
        }
      }
    }
    this.turnIdx = 0;
    this.done = false;
  }

  enter() {
    this.game.log(`${this.def.name}S ATTACK!`);
    this.announceTurn();
  }

  get active() {
    return this.fighters[this.turnIdx];
  }

  announceTurn() {
    const a = this.active;
    if (a && !a.out && a.ch.hp > 0) this.game.log(`${a.ch.name}:`);
  }

  // ---------- helpers ----------
  unitAt(x, y) {
    const m = this.monsters.find(u => u.x === x && u.y === y);
    if (m) return { monster: m };
    const f = this.fighters.find(u => !u.out && u.ch.hp > 0 && u.x === x && u.y === y);
    if (f) return { fighter: f };
    return null;
  }

  terrAt(x, y) {
    const c = this.grid[y]?.[x];
    return TERRAIN[c] || TOWN_TERRAIN[c] || null;
  }

  walkable(x, y) {
    if (x < 0 || y < 0 || x > 10 || y > 10) return false;
    const t = this.terrAt(x, y);
    return t ? t.walk : false;
  }

  monsterWalkable(x, y) {
    if (x < 0 || y < 0 || x > 10 || y > 10) return false;
    const c = this.grid[y][x];
    if (this.def.aquatic && c === '~') return true;
    if (this.def.aquatic && !this.def.dropsShip) return c === '~'; // sea beasts stay wet
    const t = this.terrAt(x, y);
    return t ? t.walk : false;
  }

  opaqueAt(x, y) {
    const t = this.terrAt(x, y);
    return t ? t.opaque : false;
  }

  clearLine(x0, y0, x1, y1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
    for (let i = 1; i < steps; i++) {
      const cx = Math.round(x0 + ((x1 - x0) * i) / steps);
      const cy = Math.round(y0 + ((y1 - y0) * i) / steps);
      if (cx === x0 && cy === y0) continue;
      if (cx === x1 && cy === y1) break;
      if (this.opaqueAt(cx, cy)) return false;
      if (this.unitAt(cx, cy)) return false;
    }
    return true;
  }

  // magic.js prompt interface
  ask(text, handler) {
    this.prompt = { handler };
    this.game.screen.inputEcho = text;
  }

  // ---------- party actions ----------
  onKey(key) {
    if (this.done) return;
    if (this.prompt) {
      const h = this.prompt.handler;
      this.prompt = null;
      this.game.screen.inputEcho = null;
      h(key);
      return;
    }
    if (this.await) { this.handleAwait(key); return; }
    const a = this.active;
    if (!a || a.out || a.ch.hp <= 0) { this.nextTurn(); return; }

    if (key in DIRS) {
      const [dx, dy] = DIRS[key];
      this.moveFighter(a, dx, dy);
    } else if (key === 'A') {
      this.game.screen.inputEcho = 'ATTACK-DIR?';
      this.await = 'attack';
      return;
    } else if (key === 'SPACE') {
      this.game.log('PASS');
      this.nextTurn();
    } else if (key === 'G') {
      this.getChest(a);
    } else if (key === 'C') {
      beginCast(this, a.ch, { combat: this, onDone: () => this.nextTurn() });
    } else if (key === 'N') {
      const tools = this.game.state.party.tools;
      if (tools.powders < 1) { this.game.log('NO POWDERS!'); return; }
      tools.powders--;
      this.timeStop = (this.timeStop || 0) + 8;
      this.game.log('THE SANDS FREEZE TIME!');
      this.nextTurn();
    }
  }

  handleAwait(key) {
    const a = this.active;
    this.game.screen.inputEcho = null;
    const mode = this.await;
    this.await = null;
    if (mode === 'attack' && key in DIRS) {
      const [dx, dy] = DIRS[key];
      this.attack(a, dx, dy);
    } else {
      this.game.log('HUH?');
    }
  }

  moveFighter(f, dx, dy) {
    const nx = f.x + dx, ny = f.y + dy;
    if (nx < 0 || ny < 0 || nx > 10 || ny > 10) {
      f.out = true;
      this.game.log(`${f.ch.name} FLEES THE FIELD!`);
      this.nextTurn();
      return;
    }
    if (!this.walkable(nx, ny) || this.unitAt(nx, ny)) {
      this.game.log('BLOCKED!');
      this.nextTurn();
      return;
    }
    f.x = nx; f.y = ny;
    if (this.grid[ny][nx] === 'L' && !f.ch.marks.fire) {
      f.ch.hp = Math.max(0, f.ch.hp - 25);
      this.game.log('LAVA BURNS!');
      if (f.ch.hp === 0) this.fall(f);
    }
    this.nextTurn();
  }

  attack(f, dx, dy) {
    const w = WEAPONS[f.ch.weapon];
    const range = w.ranged ? 9 : 1;
    let tx = f.x, ty = f.y, hitUnit = null;
    for (let i = 0; i < range; i++) {
      tx += dx; ty += dy;
      if (tx < 0 || ty < 0 || tx > 10 || ty > 10) break;
      if (this.opaqueAt(tx, ty)) break;
      const u = this.unitAt(tx, ty);
      if (u) { hitUnit = u; break; }
    }
    if (!hitUnit || !hitUnit.monster) {
      this.game.log('THY BLOW MEETS ONLY AIR!');
      this.nextTurn();
      return;
    }
    // thrown dagger is gone
    const dist = Math.abs(tx - f.x) + Math.abs(ty - f.y);
    if (w.throwOnce && dist > 1) {
      f.ch.weapons.dagger--;
      if (f.ch.weapons.dagger <= 0) f.ch.weapon = 'hands';
      this.game.log('THE DAGGER FLIES AWAY!');
    }
    const m = hitUnit.monster;
    const hitChance = Math.min(90, 40 + f.ch.dex / 2);
    if (!chance(hitChance / 100)) {
      this.game.log('MISSED!');
      SFX.miss();
      this.nextTurn();
      return;
    }
    let dmg = randInt(1, w.dmg) + Math.floor(f.ch.str / 4) + f.ch.level;
    if (this.exoticsOnly && f.ch.weapon !== 'exotic') {
      dmg = randInt(0, 2);
      this.game.log('THE BLOW GLANCES OFF UNEARTHLY HIDE!');
    }
    m.hp -= dmg;
    if (m.hp <= 0) {
      this.slayMonster(m, f.ch);
      if (this.done) return;
    } else {
      this.game.log(`HIT! (${dmg})`);
      SFX.hit();
    }
    this.nextTurn();
  }

  slayMonster(m, killer) {
    if (!this.monsters.includes(m)) return;
    this.game.log(`${this.def.name} KILLED! (+${this.def.xp} XP)`);
    if (killer) killer.xp = Math.min(2500, killer.xp + this.def.xp);
    this.chests.push({ x: m.x, y: m.y, gold: randInt(1, this.def.gold) + this.def.gold });
    this.monsters.splice(this.monsters.indexOf(m), 1);
    if (this.monsters.length === 0 && !this.done) this.victory();
  }

  casterUnit(ch) {
    return this.fighters.find(f => f.ch === ch);
  }

  spellMissile(ch, power, done) {
    const f = this.casterUnit(ch);
    this.ask('SPELL-DIR? ', (k) => {
      if (!(k in DIRS)) { this.game.log('THE MAGIC DISSIPATES.'); done(); return; }
      const [dx, dy] = DIRS[k];
      let tx = f.x, ty = f.y;
      for (let i = 0; i < 10; i++) {
        tx += dx; ty += dy;
        if (tx < 0 || ty < 0 || tx > 10 || ty > 10 || this.opaqueAt(tx, ty)) break;
        const u = this.unitAt(tx, ty);
        if (u?.monster) {
          const dmg = randInt(Math.floor(power / 2), power);
          u.monster.hp -= dmg;
          this.game.log(`THE BOLT STRIKES! (${dmg})`);
          if (u.monster.hp <= 0) this.slayMonster(u.monster, ch);
          done();
          return;
        }
        if (u) break; // a friend blocks the line
      }
      this.game.log('THE BOLT FLIES WIDE!');
      done();
    });
  }

  spellDeathBolt(ch, done) {
    const f = this.casterUnit(ch);
    this.ask('SPELL-DIR? ', (k) => {
      if (!(k in DIRS)) { this.game.log('THE MAGIC DISSIPATES.'); done(); return; }
      const [dx, dy] = DIRS[k];
      let tx = f.x, ty = f.y;
      for (let i = 0; i < 10; i++) {
        tx += dx; ty += dy;
        if (tx < 0 || ty < 0 || tx > 10 || ty > 10 || this.opaqueAt(tx, ty)) break;
        const u = this.unitAt(tx, ty);
        if (u?.monster) {
          if (chance(0.75)) this.slayMonster(u.monster, ch);
          else this.game.log('THE FOE SHRUGS OFF DEATH!');
          done();
          return;
        }
        if (u) break;
      }
      this.game.log('DEATH FINDS NO TARGET.');
      done();
    });
  }

  getChest(f) {
    const i = this.chests.findIndex(c => c.x === f.x && c.y === f.y);
    if (i < 0) { this.game.log('NO CHEST HERE!'); this.nextTurn(); return; }
    const c = this.chests.splice(i, 1)[0];
    this.openChest(f.ch, c.gold);
    this.nextTurn();
  }

  openChest(ch, gold) {
    const trapChance = CLASSES[ch.cls].thiefly ? 0.12 : 0.35;
    if (chance(trapChance)) {
      const trap = rand(2);
      if (trap === 0) {
        this.game.log('POISON TRAP!');
        if (ch.status === 'G') ch.status = 'P';
      } else {
        this.game.log('BOMB TRAP!');
        ch.hp = Math.max(0, ch.hp - randInt(10, 30));
        if (ch.hp === 0) { ch.status = 'D'; this.game.log(`${ch.name} HAS FALLEN!`); }
      }
    }
    ch.gold += gold;
    this.game.log(`${gold} GOLD!`);
  }

  fall(f) {
    f.ch.status = 'D';
    this.game.log(`${f.ch.name} HAS FALLEN!`);
  }

  // ---------- turn sequencing ----------
  nextTurn() {
    if (this.done) return;
    // end conditions for the party side
    const anyIn = this.fighters.some(f => !f.out && f.ch.hp > 0);
    if (!anyIn) { this.retreat(); return; }

    this.turnIdx++;
    while (this.turnIdx < this.fighters.length) {
      const f = this.fighters[this.turnIdx];
      if (!f.out && f.ch.hp > 0) { this.announceTurn(); return; }
      this.turnIdx++;
    }
    // monsters act, then back to the top
    this.monsterTurn();
    if (this.done) return;
    this.turnIdx = 0;
    while (this.turnIdx < this.fighters.length) {
      const f = this.fighters[this.turnIdx];
      if (!f.out && f.ch.hp > 0) { this.announceTurn(); return; }
      this.turnIdx++;
    }
    this.retreat();
  }

  monsterTurn() {
    if (this.timeStop > 0) {
      this.timeStop--;
      return;
    }
    for (const m of this.monsters) {
      const targets = this.fighters.filter(f => !f.out && f.ch.hp > 0);
      if (targets.length === 0) { this.retreat(); return; }
      let best = targets[0], bd = 99;
      for (const t of targets) {
        const d = Math.abs(t.x - m.x) + Math.abs(t.y - m.y);
        if (d < bd) { bd = d; best = t; }
      }
      if (bd === 1) {
        this.monsterStrike(m, best);
        continue;
      }
      if (this.def.ranged && bd <= 6 && chance(0.4) && this.clearLine(m.x, m.y, best.x, best.y)) {
        this.monsterStrike(m, best, true);
        continue;
      }
      // step toward target
      const dx = Math.sign(best.x - m.x), dy = Math.sign(best.y - m.y);
      const tryOrder = Math.abs(best.x - m.x) >= Math.abs(best.y - m.y)
        ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [sx, sy] of tryOrder) {
        if (sx === 0 && sy === 0) continue;
        const nx = m.x + sx, ny = m.y + sy;
        if (this.monsterWalkable(nx, ny) && !this.unitAt(nx, ny)) { m.x = nx; m.y = ny; break; }
      }
    }
  }

  monsterStrike(m, f, ranged = false) {
    const ch = f.ch;
    const def = ARMORS[ch.armor].def;
    const hitChance = Math.max(15, 50 + this.def.tier * 5 - ch.dex / 2 - def / 2);
    if (!chance(hitChance / 100)) {
      this.game.log(`${this.def.name} MISSES ${ch.name}.`);
      return;
    }
    const dmg = randInt(1, this.def.dmg) + this.def.tier * 2;
    ch.hp = Math.max(0, ch.hp - dmg);
    SFX.ouch();
    this.game.log(`${this.def.name} ${ranged ? 'STRIKES' : 'HITS'} ${ch.name}! (${dmg})`);
    if (this.def.steals && chance(0.4)) {
      const loss = Math.min(ch.food, randInt(5, 25));
      ch.food -= loss;
      this.game.log('FOOD STOLEN!');
    }
    if (ch.hp === 0) this.fall(f);
  }

  victory() {
    this.done = true;
    const left = this.chests.reduce((t, c) => t + c.gold, 0);
    this.game.log('VICTORY!');
    SFX.victory();
    this.game.popMode();
    this.onEnd('victory', left);
  }

  retreat() {
    this.done = true;
    const anyAlive = this.fighters.some(f => f.ch.hp > 0);
    this.game.popMode();
    this.onEnd(anyAlive ? 'fled' : 'dead', 0);
  }

  // ---------- drawing ----------
  draw() {
    const s = this.game.screen;
    const g = this.game;
    s.clear();
    s.frame();

    for (let y = 0; y < 11; y++) {
      for (let x = 0; x < 11; x++) {
        drawTile(s.ctx, this.terrAt(x, y).tile, VIEW.x + x * TILE_SIZE, VIEW.y + y * TILE_SIZE, g.animFrame);
      }
    }
    for (const c of this.chests) {
      drawTile(s.ctx, 'chest', VIEW.x + c.x * TILE_SIZE, VIEW.y + c.y * TILE_SIZE, 0);
    }
    for (const m of this.monsters) {
      drawTile(s.ctx, this.def.tile, VIEW.x + m.x * TILE_SIZE, VIEW.y + m.y * TILE_SIZE, g.animFrame);
    }
    this.fighters.forEach((f, i) => {
      if (f.out || f.ch.hp <= 0) return;
      if (i === this.turnIdx && !g.blink) return; // active figure blinks
      drawTile(s.ctx, FIGURES[f.ch.cls] || 'player', VIEW.x + f.x * TILE_SIZE, VIEW.y + f.y * TILE_SIZE, g.animFrame);
    });

    // panel
    const x = PANEL.x;
    let y = PANEL.y;
    this.game.state.party.members.forEach((m, i) => {
      const f = this.fighters.find(u => u.ch === m);
      const activeHere = f && this.fighters[this.turnIdx] === f;
      s.text(`${activeHere ? '>' : ' '}${m.name.slice(0, 12)}`, x, y, m.hp > 0 ? (activeHere ? 7 : 1) : 11);
      y += 9;
      s.text(`  HP${String(m.hp).padStart(4)} ${m.status}`, x, y, 12);
      y += 12;
    });
    y += 6;
    s.text(`FOES: ${this.monsters.length} ${this.def.name}`, x, y, 2); y += 12;
    s.text('A)TK C)AST G)ET', x, y, 11); y += 9;
    s.text('N)EGATE ARROWS MOVE', x, y, 11); y += 9;
    s.text('EDGE TO FLEE', x, y, 11);

    s.drawConsole(g.blink);
  }
}
