// 한 번의 질주(Run) = 시뮬레이션 + 렌더. DOM 을 모르고, 입력은 jump()/slide() 로만 받는다.
import { PHYS, RUN, ITEM_DUR, ENDLESS, PX_PER_M, VIEW_H } from '../data/balance.js';
import { T, BIOMES, BIOME_CYCLE } from '../data/palette.js';
import { CHAPTERS } from '../data/stages.js';
import { RUN_ITEMS, MATERIALS } from '../data/items.js';
import { pickPattern } from './patterns.js';
import { createRng, hashStr } from '../core/rng.js';
import { Pool } from '../core/pool.js';
import { baseMods, applyPassive, makeActor } from './skills.js';
import * as art from './art.js';
import { sfx } from '../core/audio.js';

const H = VIEW_H, GY = PHYS.groundY, PX = PHYS.playerX;
const ITEM_KINDS = ['magnet', 'giant', 'charge', 'shield'];
// 엔티티 그룹
const G_OB = 0, G_GATE = 1, G_RUNE = 2, G_COIN = 3, G_BIG = 4, G_POTION = 5, G_ITEM = 6, G_MAT = 7, G_FINISH = 8;

const mkEnt = () => ({ g: 0, k: '', sub: '', x: 0, y: 0, w: 0, h: 0, dead: false, mag: false });
const mkPart = () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, c: '#fff', s: 4 });
const mkText = () => ({ x: 0, y: 0, t: 0, str: '', c: '#fff' });
const mkPlat = () => ({ x: 0, y: 0, w: 0 });

const FONT_NUM = '900 34px Cinzel, "Noto Serif KR", serif';
const FONT_SM = '700 13px Cinzel, "Noto Sans KR", sans-serif';
const FONT_KR = '900 15px "Noto Sans KR", sans-serif';
const FONT_BANNER = '900 44px "Noto Serif KR", serif';

export class Run {
  /**
   * @param {object} o
   *  mode: 'story'|'endless', stage?, runners:[{def,lv,hp,power,cdMul}], support?, pet?, boosters:{id:bool}, g: CanvasRenderingContext2D
   */
  constructor(o) {
    this.o = o;
    this.g = o.g;
    this.mode = o.mode;
    this.stage = o.stage || null;
    this.rng = createRng(this.stage ? hashStr(this.stage.id) : (Math.random() * 2 ** 31) | 0);
    this.W = 960; this.scale = 1;
    this.biomeId = this.stage ? CHAPTERS[this.stage.ch - 1].biome : BIOME_CYCLE[0];
    this.prevBiome = null; this.fade = 0;

    this.ents = new Pool(mkEnt, 320);
    this.parts = new Pool(mkPart, 240);
    this.texts = new Pool(mkText, 24);
    this.plats = new Pool(mkPlat, 24);
    this.grounds = [{ x0: -2000, x1: 1400 }];
    this.genX = 1400;
    this.lastPotion = 0; this.lastItem = 0;
    this.finishX = this.stage ? this.stage.len * PX_PER_M : Infinity;
    this.finishPlaced = false;

    this.dist = 0; this.time = 0;
    this.speed = this.stage ? this.stage.speed : ENDLESS.speed0;
    this.drain = this.stage ? this.stage.drain : ENDLESS.drain0;
    this.score = 0; this.coins = 0; this.runeGot = 0; this.runeTotal = 0; this.hits = 0;
    this.mats = { iron: 0, crest: 0, sun: 0 };

    this.state = 'run'; this.endT = 0; this.cleared = false; this.reported = false;
    this.shake = 0; this.flash = 0; this.bannerT = 0; this.bannerStr = ''; this.bannerC = T.gules;
    this.inv = 0; this.shieldT = 0; this.chargeT = 0; this.giantT = 0; this.magnetT = 0; this.goldT = 0; this.burnT = 0;
    this.giantS = 1; this.jumpBuf = 0;
    this.p = { y: GY, vy: 0, jumps: 0, ground: true, slide: false, slideHeld: false, rescue: false, anim: 0 };
    this.petY = GY - 90;

    this.runners = o.runners; this.ri = 0;
    this.relay = !!(o.boosters.relay && this.runners.length > 1);
    this.setupRunner(0);
    this.hp = this.maxHp;
    this.blocks = this.mods.startBlock;
    if (o.boosters.startCharge) this.startCharge(5);
    this.banner('출정!', T.azure);

    this.onEnd = null;
    this.builder = makeBuilder(this);
    // 매 프레임 새 함수를 만들지 않도록 미리 바인딩
    this._deadEnt = (e) => e.dead || e.x + e.w < this.dist - 200;
    this._deadPart = (p) => p.life <= 0;
    this._deadText = (t) => t.t <= 0;
    this._deadPlat = (p) => p.x + p.w < this.dist - 200;
    this._hudScore = -1; this._hudScoreStr = '0';
  }

