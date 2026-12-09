// 지형 패턴 = 레벨 디자인의 최소 단위. 새 패턴은 배열에 추가만 하면 자동으로 섞인다.
// diff: 0~1 등장 난이도 (스테이지 level 이상이면 등장하지 않음) / len: 패턴 길이(px)
// 빌더 API (dx = 패턴 시작점 기준 px, h = 지면에서의 높이 px)
//   b.ob('stake'|'fence', dx)        지상 장애물 (stake=1단 점프, fence=2단 점프)
//   b.gate(dx, w)                    위에서 내려온 성문 (슬라이드로 통과)
//   b.row(kind, dx, h, n, gap)       일렬 배치 (kind: rune | coin | bigcoin)
//   b.arc(kind, dx, h, n, gap, peak) 포물선 배치 (점프 궤적 안내)
//   b.plat(dx, h, w)                 한쪽 방향 발판
//   b.pit(dx, w)                     구덩이
// 주의: 발판 아래에는 fence 를 두지 말 것 (발판 위 기사와 충돌).
export const PATTERNS = [
  // 1챕터 입문용: 점프 타이밍·슬라이드·금화 수집을 위험 없이 익힌다
  { id: 'runeHop', diff: 0, len: 560, build: (b) => { b.row('rune', 0, 22, 3, 56); b.arc('rune', 200, 30, 7, 36, 150); b.row('coin', 480, 22, 2, 40); } },
  { id: 'lowPlat', diff: 0, len: 620, build: (b) => { b.plat(120, 90, 300); b.row('coin', 140, 120, 7, 42); b.row('rune', 0, 22, 2, 56); b.row('rune', 460, 22, 3, 50); } },
  { id: 'stakeCoins', diff: 0.05, len: 600, build: (b) => { b.row('coin', 0, 22, 4, 44); b.ob('stake', 300); b.arc('coin', 230, 40, 6, 34, 130); b.row('rune', 500, 22, 2, 50); } },
  { id: 'runeLane', diff: 0, len: 560, build: (b) => { b.row('rune', 0, 22, 5, 56); b.row('coin', 290, 22, 6, 46); } },
  { id: 'coinLane', diff: 0, len: 520, build: (b) => { b.row('coin', 0, 22, 6, 46); b.arc('coin', 300, 22, 5, 40, 110); } },
  { id: 'stake', diff: 0, len: 520, build: (b) => { b.row('rune', 0, 22, 3, 56); b.ob('stake', 260); b.arc('rune', 190, 40, 6, 34, 120); b.row('coin', 420, 22, 3, 40); } },
  { id: 'gate', diff: 0.05, len: 520, build: (b) => { b.gate(200, 150); b.row('rune', 160, 16, 6, 38); } },
  { id: 'pit', diff: 0.1, len: 520, build: (b) => { b.row('coin', 20, 22, 4, 44); b.pit(220, 150); b.arc('rune', 170, 40, 7, 36, 140); } },
  { id: 'stakeTwin', diff: 0.15, len: 640, build: (b) => { b.ob('stake', 180); b.arc('rune', 110, 40, 5, 34, 120); b.ob('stake', 440); b.arc('rune', 370, 40, 5, 34, 120); } },
  { id: 'platform', diff: 0.2, len: 760, build: (b) => { b.plat(140, 120, 440); b.row('coin', 170, 150, 9, 46); b.ob('stake', 300); b.ob('stake', 460); b.row('rune', 620, 22, 3, 50); } },
  { id: 'fence', diff: 0.25, len: 620, build: (b) => { b.ob('fence', 280); b.arc('rune', 150, 50, 9, 36, 220); b.arc('coin', 250, 120, 3, 40, 110); } },
  { id: 'gateTwin', diff: 0.3, len: 720, build: (b) => { b.gate(160, 130); b.row('rune', 140, 16, 4, 38); b.row('coin', 320, 22, 2, 40); b.gate(430, 130); b.row('rune', 410, 16, 4, 38); } },
  { id: 'treasure', diff: 0.3, len: 600, build: (b) => { b.ob('stake', 220); b.arc('coin', 110, 40, 7, 38, 200); b.row('bigcoin', 225, 270, 1, 0); } },
  { id: 'stairs', diff: 0.35, len: 900, build: (b) => { b.plat(120, 100, 220); b.pit(260, 460); b.plat(400, 190, 220); b.row('rune', 140, 130, 5, 44); b.row('rune', 420, 220, 5, 44); b.row('coin', 760, 22, 3, 46); } },
  { id: 'mixed', diff: 0.4, len: 780, build: (b) => { b.ob('stake', 160); b.arc('rune', 90, 40, 5, 34, 120); b.gate(400, 140); b.row('rune', 380, 16, 5, 36); b.ob('stake', 700); } },
  { id: 'pitPlat', diff: 0.5, len: 820, build: (b) => { b.pit(160, 460); b.plat(320, 90, 160); b.arc('rune', 140, 40, 5, 40, 150); b.arc('rune', 470, 100, 5, 40, 150); } },
  { id: 'skyRoad', diff: 0.55, len: 900, build: (b) => { b.plat(100, 110, 260); b.plat(420, 170, 240); b.plat(720, 110, 160); b.row('coin', 120, 140, 6, 42); b.row('coin', 440, 200, 6, 40); b.ob('stake', 240); b.ob('stake', 560); } },
  { id: 'fencePit', diff: 0.6, len: 820, build: (b) => { b.ob('fence', 200); b.arc('rune', 80, 50, 8, 36, 220); b.pit(500, 170); b.arc('rune', 450, 40, 6, 40, 140); } },
  { id: 'gauntlet', diff: 0.7, len: 980, build: (b) => { b.ob('stake', 140); b.ob('stake', 330); b.gate(520, 140); b.row('rune', 500, 16, 5, 36); b.ob('fence', 840); b.arc('rune', 720, 50, 7, 36, 220); } },
  { id: 'gatePit', diff: 0.8, len: 860, build: (b) => { b.gate(120, 160); b.row('rune', 110, 16, 5, 36); b.pit(420, 180); b.arc('rune', 380, 40, 6, 44, 150); b.ob('stake', 780); } },
].sort((a, b) => a.diff - b.diff);

// 난이도 상한 내에서 고르되 어려운 패턴 쪽으로 약간 치우치게.
// prev: 직전 패턴 — 같은 패턴이 연달아 나오지 않게 옆 패턴으로 비켜 간다.
export function pickPattern(rng, level, prev = null) {
  let n = 0;
  while (n < PATTERNS.length && PATTERNS[n].diff <= level + 0.05) n++;
  let i = Math.min(n - 1, Math.floor(n * (1 - rng() ** 1.6)));
  if (PATTERNS[i] === prev && n > 1) i = i > 0 ? i - 1 : 1;
  return PATTERNS[i];
}
