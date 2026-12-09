// 지형 패턴 = 레벨 디자인의 최소 단위. 새 패턴은 배열에 추가만 하면 자동으로 섞인다.
//
// ■ 시간 단위 설계 (v0.2) — 기본은 1단 점프
//   가로 위치는 px 이 아니라 '초'다. 빌더가 현재 속도(v px/s)를 곱해 배치하므로 속도가 빨라져도
//   동작 사이의 반응 시간은 그대로다. 높이(h)만 px.  t = 기사가 그 지점에 닿는 시각(패턴 시작 기준).
//   1단 점프: 체공 ≈0.69s · 최고 ≈160px · 최고점까지 ≈0.34s (balance.js › PHYS)
//
// ■ 공정성 — `node tools/verify.mjs` 가 전 패턴 × 속도(400~760) 를 실제 물리로 검사한다
//   - 정답 경로(plan)가 1단 점프로 성공
//   - 각 동작의 타이밍 허용 폭 ≥ 150ms, 모든 동작을 ±60ms 씩 어긋나게 눌러도 성공
//   - 패턴 사이 간격(GEN)과 합쳐 직전 착지 → 다음 동작 ≥ 0.3s
//
// 빌더 API
//   b.ob('stake'|'fence', t, px=0)   지상 장애물 (stake 낮음 · fence 높음, 둘 다 1단 점프) — px 는 추가 오프셋
//   b.gate(t, dur)                   위에서 내려온 성문 (슬라이드로 통과)
//   b.pit(t, dur)                    구덩이 (빠지면 즉사)
//   b.plat(t, h, dur)                한쪽 방향 발판 (아래에서 뚫고 올라가 위에 착지)
//   b.row(kind, t, h, n, dt)         일렬 배치 (kind: rune | coin | bigcoin)
//   b.jumpArc(kind, t0, n, h0=0)     t0 에 점프했을 때의 실제 궤적 위에 배치 (= 점프 타이밍 안내선)
//   b.apex(kind, t0, h0=0)           t0 점프의 최고점에 1개
// plan: 정답 경로 — ['j', t] 점프 / ['s', t0, t1] 슬라이드 유지. 검증기와 시뮬레이터 봇이 쓴다.
// diff: 0~1 등장 난이도 (스테이지 level + 0.05 이하만 등장) / len: 패턴 길이(초)
// 주의: 발판 아래에 fence 를 두지 말 것 (발판 위 기사와 충돌).
export const PATTERNS = [
  // ── 입문 (1챕터): 점프·슬라이드·수집을 익힌다 ──
  { id: 'runeLane', diff: 0, len: 1.3, plan: [], build: (b) => { b.row('rune', 0.1, 22, 5, 0.14); b.row('coin', 0.85, 22, 4, 0.1); } },
  { id: 'coinLane', diff: 0, len: 1.4, plan: [], build: (b) => { b.row('coin', 0.1, 22, 5, 0.1); b.jumpArc('coin', 0.65, 6); } },
  { id: 'runeHop', diff: 0, len: 1.4, plan: [], build: (b) => { b.row('rune', 0.1, 22, 3, 0.14); b.jumpArc('rune', 0.55, 7); } },
  { id: 'lowPlat', diff: 0, len: 1.7, plan: [['j', 0.1]], build: (b) => { b.plat(0.3, 80, 1.0); b.row('coin', 0.7, 112, 6, 0.1); b.row('rune', 0.1, 22, 2, 0.12); } },
  { id: 'stake', diff: 0, len: 1.4, plan: [['j', 0.5]], build: (b) => { b.ob('stake', 0.8); b.jumpArc('rune', 0.5, 6); b.row('coin', 1.25, 22, 2, 0.1); } },
  { id: 'stakeCoins', diff: 0.05, len: 1.5, plan: [['j', 0.55]], build: (b) => { b.row('coin', 0.05, 22, 3, 0.1); b.ob('stake', 0.85); b.jumpArc('coin', 0.55, 6); } },
  { id: 'gate', diff: 0.05, len: 1.4, plan: [['s', 0.45, 1.15]], build: (b) => { b.gate(0.7, 0.3); b.row('rune', 0.62, 16, 5, 0.09); } },
  { id: 'pit', diff: 0.1, len: 1.4, plan: [['j', 0.55]], build: (b) => { b.row('coin', 0.05, 22, 4, 0.1); b.pit(0.75, 0.3); b.jumpArc('rune', 0.55, 7); } },
  // ── 초중반 ──
  { id: 'stakeTwin', diff: 0.15, len: 2.2, plan: [['j', 0.4], ['j', 1.45]], build: (b) => {
    b.ob('stake', 0.7); b.jumpArc('rune', 0.4, 5); b.ob('stake', 1.75); b.jumpArc('rune', 1.45, 5);
  } },
  { id: 'stakePair', diff: 0.2, len: 1.5, plan: [['j', 0.5]], build: (b) => { b.ob('stake', 0.8); b.ob('stake', 0.8, 40); b.jumpArc('rune', 0.5, 7); } },
  { id: 'platform', diff: 0.2, len: 2.3, plan: [['j', 0.3]], build: (b) => {
    b.plat(0.5, 110, 1.2); b.row('coin', 0.85, 140, 8, 0.1); b.ob('stake', 1.3); b.row('rune', 1.95, 22, 3, 0.1);
  } },
  { id: 'fence', diff: 0.25, len: 1.5, plan: [['j', 0.5]], build: (b) => { b.ob('fence', 0.8); b.jumpArc('rune', 0.5, 8); } },
  { id: 'gateTwin', diff: 0.3, len: 2.1, plan: [['s', 0.4, 1.8]], build: (b) => {
    b.gate(0.6, 0.25); b.row('rune', 0.55, 16, 4, 0.09); b.gate(1.35, 0.25); b.row('rune', 1.3, 16, 4, 0.09);
  } },
  { id: 'treasure', diff: 0.3, len: 1.5, plan: [['j', 0.5]], build: (b) => { b.ob('stake', 0.8); b.jumpArc('coin', 0.5, 6); b.apex('bigcoin', 0.5); } },
  // ── 중반: 발판·구덩이 조합 ──
  { id: 'stairs', diff: 0.35, len: 2.9, plan: [['j', 0.25], ['j', 1.0]], build: (b) => {
    b.plat(0.3, 90, 0.9); b.pit(0.55, 1.45); b.plat(1.45, 160, 0.85);
    b.row('rune', 0.7, 120, 3, 0.1); b.row('rune', 1.6, 190, 5, 0.1); b.row('coin', 2.55, 22, 3, 0.1);
  } },
  { id: 'mixed', diff: 0.4, len: 2.8, plan: [['j', 0.3], ['s', 1.35, 2.05], ['j', 2.3]], build: (b) => {
    b.ob('stake', 0.6); b.jumpArc('rune', 0.3, 5); b.gate(1.6, 0.25); b.row('rune', 1.55, 16, 4, 0.09);
    b.ob('stake', 2.6); b.jumpArc('rune', 2.3, 5);
  } },
  { id: 'pitPlat', diff: 0.5, len: 2.3, plan: [['j', 0.5], ['j', 1.3]], build: (b) => {
    b.pit(0.6, 1.3); b.plat(1.0, 60, 0.45); b.jumpArc('rune', 0.5, 5); b.jumpArc('rune', 1.3, 6, 60);
  } },
  { id: 'skyRoad', diff: 0.55, len: 2.6, plan: [['j', 0.6], ['j', 1.8]], build: (b) => {
    b.plat(0.3, 110, 0.8); b.plat(1.3, 170, 0.7); b.row('coin', 0.45, 140, 6, 0.1); b.row('coin', 1.45, 200, 5, 0.1);
    b.ob('stake', 0.9); b.ob('stake', 2.1);
  } },
  // ── 후반 ──
  { id: 'fencePit', diff: 0.6, len: 2.3, plan: [['j', 0.3], ['j', 1.55]], build: (b) => {
    b.ob('fence', 0.6); b.jumpArc('rune', 0.3, 7); b.pit(1.75, 0.3); b.jumpArc('rune', 1.55, 6);
  } },
  { id: 'gauntlet', diff: 0.7, len: 3.9, plan: [['j', 0.2], ['j', 1.2], ['s', 2.2, 2.95], ['j', 3.3]], build: (b) => {
    b.ob('stake', 0.5); b.ob('stake', 1.5); b.jumpArc('rune', 1.2, 5); b.gate(2.5, 0.25); b.row('rune', 2.45, 16, 4, 0.09);
    b.ob('fence', 3.6); b.jumpArc('rune', 3.3, 7);
  } },
  { id: 'gatePit', diff: 0.8, len: 2.9, plan: [['s', 0.3, 1.0], ['j', 1.15], ['j', 2.15]], build: (b) => {
    b.gate(0.5, 0.3); b.row('rune', 0.45, 16, 4, 0.09); b.pit(1.35, 0.3); b.jumpArc('rune', 1.15, 6); b.ob('stake', 2.45);
  } },
  { id: 'fenceGate', diff: 0.9, len: 2.3, plan: [['j', 0.3], ['s', 1.3, 2.1]], build: (b) => {
    b.ob('fence', 0.6); b.jumpArc('rune', 0.3, 7); b.gate(1.6, 0.3); b.row('rune', 1.55, 16, 4, 0.09);
  } },
].sort((a, b) => a.diff - b.diff);

