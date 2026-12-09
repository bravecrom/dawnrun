// 지형 공정성 검증기 — 모든 패턴을 실제 Run 물리로 돌려 '사람이 1단 점프로 통과 가능한가'를 검사한다. (배포 대상 아님)
//   node tools/verify.mjs          전 패턴 × 속도 표 + 위반 목록 (위반이 있으면 exit 1)
// 기준 (patterns.js 머리말과 같다)
//   ① 정답 경로(plan) 성공  ② 각 동작 타이밍 허용 폭 ≥ WIN  ③ 모든 동작을 ±JIT 씩 어긋나게 한 모든 조합 성공
//   ④ 위험물이 화면(가장 좁은 W=720)에 보인 뒤 동작까지 ≥ SEE  ⑤ 패턴 사이: 직전 착지 → 다음 첫 동작 ≥ REST
import { mkRun } from './sim.mjs';
const ROOT = new URL('../src/', import.meta.url).href;
const { PATTERNS } = await import(ROOT + 'game/patterns.js');
const { PHYS, GEN } = await import(ROOT + 'data/balance.js');
const PX = PHYS.playerX;
const SPEEDS = [400, 520, 628, 760]; // 스토리 400~628, 원정 최고 760
const WIN = 0.15, JIT = 0.06, SEE = 0.3, REST = 0.3, NARROW_W = 720;
const X0 = 700, DT = 1 / 120, AIR = (-2 * PHYS.jumpV) / PHYS.gravity;

// 패턴 하나를 평지 위에 깔고 plan(타이밍 오프셋 적용)대로 조작. 반환: 성공 여부·마지막 착지 시각(패턴 기준 초)
function trial(P, v, offs) {
  const r = mkRun({ k1: 'tom', k2: null, pet: null, stage: { id: 'v', ch: 1, n: 1, boss: false, len: 1e6, speed: v, drain: 0, level: 1, dmgScale: 1, potionEvery: 1e9, itemEvery: 1e9 } });
  r.ents.sweep(() => true); r.plats.sweep(() => true);
  r.genX = Infinity; r.actors.length = 0; r.hp = r.maxHp = 1e6; r.drain = 0;
  r.grounds[0].x1 = X0;
  r.builder.at(X0, v); P.build(r.builder);
  r.extendGround(X0 + (P.len + 3) * v);
  // 동작 → 월드 x 트리거 (슬라이드는 누름·뗌 두 개)
  const ev = [];
  P.plan.forEach((a, i) => {
    if (a[0] === 'j') ev.push({ x: X0 + (a[1] + offs[i][0]) * v, f: () => r.jump(), j: true });
    else { ev.push({ x: X0 + (a[1] + offs[i][0]) * v, f: () => r.slide(true) }); ev.push({ x: X0 + (a[2] + offs[i][1]) * v, f: () => r.slide(false), end: true }); }
  });
  ev.sort((a, b) => a.x - b.x);
  let k = 0, landT = 0, wasGround = true, lastJumped = false;
  const endX = X0 + (P.len + 1.2) * v;
  while (r.dist + PX < endX) {
    const wx = r.dist + PX;
    while (k < ev.length && wx >= ev[k].x) { if (ev[k].j) lastJumped = true; if (ev[k].end) landT = (wx - X0) / v; ev[k++].f(); }
    r.step(DT);
    if (r.hits > 0 || r.state !== 'run' || r.p.rescue) return { ok: false };
    if (!wasGround && r.p.ground && lastJumped) landT = (r.dist + PX - X0) / v;
    wasGround = r.p.ground;
  }
  return { ok: true, landT };
}

// 위험물(장애물·성문·구덩이 시작) 목록 — 시야 검사용
function hazards(P, v) {
  const r = mkRun({ k1: 'tom', k2: null, pet: null });
  r.ents.sweep(() => true); r.plats.sweep(() => true); r.grounds[0].x1 = 1e9;
  r.builder.at(0, v); P.build(r.builder);
  const xs = r.ents.live.filter((e) => e.g === 0 || e.g === 1).map((e) => e.x);
  r.grounds.slice(0, -1).forEach((g) => xs.push(g.x1));
  return xs.sort((a, b) => a - b).map((x) => x / v);
}