  setupRunner(i) {
    const r = this.runners[i], o = this.o, b = o.boosters;
    const m = baseMods();
    applyPassive(m, r.def.main, r.power);
    if (o.support) applyPassive(m, o.support.def.support, o.support.power);
    if (o.pet) applyPassive(m, o.pet.def.ability, o.pet.power);
    if (b.fortune) m.coinMul += 0.25;
    this.mods = m;
    this.maxHp = Math.round(r.hp * m.hpMul + m.startHp + (b.vigor ? 30 : 0));
    this.actors = [];
    const a1 = makeActor(r.def.main, r.power, r.cdMul);
    if (a1) this.actors.push(a1);
    if (o.pet) { const a2 = makeActor(o.pet.def.ability, o.pet.power, o.pet.cdMul); if (a2) this.actors.push(a2); }
    this.pickR = b.lodestone ? RUN.lodestoneR * m.magnetMul : RUN.pickupR;
    this.runner = r;
    this.reviveUsed = false;
  }

  resize(W, scale) { this.W = W; this.scale = scale; }

  // ── 입력 ──────────────────────────────
  jump() {
    if (this.state !== 'run') return;
    const p = this.p;
    if (p.rescue) return;
    if (p.ground) { p.vy = PHYS.jumpV; p.ground = false; p.jumps = 1; p.slideHeld = false; sfx.jump(); }
    else if (p.jumps < this.mods.maxJumps) { p.vy = PHYS.airJumpV; p.jumps++; sfx.jump(); this.burst(this.dist + PX, p.y, 6, T.argent, 120); }
    else this.jumpBuf = PHYS.jumpBuffer;
  }
  slide(on) { this.p.slideHeld = on; }

  // ── 스킬 API (skills.js 에서 호출) ────────────
  setShield(d) { this.shieldT = Math.max(this.shieldT, d); this.popText('성광의 방패', T.or); }
  startCharge(d) { this.chargeT = Math.max(this.chargeT, d); this.popText('기마 돌격!', T.or); }
  goldTouch(d) { this.goldT = Math.max(this.goldT, d); this.magnetT = Math.max(this.magnetT, d); this.popText('왕실 금고', T.or); }
  burn(d) { this.burnT = Math.max(this.burnT, d); }
  heal(n) { if (this.state !== 'run') return; this.hp = Math.min(this.maxHp, this.hp + n); this.popText(`+${Math.round(n)}`, T.vert); sfx.heal(); }
  addBlock() { if (this.blocks < 3) this.blocks++; }
  magnet(d) { this.magnetT = Math.max(this.magnetT, d); }
  coinLine(w) {
    const x0 = this.dist + this.W * 0.55, n = Math.round(10 * w);
    for (let i = 0; i < n; i++) this.pick('coin', x0 + i * 40, GY - 190 - Math.sin(i * 0.5) * 20);
  }

  level() {
    return this.stage ? this.stage.level : Math.min(1, (this.dist / PX_PER_M / 1000) * ENDLESS.levelPerKm);
  }

  // ── 생성 ──────────────────────────────
  spawn(g, k, x, y, w, h, sub = '') {
    const e = this.ents.get();
    e.g = g; e.k = k; e.sub = sub; e.x = x; e.y = y; e.w = w; e.h = h; e.dead = false; e.mag = false;
    return e;
  }
  pick(k, cx, cy, sub) {
    const s = art.pickSize(k);
    const g = k === 'rune' ? G_RUNE : k === 'coin' ? G_COIN : k === 'bigcoin' ? G_BIG : k === 'potion' ? G_POTION : k === 'item' ? G_ITEM : G_MAT;
    if (g === G_RUNE) this.runeTotal++;
    return this.spawn(g, k, cx - s / 2, cy - s / 2, s, s, sub);
  }
  extendGround(x) { const last = this.grounds[this.grounds.length - 1]; if (last.x1 < x) last.x1 = x; }
  pit(x, w) {
    const last = this.grounds[this.grounds.length - 1];
    last.x1 = Math.max(last.x0, x);
    this.grounds.push({ x0: x + w, x1: x + w });
  }

