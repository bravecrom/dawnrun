// 헤드리스 밸런스 시뮬레이터 — 캔버스 없이 Run.step() 만 돌려 봇이 플레이한다. (배포 대상 아님)
//   node tools/sim.mjs finish                                  결승선 너머 생성 검사(전 스테이지)
//   node tools/sim.mjs story  <lv> <선봉> <교대|x> <후원|x> <펫>  스테이지별 3판: 클리어·금화·시간·별·최저 체력
//   node tools/sim.mjs endless <lv> <선봉> <교대|x> <후원|x> <펫>  원정 5판: 거리·금화·태양 파편
// 예) node tools/sim.mjs story 3 bron maren greta bask
// 봇: 장애물 6%(원정 4%)를 놓치는 '적당히 잘하는 사람'. 결과는 docs/02_systems/economy.md 에 기록.
const ROOT = new URL('../src/', import.meta.url).href;
const { Run } = await import(ROOT + 'game/run.js');
const { STAGES } = await import(ROOT + 'data/stages.js');
const { runnerOf, petOf } = await import(ROOT + 'systems/progression.js');
const { PHYS } = await import(ROOT + 'data/balance.js');
const GY = PHYS.groundY, PX = PHYS.playerX;

export function mkRun({ mode = 'story', stage = null, k1 = 'tom', k2 = 'oswin', sup = null, pet = 'cheese', lv = 0, boosters = {} }) {
  const S = { knights: {}, pets: {} };
  for (const id of [k1, k2, sup]) if (id) S.knights[id] = { lv };
  if (pet) S.pets[pet] = { lv };
  const runners = [runnerOf(S, k1)]; if (k2) runners.push(runnerOf(S, k2));
  const r = new Run({ mode, stage, runners, boosters, support: sup ? runnerOf(S, sup) : null, pet: pet ? petOf(S, pet) : null, g: null });
  r.resize(960, 1);
  return r;
}

// 간단한 봇: 장애물/구덩이 앞에서 점프, 성문 앞에서 슬라이드. miss 확률로 실수.
export function bot(r, miss, rand) {
  const p = r.p, wx = r.dist + PX, spd = r.speed * (r.chargeT > 0 ? 1.7 : 1);
  const look = spd * 0.2;
  let wantSlide = false;
  const E = r.ents.live;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    if (e.dead || e.g > 1) continue;
    const ax = e.x - wx;
    if (e.k === 'bolt') { // 보스 창: 상대속도가 빠르므로 더 일찍 반응
      const rel = spd + 340, high = e.y + e.h < GY - 60;
      if (high) { if (ax < rel * 0.35 && ax + e.w > -30) wantSlide = true; }
      else if (ax > 0 && ax < rel * 0.2 && p.ground) r.jump();
      continue;
    }
    if (e.g === 1) { if (ax < 90 + spd * 0.05 && ax + e.w > -20) wantSlide = true; continue; }
    if (e._seen === undefined) e._seen = rand() < miss;
    if (e._seen) continue;
    if (ax > 0 && ax < look && p.ground) r.jump();
    if (e.h > 100 && ax < 80 && ax + e.w > -10 && !p.ground && p.jumps < 2 && p.vy > -200) r.jump();
  }
  // 구덩이
  if (p.ground && !r.groundAt(wx + spd * 0.12) && !p.slideHeld) r.jump();
  if (!p.ground && p.vy > 0 && !r.groundAt(wx) && !r.groundAt(wx + 60) && p.jumps < 2) r.jump();
  if (wantSlide !== p.slideHeld) r.slide(wantSlide);
}

export function play(opts, miss = 0.05, seed = 1) {
  let s = seed; const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const r = mkRun(opts);
  let res = null; r.onEnd = (x) => (res = x);
  const dt = 1 / 120; let t = 0, minHp = 1e9;
  while (!res && t < 900) { bot(r, miss, rand); r.step(dt); t += dt; if (r.state === 'run') minHp = Math.min(minHp, r.hp); }
  return { ...res, time: t, minHp, maxHp: r.maxHp };
}

const [,, cmd] = process.argv;
if (cmd === 'finish') {
  let bad = 0;
  for (const st of STAGES) {
    const r = mkRun({ stage: st });
    let guard = 0;
    while (r.genX !== Infinity && guard++ < 10000) r.gen();
    let maxX = 0; for (const e of r.ents.live) if (e.g !== 8) maxX = Math.max(maxX, e.x + e.w);
    const lastPitEnd = r.grounds.slice(0, -1).reduce((a, g) => Math.max(a, g.x1), 0);
    const ok = maxX < r.finishX && lastPitEnd < r.finishX;
    if (!ok) bad++;
    console.log(st.id, ok ? 'OK' : 'OVERSHOOT', Math.round(r.finishX - maxX), 'px margin', 'runes', r.runeTotal);
  }
  console.log('bad', bad);
}
if (cmd === 'story') {
  const arg = (i, d) => (process.argv[i] === 'x' ? null : process.argv[i] || d);
  const lv = +(process.argv[3] || 0), k1 = arg(4, 'tom'), k2 = arg(5, 'oswin'), sup = arg(6, null), pet = arg(7, 'cheese');
  for (const st of STAGES) {
    const rs = [1, 2, 3].map((sd) => play({ stage: st, lv, k1, k2, sup, pet }, 0.06, sd));
    const clr = rs.filter((x) => x.cleared).length;
    const avg = (f) => Math.round(rs.reduce((a, x) => a + f(x), 0) / rs.length);
    console.log(st.id, `clear ${clr}/3`, 'coins', avg((x) => x.coins), 'time', avg((x) => x.time) + 's', 'stars', avg((x) => x.stars * 100) / 100, 'minHp%', avg((x) => (x.minHp / x.maxHp) * 100), 'sun', rs.reduce((a, x) => a + x.mats.sun, 0));
  }
}
if (cmd === 'endless') {
  const lv = +(process.argv[3] || 0), k1 = process.argv[4] || 'tom', k2 = (process.argv[5] || 'x') === 'x' ? null : process.argv[5], sup = process.argv[6] || null, pet = process.argv[7] || 'cheese';
  const rs = [1, 2, 3, 4, 5].map((sd) => play({ mode: 'endless', lv, k1, k2, sup, pet }, 0.04, sd));
  console.log('endless', k1, 'lv' + lv, 'dist', rs.map((x) => x.distM).join(','), 'coins', rs.map((x) => x.coins).join(','), 'sun', rs.reduce((a, x) => a + x.mats.sun, 0), 'time', rs.map((x) => Math.round(x.time)).join(','));
}
