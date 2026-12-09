// 헤드리스 밸런스 시뮬레이터 — 캔버스 없이 Run.step() 만 돌려 봇이 플레이한다. (배포 대상 아님)
//   node tools/sim.mjs finish                                  결승선 너머 생성 검사(전 스테이지)
//   node tools/sim.mjs story  <lv> <선봉> <교대|x> <후원|x> <펫>  스테이지별 3판: 클리어·금화·시간·별·최저 체력
//   node tools/sim.mjs endless <lv> <선봉> <교대|x> <후원|x> <펫>  원정 5판: 거리·금화·태양 파편
// 예) node tools/sim.mjs story 3 bron maren greta bask
// 봇: 정답 경로를 σ40ms 오차로 따르고 동작의 6%(원정 4%)를 놓치는 '적당히 잘하는 사람'. 결과는 docs/02_systems/economy.md 에 기록.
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

// 봇: 각 패턴의 정답 경로(plan)를 따라 조작하되, 사람처럼 타이밍이 σ=40ms 흔들리고 miss 확률로 동작을 놓친다.
// (게임은 패턴을 '초' 단위로 깔고, 검증기가 ±60ms 오차까지 통과를 보장하므로 놓친 동작만 실패로 이어진다)
export function attachBot(r, miss, rand) {
  const q = [];
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());
  r.onPattern = (pat, x, v) => {
    for (const a of pat.plan) {
      if (rand() < miss) continue; // 놓침
      if (a[0] === 'j') q.push({ x: x + (a[1] + gauss() * 0.04) * v, f: () => r.jump() });
      else { q.push({ x: x + (a[1] + gauss() * 0.04) * v, f: () => r.slide(true) }); q.push({ x: x + (a[2] + gauss() * 0.04) * v, f: () => r.slide(false) }); }
    }
    q.sort((a, b) => a.x - b.x);
  };
  return q;
}
export function bot(r, q) {
  const wx = r.dist + PX, spd = r.speed * (r.chargeT > 0 ? 1.7 : 1);
  while (q.length && wx >= q[0].x) q.shift().f();
  // 보스 창: 예고선을 보고 반응 (상대속도가 빠르므로 일찍)
  const E = r.ents.live;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    if (e.dead || e.k !== 'bolt') continue;
    const ax = e.x - wx, rel = spd + 340, high = e.y + e.h < GY - 60;
    if (high) { if (ax < rel * 0.35 && ax + e.w > -30 && !r.p.slideHeld) r.slide(true); if (ax + e.w < -30 && r.p.slideHeld) r.slide(false); }
    else if (ax > 0 && ax < rel * 0.2 && r.p.ground) r.jump();
  }
}

export function play(opts, miss = 0.05, seed = 1) {
  let s = (seed * 48271 + 12345) % 2147483647; const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 8; i++) rand(); // 작은 시드의 첫 난수가 0 근처로 몰리는 것 방지
  const r = mkRun(opts);
  const q = attachBot(r, miss, rand);
  let res = null; r.onEnd = (x) => (res = x);
  const dt = 1 / 120; let t = 0, minHp = 1e9;
  while (!res && t < 900) { bot(r, q); r.step(dt); t += dt; if (r.state === 'run') minHp = Math.min(minHp, r.hp); }
  return { ...res, time: t, minHp, maxHp: r.maxHp, pitDeaths: r.falls };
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
    console.log(st.id, `clear ${clr}/3`, 'coins', avg((x) => x.coins), 'time', avg((x) => x.time) + 's', 'stars', avg((x) => x.stars * 100) / 100, 'minHp%', avg((x) => (x.minHp / x.maxHp) * 100), 'sun', rs.reduce((a, x) => a + x.mats.sun, 0), 'pit', rs.reduce((a, x) => a + x.pitDeaths, 0));
  }
}
if (cmd === 'endless') {
  const arg = (i, d) => (process.argv[i] === 'x' ? null : process.argv[i] || d);
  const lv = +(process.argv[3] || 0), k1 = arg(4, 'tom'), k2 = arg(5, null), sup = arg(6, null), pet = arg(7, 'cheese');
  const rs = [1, 2, 3, 4, 5].map((sd) => play({ mode: 'endless', lv, k1, k2, sup, pet }, 0.04, sd));
  console.log('endless', k1, 'lv' + lv, 'dist', rs.map((x) => x.distM).join(','), 'coins', rs.map((x) => x.coins).join(','), 'sun', rs.reduce((a, x) => a + x.mats.sun, 0), 'time', rs.map((x) => Math.round(x.time)).join(','));
}