  gen() {
    const x = this.genX;
    if (x >= this.finishX - 700) {
      if (!this.finishPlaced) {
        this.finishPlaced = true;
        this.extendGround(this.finishX + 5000);
        for (let rx = x + 80; rx < this.finishX - 40; rx += 56) this.pick('rune', rx, GY - 22);
        this.spawn(G_FINISH, 'finish', this.finishX, GY - 230, 160, 230);
      }
      this.genX = Infinity;
      return;
    }
    const lvl = this.level();
    const gap = 150 + this.rng() * 170 * (1 - lvl * 0.45);
    this.extendGround(x + gap);
    this.extras(x + gap * 0.5);
    const pat = pickPattern(this.rng, lvl);
    this.builder.at(x + gap);
    pat.build(this.builder);
    this.genX = x + gap + pat.len;
    this.extendGround(this.genX);
  }

  // 패턴 사이 평지에 물약 · 아이템 · 강화 재료
  extras(x) {
    const st = this.stage;
    const potionEvery = (st ? st.potionEvery : ENDLESS.potionEvery) * PX_PER_M;
    if (x - this.lastPotion >= potionEvery) { this.lastPotion = x; this.pick('potion', x, GY - 60); return; }
    const itemEvery = (st ? st.itemEvery : ENDLESS.itemEvery) * PX_PER_M;
    if (x - this.lastItem >= itemEvery && this.rng() < 0.5) {
      this.lastItem = x; this.pick('item', x, GY - 70, ITEM_KINDS[(this.rng() * 4) | 0]); return;
    }
    const r = this.rng() / this.mods.matMul;
    const sunOk = st ? st.boss : x > 2000 * PX_PER_M;
    if (sunOk && r < 0.004) this.pick('mat', x, GY - 50, 'sun');
    else if (r < 0.02) this.pick('mat', x, GY - 50, 'crest');
    else if (r < 0.08) this.pick('mat', x, GY - 50, 'iron');
  }