// 구덩이(낙사 = 즉사)가 있는 패턴 표시 — 로드 시 한 번, 빌더를 흉내 내어 판별
const NOP = () => {};
for (const P of PATTERNS) { let pit = false; P.build({ ob: NOP, gate: NOP, row: NOP, jumpArc: NOP, apex: NOP, plat: NOP, pit: () => { pit = true; } }); P.pit = pit; }

// 난이도 상한 내에서 고르되 어려운 패턴 쪽으로 약간 치우치게.
// prev: 직전 패턴 — 같은 패턴이 연달아 나오지 않게 옆 패턴으로 비켜 가고,
//       구덩이 패턴 다음에는 구덩이 없는 패턴을 둔다 (즉사 위험 사이의 숨 돌릴 틈).
export function pickPattern(rng, level, prev = null) {
  let n = 0;
  while (n < PATTERNS.length && PATTERNS[n].diff <= level + 0.05) n++;
  let i = Math.min(n - 1, Math.floor(n * (1 - rng() ** 1.6)));
  if (prev && prev.pit && PATTERNS[i].pit) { let j = i; while (j > 0 && PATTERNS[j].pit) j--; if (!PATTERNS[j].pit) i = j; }
  if (PATTERNS[i] === prev && n > 1) i = i > 0 ? i - 1 : 1;
  return PATTERNS[i];
}
