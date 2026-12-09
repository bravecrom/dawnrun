// 한 번의 질주(Run) = 시뮬레이션 + 렌더. DOM 을 모르고, 입력은 jump()/slide() 로만 받는다.
import { PHYS, RUN, ITEM_DUR, ENDLESS, PX_PER_M, VIEW_H, GEN, SUN, FEEL, BOSS } from '../data/balance.js';
import { T, BIOMES, BIOME_CYCLE } from '../data/palette.js';
import { CHAPTERS } from '../data/stages.js';
import { RUN_ITEMS, MATERIALS, BOOSTER } from '../data/items.js';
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

const mkEnt = () => ({ g: 0, k: '', sub: '', x: 0, y: 0, w: 0, h: 0, vx: 0, dead: false, mag: false });
const mkSeg = () => ({ x0: 0, x1: 0 }); // 지면 구간 (구덩이 사이)
const mkPart = () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, c: '#fff', s: 4 });
const mkText = () => ({ x: 0, y: 0, t: 0, str: '', c: '#fff' });
const mkPlat = () => ({ x: 0, y: 0, w: 0 });

const FONT_NUM = '900 34px Cinzel, "Noto Serif KR", serif';
const FONT_SM = '700 13px Cinzel, "Noto Sans KR", sans-serif';
const FONT_KR = '900 15px "Noto Sans KR", sans-serif';
const FONT_BANNER = '900 44px "Noto Serif KR", serif';
const FX_LABEL = ['방패', '돌격', '거인', '자석', '금고', '화염']; // HUD 효과 알약 — 매 프레임 배열을 만들지 않도록 고정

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
    this.parts = new Pool(mkPart, 320);
    this.texts = new Pool(mkText, 24);
    this.plats = new Pool(mkPlat, 24);
    this.segs = new Pool(mkSeg, 16);
    this.grounds = this.segs.live; // 순서가 유지되는 지면 구간 배열(풀 소유)
    const g0 = this.segs.get(); g0.x0 = -2000; g0.x1 = 1400;
    this.genX = 1400;
    this.lastPotion = 0; this.lastItem = 0;
    this.finishX = this.stage ? this.stage.len * PX_PER_M : Infinity;
    this.finishPlaced = false; this.sunPlaced = false; this.lastPat = null;

    this.dist = 0; this.time = 0;
    this.speed = this.stage ? this.stage.speed : ENDLESS.speed0;
    this.drain = this.stage ? this.stage.drain : ENDLESS.drain0;
    this.score = 0; this.coins = 0; this.runeGot = 0; this.runeTotal = 0; this.runeMissed = 0; this.hits = 0; this.falls = 0;
    this.mats = { iron: 0, crest: 0, sun: 0 };

    this.state = 'run'; this.endT = 0; this.cleared = false; this.reported = false;
    this.calm = !!o.reducedMotion; this.hitStopT = 0; // 움직임 줄이기 설정이면 흔들림·번쩍임·정지 끔
    this.fxT = new Float32Array(6);
    this.shake = 0; this.flash = 0; this.bannerT = 0; this.bannerStr = ''; this.bannerC = T.gules;
    this.inv = 0; this.shieldT = 0; this.chargeT = 0; this.giantT = 0; this.magnetT = 0; this.goldT = 0; this.burnT = 0;
    this.graceT = 0; this.bridge = false; // 질주·거대화 직후 무적 / 구덩이 위 달리기
    this.giantS = 1; this.jumpBuf = 0; this.coyoteT = 0;
    this.p = { y: GY, vy: 0, jumps: 0, ground: true, slide: false, slideHeld: false, fastFall: false, rescue: false, anim: 0 };
    this.petY = GY - 90;

    this.runners = o.runners; this.ri = 0;
    this.relay = !!(o.boosters.relay && this.runners.length > 1);
    this.setupRunner(0);
    this.hp = this.maxHp;
    this.blocks = this.mods.startBlock;
    if (o.boosters.startCharge) this.startCharge(BOOSTER.startCharge.v);
    // 보스 스테이지: 별도 시드의 창 투척 타이머 (지형 시드와 분리 → 지형은 그대로)
    this.bossRng = this.stage && this.stage.boss ? createRng(hashStr(this.stage.id + ':boss')) : null;
    this.warnT = 0; this.warnY = 0;
    // 창이 기사와 만날 지점(월드 x) 대기열 — gen() 이 패턴 사이 평지에 예약한다 (고정 크기, 할당 없음)
    this.boltQ = new Float64Array(8); this.boltHigh = new Uint8Array(8); this.boltH = 0; this.boltN = 0;
    this.nextBoltX = this.stage ? this.stage.len * PX_PER_M * BOSS.from : Infinity;
    this.onPattern = null; // 시뮬레이터·검증기 훅: (pat, x, v) — 게임에서는 null
    if (this.stage && this.stage.boss) this.banner(`보스 · ${this.stage.name}`, T.gules);
    else this.banner('출정!', T.azure);

    this.onEnd = null;
    this.builder = makeBuilder(this);
    // 매 프레임 새 함수를 만들지 않도록 미리 바인딩
    this._deadEnt = (e) => {
      if (e.dead) return true;
      if (e.x + e.w >= this.dist - 200) return false;
      if (e.g === G_RUNE) this.runeMissed++; // 지나쳐 버린 룬 → HUD 수집률 분모
      return true;
    };
    this._deadPart = (p) => p.life <= 0;
    this._deadText = (t) => t.t <= 0;
    this._deadPlat = (p) => p.x + p.w < this.dist - 200;
    this._deadSeg = (sg) => sg.x1 < this.dist - 400 && sg !== this.grounds[this.grounds.length - 1];
    this._hudHp = -1; this._hudHpStr = ''; this._hudM = -1; this._hudMStr = ''; this._hudCoin = -1; this._hudCoinStr = '0';
    this._hudScore = -1; this._hudScoreStr = '0'; this._hudRune = -1; this._hudRuneStr = '';
  }

  setupRunner(i) {
    const r = this.runners[i], o = this.o, b = o.boosters;
    const m = baseMods();
    applyPassive(m, r.def.main, r.power);
    if (o.support) applyPassive(m, o.support.def.support, o.support.power);
    if (o.pet) applyPassive(m, o.pet.def.ability, o.pet.power);
    if (b.fortune) m.coinMul += BOOSTER.fortune.v;
    this.mods = m;
    this.maxHp = Math.round(r.hp * m.hpMul + m.startHp + (b.vigor ? BOOSTER.vigor.v : 0));
    this.actors = [];
    this.kActor = makeActor(r.def.main, r.power, r.cdMul); // HUD 쿨다운 링: 기사·펫 따로
    this.pActor = o.pet ? makeActor(o.pet.def.ability, o.pet.power, o.pet.cdMul) : null;
    if (this.kActor) this.actors.push(this.kActor);
    if (this.pActor) this.actors.push(this.pActor);
    this.pickR = (b.lodestone ? RUN.lodestoneR : RUN.pickupR) * m.magnetMul; // 자석 범위 특성은 부적 없이도 적용
    this.runner = r;
    this.reviveUsed = false;
  }

  resize(W, scale) { this.W = W; this.scale = scale; }

  // ── 입력 ──────────────────────────────
  jump() {
    if (this.state !== 'run') return;
    const p = this.p;
    if (p.rescue) return;
    // 슬라이드를 누른 채 점프해도 slideHeld 는 유지 → 착지하면 다시 슬라이드. 급강하만 끊는다.
    if (p.ground || this.coyoteT > 0) { p.vy = PHYS.jumpV; p.ground = false; p.jumps = 1; p.fastFall = false; this.coyoteT = 0; sfx.jump(); }
    else if (p.jumps < this.mods.maxJumps) { p.vy = PHYS.airJumpV; p.jumps++; p.fastFall = false; sfx.jump(); this.burst(this.dist + PX, p.y, 6, T.argent, 120); }
    else this.jumpBuf = PHYS.jumpBuffer;
  }
  // 급강하는 '공중에서 새로 누른' 슬라이드에만 걸린다.
  slide(on) { const p = this.p; p.slideHeld = on; p.fastFall = on && !p.ground; }

  // ── 스킬 API (skills.js 에서 호출) ────────────
  setShield(d) { this.shieldT = Math.max(this.shieldT, d); this.popText('성광의 방패', T.or); }
  startCharge(d) { this.chargeT = Math.max(this.chargeT, d); this.popText('기마 돌격!', T.or); }
  goldTouch(d) { this.goldT = Math.max(this.goldT, d); this.magnetT = Math.max(this.magnetT, d); this.popText('왕실 금고', T.or); }
  burn(d) { this.burnT = Math.max(this.burnT, d); }
  heal(n) { if (this.state !== 'run') return; this.hp = Math.min(this.maxHp, this.hp + n); this.popText(`+${Math.round(n)}`, T.vert); sfx.heal(); }
  addBlock(n = 1) { this.blocks = Math.min(3, this.blocks + n); }
  magnet(d) { this.magnetT = Math.max(this.magnetT, d); }
  coinLine(w) {
    // 화면 폭과 무관하게 기사 앞 고정 거리에서 시작, 결승선은 넘지 않는다
    const x0 = this.dist + PX + 460, n = Math.round(10 * w);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 40;
      if (x > this.finishX - 80) break;
      this.pick('coin', x, GY - 190 - Math.sin(i * 0.5) * 20);
    }
  }

  level() {
    return this.stage ? this.stage.level : Math.min(1, (this.dist / PX_PER_M / 1000) * ENDLESS.levelPerKm);
  }

  // ── 생성 ──────────────────────────────
  spawn(g, k, x, y, w, h, sub = '') {
    const e = this.ents.get();
    e.g = g; e.k = k; e.sub = sub; e.x = x; e.y = y; e.w = w; e.h = h; e.vx = 0; e.dead = false; e.mag = false;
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
    const sg = this.segs.get(); sg.x0 = sg.x1 = x + w;
  }

  gen() {
    const x = this.genX;
    if (x >= this.finishX - 700) { this.placeFinish(x); return; }
    const lvl = this.level(), v = this.speed;
    // 패턴 길이·간격은 '초' 단위 → 현재 속도를 곱한다 (빨라져도 반응 시간은 같다)
    let gap = v * (GEN.gap0 + this.rng() * GEN.gapRand * (1 - lvl * GEN.gapLvl));
    const pat = pickPattern(this.rng, lvl, this.lastPat);
    this.lastPat = pat;
    const bolt = this.bossRng !== null && x >= this.nextBoltX && this.boltN < 8;
    if (bolt) gap = Math.max(gap, BOSS.gap * v); // 창은 넓힌 평지 한가운데서 만난다
    const len = pat.len * v;
    // 패턴이 결승선 근처까지 넘어가면 배치하지 않고 바로 결승 구간으로 (결승선 너머 생성 금지)
    if (x + gap + len >= this.finishX - 240) { this.placeFinish(x); return; }
    this.extendGround(x + gap);
    if (bolt) {
      const i = (this.boltH + this.boltN) % 8;
      this.boltQ[i] = x + gap * 0.5; this.boltHigh[i] = this.bossRng() < 0.5 ? 1 : 0; this.boltN++;
      this.nextBoltX = x + BOSS.every * v * (0.8 + this.bossRng() * 0.4);
      this.extras(x + gap * 0.2);
    } else this.extras(x + gap * 0.5);
    this.builder.at(x + gap, v);
    pat.build(this.builder);
    if (this.onPattern) this.onPattern(pat, x + gap, v);
    this.genX = x + gap + len;
    this.extendGround(this.genX);
  }

  // 결승 구간: 평지 + 룬 길 + 깃발. genX 를 막아 이후 생성은 없다.
  placeFinish(x) {
    if (!this.finishPlaced) {
      this.finishPlaced = true;
      this.extendGround(this.finishX + 5000);
      for (let rx = x + 80; rx < this.finishX - 40; rx += 56) this.pick('rune', rx, GY - 22);
      this.spawn(G_FINISH, 'finish', this.finishX, GY - 230, 160, 230);
    }
    this.genX = Infinity;
  }

  // 패턴 사이 평지에 물약 · 아이템 · 강화 재료
  extras(x) {
    const st = this.stage;
    const potionEvery = st ? st.potionEvery * PX_PER_M : ENDLESS.potionSec * this.speed;
    if (x - this.lastPotion >= potionEvery) { this.lastPotion = x; this.pick('potion', x, GY - 60); return; }
    if (st && st.boss && !this.sunPlaced && x >= this.finishX * SUN.bossAt) { this.sunPlaced = true; this.pick('mat', x, GY - 50, 'sun'); return; }
    const itemEvery = (st ? st.itemEvery : ENDLESS.itemEvery) * PX_PER_M;
    if (x - this.lastItem >= itemEvery && this.rng() < 0.5) {
      this.lastItem = x; this.pick('item', x, GY - 70, ITEM_KINDS[(this.rng() * 4) | 0]); return;
    }
    if (!st && x > SUN.endlessFrom * PX_PER_M && this.rng() < SUN.endlessRate * this.mods.matMul) { this.pick('mat', x, GY - 50, 'sun'); return; }
    const r = this.rng() / this.mods.matMul;
    if (r < 0.02) this.pick('mat', x, GY - 50, 'crest');
    else if (r < 0.08) this.pick('mat', x, GY - 50, 'iron');
  }

  // ── 시뮬레이션 ──────────────────────────
  step(dt) {
    if (this.hitStopT > 0 && this.state === 'run') { this.hitStopT -= dt; return; } // 타격 정지
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.5);
    if (this.flash > 0) this.flash -= dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.fade > 0) this.fade -= dt;
    this.updateFx(dt);
    if (this.o.pet) {
      const p = this.p, target = this.o.pet.def.fly ? p.y - 96 * this.giantS + Math.sin(this.time * 3) * 6 : Math.min(p.y, GY);
      this.petY += (target - this.petY) * Math.min(1, dt * 8);
    }

    if (this.state === 'end') {
      this.endT += dt;
      if (this.cleared) { this.dist += this.speed * dt; this.p.anim += dt * 1.2; }
      else {
        // 쓰러짐: 살짝 튀어 올랐다가 땅(없으면 화면 아래)으로 떨어진다
        const p = this.p;
        p.vy += PHYS.gravity * 0.3 * dt; p.y += p.vy * dt;
        if (p.y > GY && this.groundAt(this.dist + PX)) { p.y = GY; p.vy = 0; }
      }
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
    // 금화는 얻는 순간의 배수로 적립 → 교대로 mods 가 바뀌어도 소급되지 않는다
    this.coins += (dx / PX_PER_M) * RUN.distCoinPerM * m.coinMul;
    p.anim += dt * (spd / 430);

    // 타이머
    if (this.inv > 0) this.inv -= dt;
    if (this.shieldT > 0) this.shieldT -= dt;
    if (this.chargeT > 0) { this.chargeT -= dt; if (this.chargeT <= 0) this.graceT = ITEM_DUR.grace; }
    if (this.giantT > 0) { this.giantT -= dt; if (this.giantT <= 0) this.graceT = ITEM_DUR.grace; }
    // 무적 시간은 땅 위에서만 줄어든다 → 구덩이 한가운데서 끝나 추락하는 일이 없다
    if (this.graceT > 0 && this.chargeT <= 0 && this.giantT <= 0 && this.groundAt(this.dist + PX)) this.graceT -= dt;
    this.bridge = this.chargeT > 0 || this.giantT > 0 || this.graceT > 0;
    if (this.magnetT > 0) this.magnetT -= dt;
    if (this.goldT > 0) this.goldT -= dt;
    if (this.burnT > 0) { this.burnT -= dt; if (Math.random() < 0.5) this.burst(this.dist + PX + 120 + Math.random() * 260, GY - Math.random() * 60, 1, T.gules, 60); }
    if (this.jumpBuf > 0) this.jumpBuf -= dt;
    if (this.coyoteT > 0) this.coyoteT -= dt;
    const targetS = this.giantT > 0 ? 1.7 : 1;
    this.giantS += (targetS - this.giantS) * Math.min(1, dt * 8);

    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      a.t -= dt;
      if (a.t <= 0) { a.t += a.cd; a.fire(this); }
    }

    if (this.bossRng) this.bossStep(dt);

    // 흑안개의 냉기
    this.hp -= this.drain * m.drainMul * dt;

    // 기사 물리
    const wx = this.dist + PX;
    if (p.rescue) {
      p.y += (GY - 170 - p.y) * Math.min(1, dt * 6); p.vy = 0;
      if (this.groundAt(wx) && p.y < GY - 120) { p.rescue = false; p.jumps = 1; }
    } else {
      const prevY = p.y;
      p.vy += (PHYS.gravity + (p.fastFall && !p.ground ? PHYS.fastFall : 0)) * dt;
      p.y += p.vy * dt;
      const surf = p.vy >= 0 ? this.surfaceY(wx, prevY, p.y) : null;
      if (surf !== null) {
        if (!p.ground) {
          if (p.fastFall) { this.burst(wx, surf, 10, 'rgba(238,233,222,.7)', 220); if (!this.calm) this.shake = Math.max(this.shake, 0.15); }
          else this.burst(wx, surf, 4, 'rgba(238,233,222,.6)', 80);
        }
        p.y = surf; p.vy = 0; p.ground = true; p.jumps = 0; p.fastFall = false;
        if (this.jumpBuf > 0) { this.jumpBuf = 0; this.jump(); }
      } else if (p.ground) { p.ground = false; if (p.jumps < 1) p.jumps = 1; this.coyoteT = PHYS.coyote; }
      p.slide = p.slideHeld && p.ground;
      if (p.y > H + 80) {
        p.rescue = true; this.inv = 1.5; this.falls++;
        if (m.pitGuard) { this.damage(RUN.pitPenalty, true); this.popText('구출!', T.argent); }
        else { // 낙사 = 즉사. 부활·교대가 있으면 그 기사가 이어 달린다(구출 연출)
          this.hits++; this.hp = 0; this.popText('추락!', T.gules); sfx.hit();
          if (!this.calm) { this.shake = 0.6; this.flash = 0.25; }
          this.knockedOut();
        }
      }
    }
    // 생성
    while (this.genX < this.dist + this.W + 400) this.gen();
    this.segs.sweep(this._deadSeg);

    this.collide(dt, wx);

    this.ents.sweep(this._deadEnt);
    this.plats.sweep(this._deadPlat);

    if (this.hp <= 0) this.knockedOut();
  }

  // 잿빛 창: 예고선 → 화면 오른쪽에서 날아온다. 낮으면 점프, 높으면 슬라이드.
  bossStep(dt) {
    if (this.warnT > 0) {
      this.warnT -= dt;
      if (this.warnT <= 0) {
        const e = this.spawn(G_OB, 'bolt', this.dist + this.W + 40, this.warnY - BOSS.h / 2, BOSS.w, BOSS.h);
        e.vx = -BOSS.vx;
      }
      return;
    }
    if (this.boltN === 0) return;
    // 예고 시작 시점: 창이 (예고 warn 초 + 화면 끝에서 날아오는 시간) 뒤에 예약 지점에서 기사와 만나도록
    const v = this.speed, meet = this.boltQ[this.boltH];
    const lead = v * ((this.W + 40 - PX) / (v + BOSS.vx) + BOSS.warn);
    if (meet - (this.dist + PX) <= lead) {
      this.warnT = BOSS.warn;
      this.warnY = GY - (this.boltHigh[this.boltH] ? BOSS.highY : BOSS.lowY);
      this.boltH = (this.boltH + 1) % 8; this.boltN--;
    }
  }

  groundAt(wx) {
    const G = this.grounds;
    for (let i = 0; i < G.length; i++) if (wx + 8 > G[i].x0 && wx - 8 < G[i].x1) return true;
    return false;
  }

  surfaceY(wx, prevY, y) {
    let best = null;
    if (prevY <= GY + 0.5 && y >= GY && (this.bridge || this.groundAt(wx))) best = GY;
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
    const smashing = this.shieldT > 0 || this.chargeT > 0 || this.giantT > 0 || this.giantS > 1.15; // 축소 중에도 판정 보호
    const k = Math.min(1, dt * 14);
    const E = this.ents.live;
    for (let i = 0; i < E.length; i++) {
      const e = E[i];
      if (e.dead) continue;
      if (e.vx !== 0) e.x += e.vx * dt;
      const g = e.g;
      if (g >= G_RUNE && g <= G_MAT) {
        const cx = e.x + e.w / 2, cy = e.y + e.h / 2, ddx = wx - cx, ddy = pcy - cy;
        if (e.mag || (cx > wx - 60 && ddx * ddx + ddy * ddy < magR2)) { e.mag = true; e.x += ddx * k; e.y += ddy * k; }
        if (e.x < R && e.x + e.w > L && e.y < B && e.y + e.h > Tp) this.collect(e);
      } else if (g === G_OB || g === G_GATE) {
        if (this.burnT > 0 && e.x < wx + 420 && e.x + e.w > wx) { this.smash(e, T.gules, false); continue; }
        // 판정은 살짝 관대하게(4px)
        if (e.x + 4 < R && e.x + e.w - 4 > L && e.y + 4 < B && e.y + e.h - 2 > Tp) {
          if (smashing) this.smash(e, T.or);
          else if (this.inv > 0 || this.graceT > 0) { /* 피격 직후 · 질주/거대화 직후 무적 */ }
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
        if (this.goldT > 0) { this.coins += RUN.coinValue * m.coinMul; this.score += RUN.coinScore * m.scoreMul; sfx.coin(); }
        else { this.score += RUN.runeScore * m.runeMul * m.scoreMul; sfx.rune(); }
        this.burst(e.x + e.w / 2, e.y + e.h / 2, 2, T.argent, 90);
        break;
      case G_COIN: this.coins += RUN.coinValue * m.coinMul; this.score += RUN.coinScore * m.scoreMul; sfx.coin(); this.burst(e.x + e.w / 2, e.y + e.h / 2, 2, T.or, 90); break;
      case G_BIG: this.coins += RUN.bigCoin * m.coinMul; this.score += 50 * m.scoreMul; sfx.coin(); this.popText(`+${RUN.bigCoin}`, T.or); this.burst(e.x + e.w / 2, e.y + e.h / 2, 10, T.or, 200); break;
      case G_POTION: this.heal(RUN.potionHeal * m.potionMul); break;
      case G_ITEM: {
        const d = m.itemDurMul;
        if (e.sub === 'magnet') this.magnetT = Math.max(this.magnetT, ITEM_DUR.magnet * d);
        else if (e.sub === 'giant') this.giantT = Math.max(this.giantT, ITEM_DUR.giant * d);
        else if (e.sub === 'charge') this.chargeT = Math.max(this.chargeT, ITEM_DUR.charge * d);
        else this.addBlock();
        this.popText(RUN_ITEMS[e.sub].name, T.or); sfx.item();
        this.burst(e.x + e.w / 2, e.y + e.h / 2, 10, T.or, 200);
        break;
      }
      case G_MAT: this.mats[e.sub] += 1; this.popText(MATERIALS[e.sub].name, T.argent); sfx.item(); break;
    }
  }

  smash(e, color, stop = true) {
    e.dead = true;
    this.score += RUN.smashScore * this.mods.scoreMul;
    this.burst(e.x + e.w / 2, Math.max(e.y + e.h / 2, GY - 120), 12, color, 320);
    if (!this.calm) { this.shake = Math.max(this.shake, 0.25); if (stop) this.hitStopT = Math.max(this.hitStopT, FEEL.smashStop); }
    sfx.smash();
  }

  damage(n, isPit = false) {
    this.hp -= n * this.mods.dmgMul;
    this.hits++;
    if (!isPit) this.inv = RUN.invulnAfterHit;
    if (!this.calm) { this.shake = 0.6; this.flash = 0.25; this.hitStopT = FEEL.hitStop; } else this.flash = 0.1;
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
    else {
      this.banner(this.stage ? '쓰러짐' : '원정 종료', T.gules);
      const p = this.p;
      p.rescue = false; p.y = Math.min(p.y, GY); p.vy = -300; // 구덩이 추락 직후라도 화면 안에서 연출
    }
  }

  // 포기: 연출 없이 즉시 정산으로
  abort() {
    this.end(false);
    if (!this.reported) { this.reported = true; if (this.onEnd) this.onEnd(this.result()); }
  }

  result() {
    const ratio = this.runeTotal ? this.runeGot / this.runeTotal : 0;
    return {
      mode: this.mode,
      stageId: this.stage ? this.stage.id : null,
      cleared: this.cleared,
      score: Math.floor(this.score),
      distM: Math.floor(this.dist / PX_PER_M),
      coins: Math.floor(this.coins),
      runeRatio: ratio,
      mats: { ...this.mats },
      hits: this.hits,
      falls: this.falls, // 낙사 횟수 (결과 화면 사인 표시)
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
    // 질주·거대화·무적 중: 구덩이 위로 빛의 다리
    if (this.bridge && this.state === 'run') { g.globalAlpha = 0.55; g.fillStyle = T.or; g.fillRect(-20, GY, W + 40, 5); g.globalAlpha = 1; }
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
        case G_OB: g.drawImage(e.k === 'bolt' ? art.boltSprite() : art.obstacleSprite(e.k, this.biomeId), x, e.y, e.w, e.h); break;
        case G_GATE: g.drawImage(art.gateSprite(e.w, e.h, this.biomeId), x, e.y, e.w, e.h + 12); break;
        case G_RUNE: {
          const spr = this.goldT > 0 ? art.pickupSprite('coin') : art.pickupSprite('rune');
          g.drawImage(spr, x, e.y + Math.sin(t * 4 + e.x * 0.01) * 2, e.w, e.h); break;
        }
        case G_COIN: case G_BIG: {
          const kk = Math.max(0.2, Math.abs(Math.cos(t * 5 + e.x * 0.02)));
          g.drawImage(art.pickupSprite(e.k), x + (e.w * (1 - kk)) / 2, e.y, e.w * kk, e.h); break;
        }
        case G_FINISH: g.drawImage(art.finishSprite(), x - 6, GY - 230, 172, 230); break;
        default: g.drawImage(art.pickupSprite(e.k, e.sub), x, e.y + Math.sin(t * 3 + e.x) * 3, e.w, e.h);
      }
    }

    // 펫
    const pet = this.o.pet, p = this.p;
    if (pet) {
      const fr = Math.floor(p.anim * 8) % 4;
      g.drawImage(art.petSprite(pet.def, fr, pet.lv), PX - 82 * this.giantS - 32, this.petY - 60, 64, 64);
    }

    // 기사
    const blink = (this.inv > 0 || this.graceT > 0) && this.state === 'run' && Math.floor(t * 16) % 2 === 0;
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

    // 보스 창 예고선 — 오른쪽에서 들어올 높이를 깜빡이며 알린다
    if (this.warnT > 0) {
      g.globalAlpha = 0.45 + 0.35 * Math.sin(t * 24);
      g.fillStyle = T.gules; g.fillRect(PX + 60, this.warnY - 2, W - PX - 60, 4);
      g.drawImage(art.warnSprite(), W - 64, this.warnY - 22, 44, 44);
      g.globalAlpha = 1;
    }

    // 흑안개 (체력이 낮을수록 짙어짐)
    const hr = Math.max(0, this.hp / this.maxHp);
    g.globalAlpha = 0.35 + (1 - hr) * 0.55;
    g.drawImage(art.fogSprite(), -20 + Math.sin(t * 2) * 8, 0, 260 + (1 - hr) * 120, H);
    g.globalAlpha = 1;
    // 위기: 화면 가장자리 적색 비네트(움직임 줄이기면 맥동 없이)
    if (hr < FEEL.lowHp && this.state === 'run') {
      g.globalAlpha = (1 - hr / FEEL.lowHp) * (this.calm ? 0.6 : 0.45 + 0.3 * Math.sin(t * 7));
      g.drawImage(art.vignetteSprite(), -20, -20, W + 40, H + 40);
      g.globalAlpha = 1;
    }

    // 흔들림 오프셋이 있어도 가장자리가 비지 않게 여유 있게 칠한다
    if (this.flash > 0) { g.globalAlpha = Math.min(1, this.flash); g.fillStyle = T.gules; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; }

    g.setTransform(sc, 0, 0, sc, 0, 0);
    this.drawHud(g, W, hr);
  }

  cdRing(g, cx, cy, a, c) {
    g.strokeStyle = 'rgba(22,21,26,.7)'; g.lineWidth = 7;
    g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(238,233,222,.25)'; g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = c;
    g.beginPath(); g.arc(cx, cy, 12, -Math.PI / 2, -Math.PI / 2 + (1 - a.t / a.cd) * Math.PI * 2); g.stroke();
  }

  drawHud(g, W, hr) {
    // 체력 바 — 은(argent) 바탕, 위험 시 적(gules)
    const x = 24, y = 22, w = Math.min(320, W * 0.3), h = 18;
    g.fillStyle = 'rgba(22,21,26,.8)'; g.fillRect(x - 4, y - 4, w + 8, h + 8);
    g.fillStyle = hr < 0.25 ? T.gules : T.argent; g.fillRect(x, y, w * hr, h);
    g.fillStyle = 'rgba(22,21,26,.5)';
    for (let k = 1; k < 10; k++) g.fillRect(x + (w * k) / 10, y, 2, h);
    g.font = FONT_SM; g.textAlign = 'left'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(22,21,26,.85)'; g.lineWidth = 4;
    const hpN = Math.ceil(Math.max(0, this.hp)) * 10000 + this.maxHp + this.ri * 1e9; // 바뀔 때만 문자열 생성
    if (hpN !== this._hudHp) { this._hudHp = hpN; this._hudHpStr = `${this.runner.def.name}  ${Math.ceil(Math.max(0, this.hp))} / ${this.maxHp}`; }
    g.strokeText(this._hudHpStr, x, y + h + 18);
    g.fillStyle = T.argent; g.fillText(this._hudHpStr, x, y + h + 18);

    // 스킬 쿨다운 링 — 기사(금) · 펫(은, 작은 '펫' 표기)
    if (this.kActor) this.cdRing(g, x + w + 26, y + 9, this.kActor, T.or);
    if (this.pActor) {
      const px = x + w + (this.kActor ? 60 : 26);
      this.cdRing(g, px, y + 9, this.pActor, T.argent);
      g.font = '700 10px "Noto Sans KR", sans-serif'; g.textAlign = 'center'; g.fillStyle = T.argent;
      g.fillText('펫', px, y + 38); g.textAlign = 'left';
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
    // 밝은 하늘(새벽 성채)에서도 읽히도록 흑(sable) 외곽선 — 금속 위 금속 금지
    g.textAlign = 'center'; g.font = FONT_NUM; g.lineJoin = 'round'; g.strokeStyle = 'rgba(22,21,26,.85)'; g.lineWidth = 5;
    g.strokeText(this._hudScoreStr, W / 2, 52);
    g.fillStyle = T.argent; g.fillText(this._hudScoreStr, W / 2, 52);
    g.font = FONT_SM; g.lineWidth = 4;
    const mm = Math.floor(this.dist / PX_PER_M);
    if (mm !== this._hudM) { this._hudM = mm; this._hudMStr = `${mm} M`; }
    g.strokeText(this._hudMStr, W / 2, 72);
    g.fillStyle = 'rgba(238,233,222,.85)'; g.fillText(this._hudMStr, W / 2, 72);

    // 스토리 진행 바
    if (this.stage) {
      const pw = Math.min(360, W * 0.36), px = W / 2 - pw / 2, r = Math.min(1, this.dist / this.finishX);
      g.fillStyle = 'rgba(22,21,26,.6)'; g.fillRect(px - 2, 82, pw + 4, 8);
      g.fillStyle = 'rgba(238,233,222,.25)'; g.fillRect(px, 84, pw, 4);
      g.fillStyle = T.or; g.fillRect(px, 84, pw * r, 4);
      // 룬 수집률(지나온 룬 기준) — ★★ 60% · ★★★ 85%
      const seen = this.runeGot + this.runeMissed;
      const rp = seen ? Math.floor((this.runeGot / seen) * 100) : 100;
      if (rp !== this._hudRune) { this._hudRune = rp; this._hudRuneStr = `룬 ${rp}%  ${rp >= 85 ? '★★★' : rp >= 60 ? '★★' : '★'}`; }
      g.font = FONT_SM; g.textAlign = 'left'; g.lineWidth = 4;
      g.strokeText(this._hudRuneStr, px + pw + 12, 91);
      g.fillStyle = rp >= 85 ? T.or : rp >= 60 ? T.argent : 'rgba(238,233,222,.7)';
      g.fillText(this._hudRuneStr, px + pw + 12, 91);
    }

    // 금화 (우측, 일시정지 버튼 자리 비움)
    const coins = Math.floor(this.coins);
    if (coins !== this._hudCoin) { this._hudCoin = coins; this._hudCoinStr = String(coins); }
    g.drawImage(art.pickupSprite('coin'), W - 196, 20, 22, 22);
    g.textAlign = 'left'; g.font = '900 22px Cinzel, serif'; g.lineWidth = 5;
    g.strokeText(this._hudCoinStr, W - 166, 39);
    g.fillStyle = T.or; g.fillText(this._hudCoinStr, W - 166, 39);

    // 활성 효과
    let ex = W / 2 - 120;
    const fx = this.fxT;
    fx[0] = this.shieldT; fx[1] = this.chargeT; fx[2] = this.giantT; fx[3] = this.magnetT; fx[4] = this.goldT; fx[5] = this.burnT;
    g.font = '700 12px "Noto Sans KR", sans-serif'; g.textAlign = 'center';
    for (let i = 0; i < 6; i++) {
      if (fx[i] <= 0) continue;
      g.fillStyle = T.or; g.fillRect(ex, 96, 44, 18);
      g.fillStyle = T.sable; g.fillText(FX_LABEL[i], ex + 22, 109);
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

// 패턴 빌더 — t 는 '기사가 닿는 시각(초)', v(px/s)를 곱해 월드 좌표로. (API 설명: patterns.js)
const AIR = -2 * PHYS.jumpV / PHYS.gravity; // 1단 점프 체공 시간
const jumpH = (tau) => -PHYS.jumpV * tau - 0.5 * PHYS.gravity * tau * tau; // 점프 후 tau 초의 높이(px)
function makeBuilder(run) {
  let bx = 0, v = 400;
  return {
    at(x, speed) { bx = x; v = speed; },
    ob(kind, t, px = 0) { const [w, h] = art.OB_SIZE[kind]; run.spawn(G_OB, kind, bx + t * v + px, GY - h, w, h); },
    // 성문 폭은 20px 단위로 맞춘다 (스프라이트 캐시 키가 끝없이 늘지 않게)
    gate(t, dur) { run.spawn(G_GATE, 'gate', bx + t * v, -20, Math.max(60, Math.round((dur * v) / 20) * 20), GY - PHYS.gateGap + 20); },
    row(kind, t, h, n, dt) { for (let i = 0; i < n; i++) run.pick(kind, bx + (t + i * dt) * v, GY - h); },
    jumpArc(kind, t0, n, h0 = 0) {
      for (let i = 0; i < n; i++) { const tau = AIR * (0.12 + (0.76 * i) / Math.max(1, n - 1)); run.pick(kind, bx + (t0 + tau) * v, GY - h0 - jumpH(tau) - 30); }
    },
    apex(kind, t0, h0 = 0) { const tau = AIR / 2; run.pick(kind, bx + (t0 + tau) * v, GY - h0 - jumpH(tau) - 30); },
    plat(t, h, dur) { const p = run.plats.get(); p.x = bx + t * v; p.y = GY - h; p.w = dur * v; },
    pit(t, dur) { run.pit(bx + t * v, dur * v); },
  };
}