  // ── 시뮬레이션 ──────────────────────────
  step(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.5);
    if (this.flash > 0) this.flash -= dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.fade > 0) this.fade -= dt;
    this.updateFx(dt);

    if (this.state === 'end') {
      this.endT += dt;
      if (this.cleared) { this.dist += this.speed * dt; this.p.anim += dt * 1.2; }
      else { this.p.vy += PHYS.gravity * 0.3 * dt; }
      if (this.endT > 1.7 && !this.reported) { this.reported = true; if (this.onEnd) this.onEnd(this.result()); }
      return;
    }

    const m = this.mods, p = this.p;
    // 원정 모드 난이도 상승
    if (!this.stage) {
      const km = this.dist / PX_PER_M / 1000;
      this.speed = Math.min(ENDLESS.speedMax, ENDLESS.speed0 + km * ENDLESS.speedPerKm);
      this.drain = Math.min(ENDLESS.drainMax, ENDLESS.drain0 + km * ENDLESS.drainPerKm);
      const bi = BIOME_CYCLE[Math.floor(this.dist / PX_PER_M / ENDLESS.biomeEvery) % BIOME_CYCLE.length];
      if (bi !== this.biomeId) { this.prevBiome = this.biomeId; this.biomeId = bi; this.fade = 1.2; this.banner(BIOMES[bi].name, T.purpure); }
    }
    const spd = this.speed * (this.chargeT > 0 ? 1.7 : 1);
    const dx = spd * dt;
    this.dist += dx;
    this.score += (dx / PX_PER_M) * RUN.meterScore * m.scoreMul;
    p.anim += dt * (spd / 430);

    // 타이머
    if (this.inv > 0) this.inv -= dt;
    if (this.shieldT > 0) this.shieldT -= dt;
    if (this.chargeT > 0) this.chargeT -= dt;
    if (this.giantT > 0) this.giantT -= dt;
    if (this.magnetT > 0) this.magnetT -= dt;
    if (this.goldT > 0) this.goldT -= dt;
    if (this.burnT > 0) { this.burnT -= dt; if (Math.random() < 0.5) this.burst(this.dist + PX + 120 + Math.random() * 260, GY - Math.random() * 60, 1, T.gules, 60); }
    if (this.jumpBuf > 0) this.jumpBuf -= dt;
    const targetS = this.giantT > 0 ? 1.7 : 1;
    this.giantS += (targetS - this.giantS) * Math.min(1, dt * 8);

    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      a.t -= dt;
      if (a.t <= 0) { a.t += a.cd; a.fire(this); }
    }

    // 흑안개의 냉기
    this.hp -= this.drain * m.drainMul * dt;

    // 기사 물리
    const wx = this.dist + PX;
    if (p.rescue) {
      p.y += (GY - 170 - p.y) * Math.min(1, dt * 6); p.vy = 0;
      if (this.groundAt(wx) && p.y < GY - 120) { p.rescue = false; p.jumps = 1; }
    } else {
      const prevY = p.y;
      p.vy += (PHYS.gravity + (p.slideHeld && !p.ground ? PHYS.fastFall : 0)) * dt;
      p.y += p.vy * dt;
      const surf = p.vy >= 0 ? this.surfaceY(wx, prevY, p.y) : null;
      if (surf !== null) {
        if (!p.ground) this.burst(wx, surf, 4, 'rgba(238,233,222,.6)', 80);
        p.y = surf; p.vy = 0; p.ground = true; p.jumps = 0;
        if (this.jumpBuf > 0) { this.jumpBuf = 0; this.jump(); }
      } else if (p.ground) { p.ground = false; if (p.jumps < 1) p.jumps = 1; }
      p.slide = p.slideHeld && p.ground;
      if (p.y > H + 80) {
        p.rescue = true; this.inv = 1.5;
        this.damage(RUN.pitPenalty, true);
        this.popText('구출!', T.argent);
      }
    }
    // 생성
    while (this.genX < this.dist + this.W + 400) this.gen();
    while (this.grounds.length > 1 && this.grounds[0].x1 < this.dist - 400) this.grounds.shift();

    this.collide(dt, wx);

    this.ents.sweep(this._deadEnt);
    this.plats.sweep(this._deadPlat);

    if (this.hp <= 0) this.knockedOut();
  }

  groundAt(wx) {
    const G = this.grounds;
    for (let i = 0; i < G.length; i++) if (wx + 8 > G[i].x0 && wx - 8 < G[i].x1) return true;
    return false;
  }

  surfaceY(wx, prevY, y) {
    let best = null;
    if (prevY <= GY + 0.5 && y >= GY && this.groundAt(wx)) best = GY;
    const L = this.plats.live;
    for (let i = 0; i < L.length; i++) {
      const pl = L[i];
      if (wx + 8 > pl.x && wx - 8 < pl.x + pl.w && prevY <= pl.y + 0.5 && y >= pl.y && (best === null || pl.y < best)) best = pl.y;
    }
    return best;
  }

  collide(dt, wx) {
    const p = this.p, s = this.giantS;
    const hw = PHYS.halfW * s, ph = (p.slide ? PHYS.slideH : PHYS.standH) * s;
    const L = wx - hw, R = wx + hw, Tp = p.y - ph, B = p.y;
    const pcy = p.y - ph / 2;
    const magR = this.magnetT > 0 ? RUN.magnetR * this.mods.magnetMul : this.pickR;
    const magR2 = magR * magR;
    const smashing = this.shieldT > 0 || this.chargeT > 0 || this.giantT > 0;
    const k = Math.min(1, dt * 14);
    const E = this.ents.live;
    for (let i = 0; i < E.length; i++) {
      const e = E[i];
      if (e.dead) continue;
      const g = e.g;
      if (g >= G_RUNE && g <= G_MAT) {
        const cx = e.x + e.w / 2, cy = e.y + e.h / 2, ddx = wx - cx, ddy = pcy - cy;
        if (e.mag || (cx > wx - 60 && ddx * ddx + ddy * ddy < magR2)) { e.mag = true; e.x += ddx * k; e.y += ddy * k; }
        if (e.x < R && e.x + e.w > L && e.y < B && e.y + e.h > Tp) this.collect(e);
      } else if (g === G_OB || g === G_GATE) {
        if (this.burnT > 0 && e.x < wx + 420 && e.x + e.w > wx) { this.smash(e, T.gules); continue; }
        // 판정은 살짝 관대하게(4px)
        if (e.x + 4 < R && e.x + e.w - 4 > L && e.y + 4 < B && e.y + e.h - 2 > Tp) {
          if (smashing) this.smash(e, T.or);
          else if (this.inv > 0) { /* 피격 직후 무적 */ }
          else if (this.blocks > 0) { this.blocks--; this.smash(e, T.argent); this.popText('방어!', T.argent); }
          else { this.damage(RUN.dmg * (this.stage ? this.stage.dmgScale : 1 + this.level() * ENDLESS.dmgPerLevel)); e.dead = true; this.burst(e.x + e.w / 2, e.y + e.h / 2, 8, this.biome().wood, 220); }
        }
      } else if (g === G_FINISH && wx >= e.x + 60) {
        this.end(true);
      }
    }
  }

  collect(e) {
    e.dead = true;
    const m = this.mods;
    switch (e.g) {
      case G_RUNE:
        this.runeGot++;
        if (this.goldT > 0) { this.coins += RUN.coinValue; this.score += RUN.coinScore * m.scoreMul; sfx.coin(); }
        else { this.score += RUN.runeScore * m.runeMul * m.scoreMul; sfx.rune(); }
        break;
      case G_COIN: this.coins += RUN.coinValue; this.score += RUN.coinScore * m.scoreMul; sfx.coin(); break;
      case G_BIG: this.coins += RUN.bigCoin; this.score += 50 * m.scoreMul; sfx.coin(); this.popText(`+${RUN.bigCoin}`, T.or); break;
      case G_POTION: this.heal(RUN.potionHeal * m.potionMul); break;
      case G_ITEM: {
        const d = m.itemDurMul;
        if (e.sub === 'magnet') this.magnetT = Math.max(this.magnetT, ITEM_DUR.magnet * d);
        else if (e.sub === 'giant') this.giantT = Math.max(this.giantT, ITEM_DUR.giant * d);
        else if (e.sub === 'charge') this.chargeT = Math.max(this.chargeT, ITEM_DUR.charge * d);
        else this.addBlock();
        this.popText(RUN_ITEMS[e.sub].name, T.or); sfx.item();
        this.burst(e.x, e.y, 10, T.or, 200);
        break;
      }
      case G_MAT: this.mats[e.sub] += 1; this.popText(MATERIALS[e.sub].name, T.argent); sfx.item(); break;
    }
  }

  smash(e, color) {
    e.dead = true;
    this.score += RUN.smashScore * this.mods.scoreMul;
    this.burst(e.x + e.w / 2, Math.max(e.y + e.h / 2, GY - 120), 12, color, 320);
    this.shake = Math.max(this.shake, 0.25);
    sfx.smash();
  }

  damage(n, isPit = false) {
    this.hp -= n * this.mods.dmgMul;
    this.hits++;
    if (!isPit) this.inv = RUN.invulnAfterHit;
    this.shake = 0.6; this.flash = 0.25;
    this.popText(`-${Math.round(n * this.mods.dmgMul)}`, T.gules);
    sfx.hit();
  }

  knockedOut() {
    if (this.mods.revive && !this.reviveUsed) {
      this.reviveUsed = true; this.hp = this.maxHp * this.mods.revive; this.inv = 2;
      this.banner('부활!', T.sable); sfx.relay(); return;
    }
    if (this.relay && this.ri === 0) {
      this.relay = false; this.ri = 1;
      this.setupRunner(1);
      this.hp = this.maxHp; this.inv = 2.5; this.blocks = Math.max(this.blocks, this.mods.startBlock);
      this.banner(`교대! ${this.runner.def.name}`, T.azure); sfx.relay(); return;
    }
    this.hp = 0;
    this.end(false);
  }

  end(cleared) {
    if (this.state !== 'run') return;
    this.state = 'end'; this.cleared = cleared; this.endT = 0;
    if (cleared) { this.banner('정복!', T.or); sfx.clear(); }
    else { this.banner(this.stage ? '쓰러짐' : '원정 종료', T.gules); this.p.vy = -300; }
  }

  abort() { this.end(false); this.endT = 99; }

  result() {
    const ratio = this.runeTotal ? this.runeGot / this.runeTotal : 0;
    return {
      mode: this.mode,
      stageId: this.stage ? this.stage.id : null,
      cleared: this.cleared,
      score: Math.floor(this.score),
      distM: Math.floor(this.dist / PX_PER_M),
      coins: Math.floor((this.coins + (this.dist / PX_PER_M) * RUN.distCoinPerM) * this.mods.coinMul),
      runeRatio: ratio,
      mats: { ...this.mats },
      hits: this.hits,
      stars: this.cleared ? 1 + (ratio >= 0.6 ? 1 : 0) + (ratio >= 0.85 ? 1 : 0) : 0,
    };
  }

  // ── 연출 ──────────────────────────────
  biome() { return BIOMES[this.biomeId]; }
  banner(str, c) { this.bannerStr = str; this.bannerC = c; this.bannerT = 1.4; }
  popText(str, c) {
    const t = this.texts.get();
    t.x = this.dist + PX; t.y = this.p.y - 110 * this.giantS; t.t = 1; t.str = str; t.c = c;
  }
  burst(x, y, n, c, sp) {
    for (let i = 0; i < n; i++) {
      const p = this.parts.get();
      const a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random() * 0.7);
      p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - sp * 0.3; p.life = p.max = 0.4 + Math.random() * 0.4; p.c = c; p.s = 3 + Math.random() * 4;
    }
  }
  updateFx(dt) {
    const P = this.parts.live;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.life -= dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts.sweep(this._deadPart);
    const X = this.texts.live;
    for (let i = 0; i < X.length; i++) { X[i].t -= dt; X[i].y -= 50 * dt; }
    this.texts.sweep(this._deadText);
  }

  // ── 렌더 ──────────────────────────────
  render() {
    const g = this.g, W = this.W, sc = this.scale, d = this.dist;
    let ox = 0, oy = 0;
    if (this.shake > 0) { ox = (Math.random() - 0.5) * 14 * this.shake; oy = (Math.random() - 0.5) * 10 * this.shake; }
    g.setTransform(sc, 0, 0, sc, ox * sc, oy * sc);

    art.drawSky(g, this.biomeId, W);
    art.drawLayers(g, this.biomeId, W, d);
    if (this.fade > 0 && this.prevBiome) {
      g.globalAlpha = Math.min(1, this.fade);
      art.drawSky(g, this.prevBiome, W); art.drawLayers(g, this.prevBiome, W, d);
      g.globalAlpha = 1;
    }
    const b = this.biome();

    // 지면
    g.fillStyle = '#0C0B0E'; g.fillRect(-20, GY, W + 40, H - GY + 20);
    const off = d % 64;
    for (let i = 0; i < this.grounds.length; i++) {
      const s = this.grounds[i];
      const x0 = Math.max(-20, s.x0 - d), x1 = Math.min(W + 20, s.x1 - d);
      if (x1 <= x0) continue;
      g.fillStyle = b.ground; g.fillRect(x0, GY, x1 - x0, H - GY + 20);
      g.fillStyle = b.top; g.fillRect(x0, GY, x1 - x0, 10);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(x0, GY + 48, x1 - x0, 3);
      for (let x = -off; x < W + 64; x += 64) {
        if (x > x0 && x < x1) g.fillRect(x, GY + 10, 3, 38);
        if (x + 32 > x0 && x + 32 < x1) g.fillRect(x + 32, GY + 51, 3, 40);
      }
      g.fillStyle = 'rgba(0,0,0,.4)';
      if (s.x0 - d > -20) g.fillRect(x0, GY, 6, H - GY);
      if (s.x1 - d < W + 20) g.fillRect(x1 - 6, GY, 6, H - GY);
    }
    // 발판
    const PL = this.plats.live;
    for (let i = 0; i < PL.length; i++) {
      const pl = PL[i], x = pl.x - d;
      if (x > W || x + pl.w < 0) continue;
      g.fillStyle = b.wood; g.fillRect(x, pl.y, pl.w, 14);
      g.fillStyle = b.top; g.fillRect(x, pl.y, pl.w, 4);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 10, pl.y + 14, 6, 18); g.fillRect(x + pl.w - 16, pl.y + 14, 6, 18);
    }

    // 엔티티
    const E = this.ents.live, t = this.time;
    for (let i = 0; i < E.length; i++) {
      const e = E[i];
      if (e.dead) continue;
      const x = e.x - d;
      if (x > W + 20 || x + e.w < -20) continue;
      switch (e.g) {
        case G_OB: g.drawImage(art.obstacleSprite(e.k, this.biomeId), x, e.y, e.w, e.h); break;
        case G_GATE: art.drawGate(g, x, e.y, e.w, e.y + e.h, b); break;
        case G_RUNE: {
          const spr = this.goldT > 0 ? art.pickupSprite('coin') : art.pickupSprite('rune');
          g.drawImage(spr, x, e.y + Math.sin(t * 4 + e.x * 0.01) * 2, e.w, e.h); break;
        }
        case G_COIN: case G_BIG: {
          const kk = Math.max(0.2, Math.abs(Math.cos(t * 5 + e.x * 0.02)));
          g.drawImage(art.pickupSprite(e.k), x + (e.w * (1 - kk)) / 2, e.y, e.w * kk, e.h); break;
        }
        case G_FINISH: art.drawFinish(g, x, b); break;
        default: g.drawImage(art.pickupSprite(e.k, e.sub), x, e.y + Math.sin(t * 3 + e.x) * 3, e.w, e.h);
      }
    }

    // 펫
    const pet = this.o.pet, p = this.p;
    if (pet) {
      const target = pet.def.fly ? p.y - 96 * this.giantS + Math.sin(t * 3) * 6 : Math.min(p.y, GY);
      this.petY += (target - this.petY) * 0.12;
      const fr = Math.floor(p.anim * 8) % 4;
      g.drawImage(art.petSprite(pet.def, fr), PX - 82 * this.giantS - 32, this.petY - 60, 64, 64);
    }

    // 기사
    const blink = this.inv > 0 && this.state === 'run' && Math.floor(t * 16) % 2 === 0;
    if (!blink) {
      const pose = p.slide ? 'slide' : !p.ground || p.rescue ? 'jump' : 'r' + (Math.floor(p.anim * 10) % 4);
      const spr = art.knightSprite(this.runner.def, pose, this.runner.lv);
      const s = this.giantS;
      if (this.chargeT > 0) {
        g.fillStyle = 'rgba(226,169,59,.5)';
        for (let k = 0; k < 5; k++) g.fillRect(PX - 120 - ((t * 900 + k * 70) % 220), p.y - 20 - k * 14 * s, 60, 3);
      }
      g.drawImage(spr, PX - 48 * s, p.y - 108 * s, 96 * s, 112 * s);
    }
    const cy = p.y - 42 * this.giantS;
    if (this.shieldT > 0) {
      g.strokeStyle = T.or; g.globalAlpha = 0.6 + Math.sin(t * 12) * 0.2; g.lineWidth = 4;
      g.beginPath(); g.arc(PX, cy, 62 * this.giantS, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
    }
    if (this.magnetT > 0) {
      g.strokeStyle = 'rgba(238,233,222,.35)'; g.lineWidth = 2;
      g.beginPath(); g.arc(PX, cy, 40 + ((t * 120) % 60), 0, Math.PI * 2); g.stroke();
    }
    for (let k = 0; k < this.blocks; k++) {
      g.fillStyle = T.argent; art.shieldPath(g, PX - 22 + k * 16, p.y - 130 * this.giantS, 13, 15); g.fill();
    }

    // 파티클 · 텍스트
    const P = this.parts.live;
    for (let i = 0; i < P.length; i++) {
      const q = P[i];
      g.globalAlpha = q.life / q.max; g.fillStyle = q.c; g.fillRect(q.x - d, q.y, q.s, q.s);
    }
    g.globalAlpha = 1;
    g.font = FONT_KR; g.textAlign = 'center';
    const X = this.texts.live;
    for (let i = 0; i < X.length; i++) {
      const q = X[i];
      g.globalAlpha = Math.min(1, q.t * 2);
      g.fillStyle = T.sable; g.fillText(q.str, q.x - d + 1, q.y + 1);
      g.fillStyle = q.c; g.fillText(q.str, q.x - d, q.y);
    }
    g.globalAlpha = 1;

    // 흑안개 (체력이 낮을수록 짙어짐)
    const hr = Math.max(0, this.hp / this.maxHp);
    g.globalAlpha = 0.35 + (1 - hr) * 0.55;
    g.drawImage(art.fogSprite(), -20 + Math.sin(t * 2) * 8, 0, 260 + (1 - hr) * 120, H);
    g.globalAlpha = 1;

    if (this.flash > 0) { g.fillStyle = `rgba(194,53,43,${this.flash})`; g.fillRect(0, 0, W, H); }

    g.setTransform(sc, 0, 0, sc, 0, 0);
    this.drawHud(g, W, hr);
  }

  drawHud(g, W, hr) {
    // 체력 바 — 은(argent) 바탕, 위험 시 적(gules)
    const x = 24, y = 22, w = Math.min(320, W * 0.3), h = 18;
    g.fillStyle = 'rgba(22,21,26,.8)'; g.fillRect(x - 4, y - 4, w + 8, h + 8);
    g.fillStyle = hr < 0.25 ? T.gules : T.argent; g.fillRect(x, y, w * hr, h);
    g.fillStyle = 'rgba(22,21,26,.5)';
    for (let k = 1; k < 10; k++) g.fillRect(x + (w * k) / 10, y, 2, h);
    g.font = FONT_SM; g.textAlign = 'left'; g.fillStyle = T.argent;
    g.fillText(`${this.runner.def.name}  ${Math.ceil(Math.max(0, this.hp))} / ${this.maxHp}`, x, y + h + 18);

    // 스킬 쿨다운 링
    const a = this.actors[0];
    if (a) {
      const cx = x + w + 26, cy = y + 9;
      g.strokeStyle = 'rgba(238,233,222,.25)'; g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = T.or;
      g.beginPath(); g.arc(cx, cy, 12, -Math.PI / 2, -Math.PI / 2 + (1 - a.t / a.cd) * Math.PI * 2); g.stroke();
    }
    // 교대 대기
    if (this.relay) {
      g.fillStyle = T.azure; g.fillRect(x, y + h + 28, 92, 20);
      g.fillStyle = T.argent; g.font = '700 12px "Noto Sans KR", sans-serif';
      g.fillText(`교대 · ${this.runners[1].def.name}`, x + 8, y + h + 42);
    }

    // 점수 (중앙)
    const sc = Math.floor(this.score);
    if (sc !== this._hudScore) { this._hudScore = sc; this._hudScoreStr = sc.toLocaleString('en-US'); }
    g.textAlign = 'center'; g.font = FONT_NUM; g.fillStyle = T.argent;
    g.fillText(this._hudScoreStr, W / 2, 52);
    g.font = FONT_SM; g.fillStyle = 'rgba(238,233,222,.7)';
    g.fillText(`${Math.floor(this.dist / PX_PER_M)} M`, W / 2, 72);

    // 스토리 진행 바
    if (this.stage) {
      const pw = Math.min(360, W * 0.36), px = W / 2 - pw / 2, r = Math.min(1, this.dist / this.finishX);
      g.fillStyle = 'rgba(238,233,222,.2)'; g.fillRect(px, 84, pw, 4);
      g.fillStyle = T.or; g.fillRect(px, 84, pw * r, 4);
    }

    // 금화 (우측, 일시정지 버튼 자리 비움)
    const coins = Math.floor((this.coins + (this.dist / PX_PER_M) * RUN.distCoinPerM) * this.mods.coinMul);
    g.drawImage(art.pickupSprite('coin'), W - 196, 20, 22, 22);
    g.textAlign = 'left'; g.font = '900 22px Cinzel, serif'; g.fillStyle = T.or;
    g.fillText(String(coins), W - 166, 39);

    // 활성 효과
    let ex = W / 2 - 120;
    const fx = [[this.shieldT, '방패'], [this.chargeT, '돌격'], [this.giantT, '거인'], [this.magnetT, '자석'], [this.goldT, '금고'], [this.burnT, '화염']];
    g.font = '700 12px "Noto Sans KR", sans-serif'; g.textAlign = 'center';
    for (let i = 0; i < fx.length; i++) {
      if (fx[i][0] <= 0) continue;
      g.fillStyle = T.or; g.fillRect(ex, 96, 44, 18);
      g.fillStyle = T.sable; g.fillText(fx[i][1], ex + 22, 109);
      ex += 50;
    }

    // 배너 — 중앙을 가로지르는 틴크처 띠
    if (this.bannerT > 0) {
      const k = Math.min(1, this.bannerT * 3, (1.4 - this.bannerT) * 6);
      g.globalAlpha = k;
      g.fillStyle = this.bannerC; g.fillRect(0, H / 2 - 44, W, 88);
      g.fillStyle = this.bannerC === T.or ? T.sable : T.argent;
      g.font = FONT_BANNER; g.textAlign = 'center';
      g.fillText(this.bannerStr, W / 2, H / 2 + 15);
      g.globalAlpha = 1;
    }
  }
}

function makeBuilder(run) {
  let bx = 0;
  return {
    at(x) { bx = x; },
    ob(kind, dx) { const [w, h] = art.OB_SIZE[kind]; run.spawn(G_OB, kind, bx + dx, GY - h, w, h); },
    gate(dx, w) { run.spawn(G_GATE, 'gate', bx + dx, -20, w, GY - PHYS.gateGap + 20); },
    row(kind, dx, h, n, sp) { for (let i = 0; i < n; i++) run.pick(kind, bx + dx + i * sp, GY - h); },
    arc(kind, dx, h, n, sp, peak) {
      for (let i = 0; i < n; i++) { const u = n === 1 ? 0.5 : i / (n - 1); run.pick(kind, bx + dx + i * sp, GY - h - peak * 4 * u * (1 - u)); }
    },
    plat(dx, h, w) { const p = run.plats.get(); p.x = bx + dx; p.y = GY - h; p.w = w; },
    pit(dx, w) { run.pit(bx + dx, w); },
  };
}