const zero = (P) => P.plan.map(() => [0, 0]);
function window(P, v, i, side) {
  const at = (d) => { const o = zero(P); o[i][side] = d; return trial(P, v, o).ok; };
  let lo = 0, hi = 0;
  while (lo > -0.6 && at(lo - 0.01)) lo -= 0.01;
  while (hi < 0.6 && at(hi + 0.01)) hi += 0.01;
  return hi - lo;
}

const bad = [];
const rows = [];
let worstRestIn = 9, worstRestOut = 9;
const firstAct = new Map(), tail = new Map();
for (const P of PATTERNS) {
  const row = { id: P.id, n: P.plan.length };
  let minWin = 9, minSee = 9, tailMax = 0;
  for (const v of SPEEDS) {
    const base = trial(P, v, zero(P));
    if (!base.ok) { bad.push(`${P.id} @${v}: 정답 경로 실패`); minWin = 0; continue; }
    tailMax = Math.max(tailMax, base.landT ? base.landT - P.len : -P.len);
    // ② 허용 폭
    P.plan.forEach((a, i) => {
      const sides = a[0] === 'j' ? [0] : [0, 1];
      for (const s of sides) {
        const w = window(P, v, i, s);
        minWin = Math.min(minWin, w);
        if (w < WIN - 1e-9) bad.push(`${P.id} @${v}: 동작 ${i + 1}${a[0] === 's' ? (s ? '(뗌)' : '(누름)') : ''} 허용 폭 ${(w * 1000) | 0}ms`);
      }
    });
    // ③ ±JIT 모든 조합
    const n = P.plan.reduce((a, x) => a + (x[0] === 'j' ? 1 : 2), 0);
    for (let mask = 0; mask < 1 << n; mask++) {
      let b = 0;
      const o = P.plan.map((a) => (a[0] === 'j' ? [(mask >> b++) & 1 ? JIT : -JIT, 0] : [(mask >> b++) & 1 ? JIT : -JIT, (mask >> b++) & 1 ? JIT : -JIT]));
      if (!trial(P, v, o).ok) { bad.push(`${P.id} @${v}: ±${JIT * 1000}ms 조합 실패 (${o.map((x) => x.map((y) => (y > 0 ? '+' : y < 0 ? '-' : '0')).join('')).join(' ')})`); break; }
    }
    // ④ 시야: 각 동작 시각에, 그 동작이 넘는 위험물이 얼마나 일찍 보였나
    const hz = hazards(P, v);
    for (const a of P.plan) {
      // 이 동작이 넘는 위험물 = 동작 직후 체공 시간(+0.2s) 안에 시작하는 것. 없으면 발판으로 올라가는 '선택' 동작
      const t = a[1], h = hz.find((x) => x > t - 0.05 && x < t + AIR + 0.2);
      if (h === undefined) continue;
      const seenAt = h - (NARROW_W - PX) / v; // 위험물이 화면 오른쪽 끝에 들어온 시각
      const see = t - seenAt;
      minSee = Math.min(minSee, see);
      if (see < SEE) bad.push(`${P.id} @${v}: 위험물이 보인 뒤 ${(see * 1000) | 0}ms 만에 동작해야 함 (W=${NARROW_W})`);
    }
  }
  if (P.plan.length) { firstAct.set(P.id, Math.min(...P.plan.map((a) => a[1]))); tail.set(P.id, tailMax); }
  row.win = minWin === 9 ? '-' : `${(minWin * 1000) | 0}ms`;
  row.see = minSee === 9 ? '-' : `${(minSee * 1000) | 0}ms`;
  row.tail = P.plan.length ? `${tailMax.toFixed(2)}s` : '-';
  rows.push(row);
}
// ⑤ 패턴 사이: 가장 짧은 간격(gap0)에서 '가장 늦게 끝나는 패턴' → '가장 일찍 시작하는 패턴'
const lateTail = Math.max(...tail.values()), early = Math.min(...firstAct.values());
const rest = -lateTail + GEN.gap0 + early;
if (rest < REST) bad.push(`패턴 사이 휴식 ${rest.toFixed(2)}s < ${REST}s (마지막 착지 ${lateTail.toFixed(2)}s, 첫 동작 ${early.toFixed(2)}s, gap0 ${GEN.gap0}s)`);

console.table(rows);
console.log(`패턴 사이 최소 휴식 ${rest.toFixed(2)}s (기준 ≥${REST}s)`);
console.log(bad.length ? `위반 ${bad.length}건\n- ` + bad.join('\n- ') : '위반 없음 ✓');
process.exit(bad.length ? 1 : 0);
