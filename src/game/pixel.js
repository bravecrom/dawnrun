// 도트 초상화 — 출전 편성 · 기사단 · 상점 카드와 컷신에 쓰는 40×40 픽셀 아트.
// 질주 화면의 벡터 스프라이트(art.js)와 별개. 결과는 dataURL 로 캐시하고 CSS 에서 image-rendering: pixelated 로 키운다.
// 기사는 knights.js 의 look 데이터로 조립하고, 펫은 shape 별 그리기 함수.
// 기법: 법선 기반 3톤 음영(왼쪽 위 광원) · 선택적 외곽선(sel-out: 인접색을 어둡게) · 앤티앨리어싱 없는 래스터.
import { T, SKIN, HAIR } from '../data/palette.js';
import { drawCharge } from './art.js';

const N = 40;
const INK = '#221A22', WHITE = '#FFFFFF', BLUSH = '#F2788A', MOUTH = '#B5525C', STEEL = '#A9AEB8';
const M_AURA = 9, M_BACK = 1, M_ARMOR = 2, M_SKIN = 4, M_HAIR = 5, M_ACC = 6, M_FEAT = 7;

// ── 색 ─────────────────────────────────────────
const toneCache = new Map();
function tone(c, f) {
  const k = c + f;
  let o = toneCache.get(k);
  if (o) return o;
  const n = parseInt(c.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  o = '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1);
  toneCache.set(k, o);
  return o;
}
function mix(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
}
const METALS = new Set([T.or, T.argent]);

// ── 픽셀 버퍼 ──────────────────────────────────
class Pix {
  constructor() { this.c = new Array(N * N).fill(null); this.m = new Uint8Array(N * N); }
  in(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }
  set(x, y, col, m = M_FEAT) { if (this.in(x, y)) { this.c[y * N + x] = col; this.m[y * N + x] = m; } }
  mat(x, y) { return this.in(x, y) ? this.m[y * N + x] : 0; }
  col(x, y) { return this.in(x, y) ? this.c[y * N + x] : null; }
  rect(x, y, w, h, col, m) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, col, m); }
  // 타원 채우기 + 법선 음영. clip(x,y) 가 false 인 픽셀은 건너뛴다.
  ell(cx, cy, rx, ry, col, m, shade = true, clip = null) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny > 1 || (clip && !clip(x, y))) continue;
      let c = col;
      if (shade) { const L = -(nx * 0.6 + ny * 0.8); c = L > 0.5 ? tone(col, 0.22) : L < -0.6 ? tone(col, -0.3) : L < -0.2 ? tone(col, -0.14) : col; }
      this.set(x, y, c, m);
    }
  }
  tri(x0, y0, x1, y1, x2, y2, col, m) {
    const minX = Math.floor(Math.min(x0, x1, x2)), maxX = Math.ceil(Math.max(x0, x1, x2));
    const minY = Math.floor(Math.min(y0, y1, y2)), maxY = Math.ceil(Math.max(y0, y1, y2));
    const e = (ax, ay, bx, by, px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    const A = e(x0, y0, x1, y1, x2, y2);
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = e(x1, y1, x2, y2, px, py), w1 = e(x2, y2, x0, y0, px, py), w2 = e(x0, y0, x1, y1, px, py);
      if (A > 0 ? w0 >= 0 && w1 >= 0 && w2 >= 0 : w0 <= 0 && w1 <= 0 && w2 <= 0) this.set(x, y, col, m);
    }
  }
  line(x0, y0, x1, y1, col, m) { // 브레젠험
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
    for (;;) { this.set(x0, y0, col, m); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  }
  // 선택적 외곽선: 빈 칸 중 4방향에 채워진 칸이 있으면 그 색을 어둡게 (검은 테두리보다 부드럽다)
  outline() {
    const add = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (this.c[y * N + x]) continue;
      const n = this.col(x, y - 1) || this.col(x - 1, y) || this.col(x + 1, y) || this.col(x, y + 1);
      if (n && this.mat(x, y - 1) !== M_AURA && this.mat(x, y + 1) !== M_AURA) add.push(x, y, n);
    }
    for (let i = 0; i < add.length; i += 3) this.set(add[i], add[i + 1], tone(add[i + 2], -0.62), M_BACK);
  }
  url() {
    const c = document.createElement('canvas'); c.width = N; c.height = N;
    const g = c.getContext('2d');
    for (let i = 0; i < N * N; i++) if (this.c[i]) { g.fillStyle = this.c[i]; g.fillRect(i % N, (i / N) | 0, 1, 1); }
    return c.toDataURL();
  }
}

// 문장 도형을 작은 캔버스에 그려 알파를 이진화 → 픽셀 도장. 틴크처 규칙 위반 배색이면 테두리(fimbriation).
function emblem(P, type, field, color, cx, cy, size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  drawCharge(g, type, '#000', size / 2, size / 2, size * 0.44);
  const a = g.getImageData(0, 0, size, size).data, x0 = Math.round(cx - size / 2), y0 = Math.round(cy - size / 2);
  const on = (i, j) => i >= 0 && j >= 0 && i < size && j < size && a[(j * size + i) * 4 + 3] > 110;
  const fimb = METALS.has(field) === METALS.has(color);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    if (on(i, j)) P.set(x0 + i, y0 + j, j < size / 2 ? tone(color, 0.12) : color, M_ARMOR);
    else if (fimb && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) P.set(x0 + i, y0 + j, METALS.has(field) ? T.sable : T.argent, M_ARMOR);
  }
}

function aura(P) { // +10 각성 II: 금빛 점묘 후광 + 반짝임
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x + 0.5 - 20, y + 0.5 - 19);
    if (d > 16.5 && d < 19 && (x + y) % 2 === 0) P.set(x, y, d < 17.8 ? T.or : tone(T.or, 0.4), M_AURA);
  }
  for (const [x, y] of [[4, 7], [35, 5], [33, 30]]) { P.set(x, y, WHITE, M_AURA); P.set(x - 1, y, T.or, M_AURA); P.set(x + 1, y, T.or, M_AURA); P.set(x, y - 1, T.or, M_AURA); P.set(x, y + 1, T.or, M_AURA); }
}

// ── 기사 ───────────────────────────────────────
// 얼굴 행별 반폭(y=9부터). 눈 17~19, 입 23, 턱 26.
const FACE = {
  soft: [5, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 5, 5, 4, 3, 2],
  sharp: [5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4, 3, 2],
  old: [5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4, 3],
};
// 앞머리: x=12..27 열마다 머리카락이 내려오는 마지막 y
const FRINGE = {
  soft: [16, 15, 14, 13, 13, 14, 13, 12, 12, 13, 14, 13, 13, 14, 15, 16],
  side: [17, 17, 16, 16, 16, 15, 14, 14, 13, 13, 13, 12, 12, 12, 13, 14],
  short: [13, 13, 12, 12, 13, 12, 12, 11, 12, 12, 13, 12, 12, 13, 13, 13],
  spiky: [14, 15, 13, 14, 12, 14, 13, 12, 14, 13, 12, 14, 13, 15, 14, 14],
  part: [15, 14, 13, 12, 12, 11, 11, 10, 10, 11, 11, 12, 12, 13, 14, 15],
};
const EYES = [15, 22]; // 왼눈·오른눈의 왼쪽 x

function face(P, L, skin) {
  const rows = FACE[L.face] || FACE.soft;
  for (let i = 0; i < rows.length; i++) {
    const y = 9 + i, hw = rows[i];
    for (let x = 20 - hw; x < 20 + hw; x++) P.set(x, y, x >= 19 + hw - (i > 9 ? 1 : 0) ? tone(skin, -0.16) : skin, M_SKIN);
  }
  for (const y of [17, 18, 19]) { P.set(12, y, tone(skin, -0.08), M_SKIN); P.set(27, y, tone(skin, -0.22), M_SKIN); } // 귀
}

function features(P, L, skin, hc) {
  const has = (a) => L.acc && L.acc.includes(a);
  const eye = L.eye, eyeD = tone(eye, -0.45), eyeL = tone(eye, 0.4), glint = has('stars') ? '#FFE680' : WHITE;
  const browC = L.hc === 'white' || L.hc === 'platinum' ? tone(hc, -0.35) : tone(hc, -0.3);
  const shadow = tone(skin, -0.24);
  if (has('stubble')) for (let y = 24; y <= 26; y++) for (let x = 14; x < 26; x++) if ((x + y) % 2 === 0 && P.mat(x, y) === M_SKIN) P.set(x, y, tone(skin, -0.12)); // 턱선만 옅게
  for (const x0 of EYES) {
    const L0 = x0 === EYES[0];
    if (has('kind')) { P.set(x0, 18, INK); P.set(x0 + 1, 17, INK); P.set(x0 + 2, 18, INK); }
    else if (L.face === 'old') { P.set(x0 + 1, 18, INK); P.set(x0 + 2, 18, eyeD); P.set(x0, 17, shadow); P.set(x0 + 1, 17, shadow); P.set(x0 + 2, 17, shadow); }
    else {
      for (let i = 0; i < 3; i++) P.set(x0 + i, 17, INK);
      P.set(L0 ? x0 - 1 : x0 + 3, L.face === 'soft' || has('lashes') ? 18 : 17, INK); // 바깥 속눈썹
      P.set(x0, 18, glint); P.set(x0 + 1, 18, eye); P.set(x0 + 2, 18, eyeD);
      if (L.face === 'soft') { P.set(x0, 19, eye); P.set(x0 + 1, 19, eyeL); P.set(x0 + 2, 19, eye); }
      if (has('stars')) P.set(x0 + 2, 19, glint);
    }
    // 눈썹
    if (L.face === 'sharp') { P.set(L0 ? x0 : x0 + 2, 15, browC); P.set(x0 + 1, 15, browC); P.set(L0 ? x0 + 2 : x0, 16, browC); }
    else if (L.face === 'old') { for (let i = 0; i < 3; i++) P.set(x0 + i, 15, browC); P.set(L0 ? x0 : x0 + 2, 14, browC); }
    else { P.set(L0 ? x0 + 1 : x0, 15, browC); P.set(L0 ? x0 + 2 : x0 + 1, 15, browC); }
  }
  // 코
  P.set(20, 21, shadow); if (L.face !== 'soft') P.set(20, 20, tone(skin, -0.12));
  // 볼
  if (has('freckles')) for (const x of [15, 17, 22, 24]) P.set(x, 21, tone(skin, -0.3));
  else if (L.face === 'soft') for (const x of [15, 16, 23, 24]) P.set(x, 21, mix(skin, BLUSH, 0.45));
  if (has('soot')) { P.set(15, 21, '#5A4A48'); P.set(16, 22, '#5A4A48'); P.set(17, 22, tone('#5A4A48', 0.3)); }
  if (has('scar')) { P.set(22, 19, mix(skin, '#A0403A', 0.55)); P.set(23, 20, mix(skin, '#A0403A', 0.55)); P.set(24, 21, mix(skin, '#A0403A', 0.4)); }
  // 수염 (입보다 먼저)
  if (has('beard')) {
    P.ell(19.5, 26, 7.5, 7, hc, M_HAIR, false, (x, y) => y >= 21);
    for (let x = 17; x < 23; x++) P.set(x, 22, hc, M_HAIR);
  }
  if (has('shortbeard')) for (let y = 22; y <= 26; y++) for (let x = 13; x < 27; x++) if (P.mat(x, y) === M_SKIN && (y >= 24 || x <= 15 || x >= 24)) P.set(x, y, hc, M_HAIR);
  if (has('stache')) { for (let x = 17; x < 23; x++) P.set(x, 22, hc, M_HAIR); P.set(16, 23, hc, M_HAIR); P.set(23, 23, hc, M_HAIR); }
  // 입
  const m = L.mouth;
  if (m === 'grin') { P.set(18, 23, '#5A2730'); P.set(19, 23, WHITE); P.set(20, 23, WHITE); P.set(21, 23, '#5A2730'); P.set(19, 24, MOUTH); P.set(20, 24, MOUTH); }
  else if (m === 'smile') { P.set(19, 23, MOUTH); P.set(20, 23, MOUTH); P.set(18, 22, shadow); P.set(21, 22, shadow); }
  else if (m === 'smirk') { P.set(19, 23, tone(skin, -0.38)); P.set(20, 23, tone(skin, -0.38)); P.set(21, 22, tone(skin, -0.38)); }
  else { P.set(19, 23, tone(skin, -0.36)); P.set(20, 23, tone(skin, -0.36)); }
}

function backHair(P, L, hc) {
  const b = tone(hc, -0.14);
  switch (L.hair) {
    case 'long': P.ell(20, 21, 11, 15, b, M_BACK, false, (x, y) => y >= 11); break;
    case 'bob': P.ell(20, 17, 10.5, 9.5, b, M_BACK, false, (x, y) => y >= 11 && y <= 26); break;
    case 'pony': P.ell(31, 12, 3.5, 4.5, hc, M_HAIR); P.ell(32.5, 21, 3, 7.5, hc, M_HAIR); P.ell(31.5, 29, 2, 3, hc, M_HAIR); break;
    case 'twin': for (const cx of [8, 31]) { P.ell(cx, 19, 3.2, 8, hc, M_HAIR); P.ell(cx, 28, 2.2, 3.5, hc, M_HAIR); } break;
  }
}

function frontHair(P, L, hc) {
  if (L.hair === 'tonsure') { // 정수리를 민 수도승: 옆머리만
    for (let y = 12; y <= 17; y++) for (const x of [12, 13, 26, 27]) P.set(x, y, hc, M_HAIR);
    return;
  }
  if (L.hair !== 'hood') P.ell(19.5, 11.5, 9.6, 8.2, hc, M_HAIR, false, (x, y) => y <= 13);
  const fr = FRINGE[L.fringe];
  if (fr) for (let x = 12; x < 28; x++) for (let y = 7; y <= fr[x - 12]; y++) P.set(x, y, hc, M_HAIR);
  // 옆머리
  const side = { long: [12, 33], bob: [12, 25], short: [12, 17], spiky: [12, 17], pony: [12, 21], twin: [12, 21], braid: [12, 21], hood: [12, 16] }[L.hair] || [12, 17];
  for (let y = side[0]; y <= side[1]; y++) {
    let w = L.hair === 'long' ? (y < 17 ? 3 : 4) - (y > 30 ? y - 30 : 0) : L.hair === 'bob' ? (y > 23 ? 4 : 3) : 2;
    if (w < 1) w = 1;
    for (let i = 0; i < w; i++) { P.set(13 - i, y, hc, M_HAIR); P.set(26 + i, y, hc, M_HAIR); }
  }
  if (L.hair === 'spiky') {
    P.tri(11, 9, 9, 3, 15, 6, hc, M_HAIR); P.tri(15, 5, 16, 0, 20, 4, hc, M_HAIR);
    P.tri(20, 4, 25, 0, 24, 6, hc, M_HAIR); P.tri(24, 6, 31, 5, 27, 10, hc, M_HAIR);
  }
}

function braid(P, hc, tie) { // 왼쪽 어깨 앞으로 땋은 머리
  for (let y = 18; y <= 34; y++) for (let x = 9; x <= 12; x++) {
    if ((x === 9 || x === 12) && (y + (x === 9 ? 0 : 2)) % 4 === 0) continue;
    P.set(x, y, (y + x) % 4 === 0 ? tone(hc, -0.25) : (y % 4 === 1 ? tone(hc, 0.18) : hc), M_HAIR);
  }
  P.rect(9, 35, 4, 2, tie, M_ACC);
}

// 머리 음영: 위가 비면 밝게, 오른쪽·아래가 비면 어둡게, 앞머리 가닥 사이 홈, 천사 고리 하이라이트
function shadeHair(P, hc) {
  const hi = tone(hc, 0.2), lo = tone(hc, -0.22), ring = tone(hc, 0.42), out = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (P.mat(x, y) !== M_HAIR || P.col(x, y) !== hc) continue;
    let c = hc;
    if (P.mat(x, y - 1) !== M_HAIR) c = hi;
    else if (P.mat(x + 1, y) !== M_HAIR || P.mat(x, y + 1) !== M_HAIR) c = lo;
    if (x >= 12 && x < 28 && x % 3 === 0 && P.mat(x, y + 2) !== M_HAIR && y > 9) c = lo; // 가닥
    if ((y === 7 && x >= 14 && x <= 18) || (y === 8 && (x === 13 || x === 19))) c = ring;
    out.push(x, y, c);
  }
  for (let i = 0; i < out.length; i += 3) P.set(out[i], out[i + 1], out[i + 2], M_HAIR);
}

function armor(P, d, skin) {
  const field = T[d.colors[0]], ch = T[d.colors[1]];
  P.rect(17, 25, 6, 5, skin, M_SKIN); P.rect(17, 25, 6, 1, tone(skin, -0.3), M_SKIN); P.rect(17, 26, 6, 1, tone(skin, -0.18), M_SKIN);
  P.ell(19.5, 40, 9.5, 10, field, M_ARMOR, true, (x, y) => y >= 30); // 문장 서코트
  for (const cx of [7.5, 31.5]) P.ell(cx, 37, 7.5, 6.5, STEEL, M_ARMOR); // 어깨 갑옷
  P.rect(14, 29, 12, 2, tone(STEEL, -0.12), M_ARMOR); P.rect(15, 29, 10, 1, tone(STEEL, 0.25), M_ARMOR); // 목가리개
  emblem(P, d.charge, field, ch, 19.5, 35.5, 9);
}

function accessories(P, L, d, hc) {
  const has = (a) => L.acc && L.acc.includes(a);
  const tie = T[d.colors[0]] === T.argent ? T.gules : T[d.colors[0]];
  if (L.hair === 'braid') braid(P, hc, tie);
  if (L.hair === 'pony') P.rect(28, 9, 2, 3, tie, M_ACC);
  if (L.hair === 'twin') for (const x of [9, 29]) P.rect(x, 11, 2, 2, tie, M_ACC);
  if (has('helm')) {
    const H = '#565B67';
    P.ell(19.5, 10.5, 10.2, 8.6, H, M_ACC, true, (x, y) => y <= 13);
    P.rect(9, 12, 22, 2, tone(H, 0.22), M_ACC);
    P.rect(9, 14, 3, 10, tone(H, -0.1), M_ACC); P.rect(28, 14, 3, 10, tone(H, -0.25), M_ACC);
    P.rect(19, 14, 2, 3, tone(H, 0.1), M_ACC);
    for (const x of [11, 15, 24, 28]) P.set(x, 12, T.or, M_ACC);
  }
  if (L.hair === 'hood') {
    const H = tone(T[d.colors[0]], -0.15);
    P.ell(19.5, 15, 11.5, 13.5, H, M_ACC, true, (x, y) => y <= 29 && ((x + 0.5 - 19.5) / 7.6) ** 2 + ((y + 0.5 - 17.5) / 9.6) ** 2 > 1);
  }
  if (has('circlet')) {
    for (let x = 12; x < 28; x++) if (P.mat(x, 10) === M_HAIR) P.set(x, 10, x < 20 ? tone(T.or, 0.2) : T.or, M_ACC);
    P.set(19, 9, T.or, M_ACC); P.set(20, 9, T.or, M_ACC); P.set(19, 10, '#6FC3FF', M_ACC); P.set(20, 10, '#3F8FE0', M_ACC);
  }
  if (has('crown')) {
    P.rect(13, 6, 14, 2, T.or, M_ACC); P.rect(13, 6, 14, 1, tone(T.or, 0.3), M_ACC);
    for (const [x, h] of [[13, 2], [16, 3], [19, 4], [20, 4], [23, 3], [26, 2]]) for (let i = 1; i <= h; i++) P.set(x, 6 - i, i === h ? tone(T.or, 0.35) : T.or, M_ACC);
    P.set(19, 6, T.gules, M_ACC); P.set(20, 6, T.gules, M_ACC); P.set(16, 7, T.azure, M_ACC); P.set(23, 7, T.azure, M_ACC);
  }
  if (has('kerchief')) {
    const K = T[d.colors[0]];
    P.ell(19.5, 9.5, 9.8, 6.3, K, M_ACC, true, (x, y) => y <= 10);
    for (const [x, y] of [[14, 6], [18, 5], [22, 6], [17, 8], [21, 8], [25, 8]]) P.set(x, y, T.argent, M_ACC);
    P.set(29, 9, K, M_ACC); P.set(30, 8, K, M_ACC); P.set(30, 10, tone(K, -0.2), M_ACC); P.set(31, 9, tone(K, -0.2), M_ACC);
  }
  if (has('headband')) { for (let x = 11; x < 29; x++) if (P.mat(x, 11) === M_HAIR) P.set(x, 11, T.gules, M_ACC); P.set(29, 12, T.gules, M_ACC); P.set(30, 13, tone(T.gules, -0.2), M_ACC); }
  if (has('feather')) { P.tri(26, 11, 32, 1, 30, 0, '#F4F1E8', M_ACC); P.tri(26, 11, 31, 5, 33, 2, tone('#F4F1E8', -0.12), M_ACC); P.line(27, 10, 31, 2, '#8FB3DA', M_ACC); }
  if (has('leafpin')) { P.set(13, 10, T.vert, M_ACC); P.set(14, 9, tone(T.vert, 0.3), M_ACC); P.set(14, 10, T.vert, M_ACC); P.set(15, 9, T.vert, M_ACC); }
  if (has('earring')) { P.set(27, 21, T.or, M_ACC); P.set(27, 22, tone(T.or, 0.35), M_ACC); }
  if (has('eyepatch')) { P.rect(21, 16, 5, 4, '#1E1C22', M_ACC); P.line(21, 16, 13, 10, '#1E1C22', M_ACC); P.line(25, 16, 28, 14, '#1E1C22', M_ACC); }
  if (has('rope')) for (let i = 0; i < 17; i++) { const x = 11 + i, y = 31 + Math.floor((i * 8) / 16); P.set(x, y, i % 2 ? '#C89A5A' : '#8E6A3A', M_ACC); P.set(x, y + 1, '#8E6A3A', M_ACC); }
}

function knightBust(d, lv) {
  const P = new Pix(), L = d.look || { skin: 'light', hair: 'short', fringe: 'short', hc: 'brown', eye: '#5A4A3A', face: 'soft', mouth: 'calm', acc: [] };
  const skin = SKIN[L.skin] || SKIN.light, hc = HAIR[L.hc] || HAIR.brown;
  if (lv >= 10) aura(P);
  backHair(P, L, hc);
  armor(P, d, skin);
  face(P, L, skin);
  features(P, L, skin, hc);
  frontHair(P, L, hc);
  shadeHair(P, hc);
  // 앞머리·투구 바로 아래 피부에 그림자
  for (let y = N - 1; y > 0; y--) for (let x = 0; x < N; x++) if (P.mat(x, y) === M_SKIN && P.col(x, y) === skin && (P.mat(x, y - 1) === M_HAIR)) P.set(x, y, tone(skin, -0.2), M_SKIN);
  accessories(P, L, d, hc);
  P.outline();
  return P.url();
}

// ── 펫 ─────────────────────────────────────────
function petEyes(P, xs, y, lid = null) { // 큰 눈: 3×4 + 반짝임 2개
  for (const x of xs) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) P.set(x + i, y + j, j === 3 ? '#3A2E48' : INK);
    P.set(x, y, WHITE); P.set(x + 2, y + 2, '#8C86A0'); // 큰 반짝임(왼쪽 위) + 작은 반사광
    if (lid) { for (let i = 0; i < 3; i++) P.set(x + i, y, lid); P.set(x, y + 1, WHITE); }
  }
}
const cheeks = (P, pts, base) => { for (const [x, y] of pts) { P.set(x, y, mix(base, BLUSH, 0.55)); P.set(x + 1, y, mix(base, BLUSH, 0.55)); } };

const PET_SHAPES = {
  bird(P, C, A) {
    P.ell(9.5, 28, 4.5, 7.5, A, M_ARMOR); P.ell(30.5, 28, 4.5, 7.5, A, M_ARMOR);
    P.ell(20, 29, 10, 9, C, M_SKIN); P.ell(20, 31.5, 6, 6, tone(C, 0.3), M_SKIN);
    P.tri(13, 9, 14, 2, 18, 8, A, M_ACC); P.tri(17, 8, 20, 0, 22, 8, tone(A, 0.15), M_ACC); P.tri(22, 8, 26, 3, 26, 10, A, M_ACC);
    P.ell(20, 16, 10, 9, C, M_SKIN);
    P.tri(17.5, 18, 22.5, 18, 20, 23, '#E5A33A', M_FEAT); P.set(19, 18, tone('#E5A33A', 0.35)); P.set(20, 18, tone('#E5A33A', 0.35));
    petEyes(P, [13, 24], 13); cheeks(P, [[12, 19], [27, 19]], C);
    for (const x of [16, 17, 22, 23]) P.set(x, 38, '#E5A33A');
  },
  dragon(P, C, A) {
    P.ell(32, 35, 5, 2.5, C, M_SKIN);
    for (const s of [-1, 1]) { // 박쥐 날개: 막 두 장 + 위쪽 뼈대
      const x = (v) => 20 + s * v;
      P.tri(x(8), 22, x(19), 11, x(17), 27, tone(C, -0.28), M_ARMOR); P.tri(x(8), 22, x(17), 27, x(9), 31, tone(C, -0.38), M_ARMOR);
      P.line(x(8), 22, x(19), 11, A, M_ARMOR); P.line(x(8), 21, x(18), 11, A, M_ARMOR);
    }
    P.ell(20, 30, 9, 8, C, M_SKIN); P.ell(20, 32, 5, 5.5, A, M_ACC);
    for (let y = 29; y < 37; y += 2) for (let x = 17; x < 24; x++) if (P.mat(x, y) === M_ACC) P.set(x, y, tone(A, -0.18), M_ACC);
    P.tri(10, 12, 6, 2, 14, 9, A, M_ACC); P.tri(30, 12, 34, 2, 26, 9, A, M_ACC);
    P.ell(20, 17, 11, 9, C, M_SKIN); P.ell(20, 22, 6.5, 3.8, tone(C, 0.18), M_SKIN);
    P.set(18, 22, INK); P.set(22, 22, INK); P.set(23, 25, WHITE);
    petEyes(P, [12, 25], 13); cheeks(P, [[10, 19], [29, 19]], C);
  },
  helm(P, C, A) {
    for (let y = 26; y < 38; y++) for (let x = 11; x < 30; x++) if ((x + y) % 2 === 0 && ((x - 20) / 9) ** 2 + ((y - 29) / 8) ** 2 < 1) P.set(x, y, tone(A, 0.45), M_BACK);
    P.ell(24, 6, 8, 3.2, A, M_ACC); P.ell(30, 8, 3, 3, tone(A, -0.15), M_ACC);
    P.ell(20, 18, 11, 12, C, M_ARMOR, true, (x, y) => y <= 27);
    P.rect(9, 26, 23, 2, tone(C, -0.25), M_ARMOR); P.rect(19, 7, 2, 10, tone(C, 0.3), M_ARMOR);
    P.rect(11, 17, 19, 4, '#14131A', M_FEAT);
    const glow = tone(A, 0.55);
    for (const x of [13, 24]) { P.rect(x, 18, 3, 2, glow); P.set(x + 1, 17, tone(glow, 0.4)); }
    for (const x of [15, 18, 21, 24]) P.set(x, 23, '#14131A');
    for (const [x, y] of [[11, 13], [28, 13], [12, 24], [27, 24]]) P.set(x, y, T.or);
  },
  stag(P, C, A) {
    P.ell(20, 34, 8, 6, C, M_SKIN); P.ell(20, 36, 4, 3, tone(C, 0.35), M_SKIN, false);
    for (const s of [-1, 1]) {
      const x = s < 0 ? 15 : 24;
      for (const o of [0, 1]) { // 2px 두께 뿔
        P.line(x + o, 11, x + s * -2 + o, 1, A, M_ACC); P.line(x + s * -1, 6 + o, x + s * -6, 3 + o, A, M_ACC); P.line(x + s * -2, 3 + o, x + s * 2, 0 + o, A, M_ACC);
      }
      P.set(x + s * -6, 3, tone(A, 0.4), M_ACC); P.set(x + s * -2, 1, tone(A, 0.4), M_ACC);
    }
    P.ell(8, 16, 4.5, 2.2, C, M_SKIN); P.ell(32, 16, 4.5, 2.2, C, M_SKIN); P.set(7, 16, BLUSH); P.set(8, 16, BLUSH); P.set(32, 16, BLUSH); P.set(33, 16, BLUSH);
    P.ell(20, 19, 8.5, 9, C, M_SKIN); P.ell(20, 25.5, 5, 4, tone(C, 0.25), M_SKIN);
    P.rect(19, 27, 2, 1, '#3A2A30'); P.set(18, 26, '#3A2A30'); P.set(21, 26, '#3A2A30');
    for (const [x, y] of [[14, 12], [25, 13], [16, 10]]) P.set(x, y, tone(C, 0.4));
    petEyes(P, [13, 24], 16); cheeks(P, [[12, 22], [27, 22]], C);
  },
  hound(P, C, A) {
    P.ell(20, 34, 9, 6, C, M_SKIN); P.rect(12, 29, 17, 2, T.gules, M_ACC); P.set(20, 31, T.or, M_ACC); P.set(20, 32, tone(T.or, -0.2), M_ACC);
    P.ell(20, 19, 10, 9, C, M_SKIN); P.ell(20, 25, 5.5, 4, tone(C, 0.3), M_SKIN);
    P.ell(8.5, 21, 3.5, 7.5, A, M_ACC); P.ell(31.5, 21, 3.5, 7.5, A, M_ACC);
    P.ell(20, 22.5, 2.4, 1.6, INK, M_FEAT, false); P.set(19, 22, tone(INK, 0.5));
    P.set(19, 25, tone(C, -0.3)); P.set(20, 26, tone(C, -0.3)); P.set(21, 25, tone(C, -0.3));
    P.set(20, 27, '#E86A7A'); P.set(21, 27, '#E86A7A'); P.set(20, 28, '#C44A5A');
    P.rect(14, 12, 4, 2, tone(A, 0.2), M_ACC); P.rect(22, 12, 4, 2, tone(A, 0.2), M_ACC); // 눈썹 반점
    petEyes(P, [14, 15], 15); petEyes(P, [23], 15);
  },
  mouse(P, C, A) {
    P.line(29, 37, 35, 33, tone(C, -0.1), M_SKIN); P.line(35, 33, 34, 30, tone(C, -0.1), M_SKIN);
    P.ell(20, 33, 8, 6.5, C, M_SKIN);
    P.rect(12, 28, 17, 3, A, M_ACC); P.tri(24, 30, 31, 30, 27, 36, A, M_ACC);
    P.line(33, 37, 37, 22, '#D9DDE4', M_ACC); P.rect(32, 35, 3, 1, T.or, M_ACC);
    for (const cx of [9.5, 30.5]) { P.ell(cx, 10, 6, 6, C, M_SKIN); P.ell(cx, 10.5, 3.5, 3.5, '#F2A6B4', M_SKIN, false); }
    P.ell(20, 20, 10.5, 8.5, C, M_SKIN);
    P.rect(19, 23, 2, 2, '#E86A7A'); P.set(19, 23, '#F8A8B4');
    for (const [x0, y0, x1, y1] of [[8, 23, 14, 24], [8, 26, 14, 25], [26, 24, 32, 23], [26, 25, 32, 26]]) P.line(x0, y0, x1, y1, tone(C, -0.45));
    petEyes(P, [13, 24], 16); cheeks(P, [[12, 21], [27, 21]], C);
  },
  donkey(P, C, A) {
    const bag = T.tenne;
    P.ell(20, 34, 9, 6, C, M_SKIN);
    P.rect(7, 30, 6, 7, bag, M_ACC); P.rect(27, 30, 6, 7, tone(bag, -0.15), M_ACC); P.rect(7, 30, 6, 1, tone(bag, 0.3), M_ACC);
    P.set(9, 28, '#6FC3FF', M_ACC); P.set(9, 29, '#3F8FE0', M_ACC); P.set(30, 28, '#E86A7A', M_ACC); P.set(30, 29, T.gules, M_ACC);
    for (const cx of [13, 27]) { P.ell(cx, 7, 2.6, 7.5, C, M_SKIN); P.ell(cx, 7.5, 1.1, 5, '#F2A6B4', M_SKIN, false); }
    P.ell(20, 18, 8.5, 10, C, M_SKIN); P.ell(20, 25.5, 6.5, 4.5, A, M_SKIN);
    P.tri(16, 10, 20, 4, 24, 10, '#3A3540', M_HAIR); P.tri(18, 11, 21, 6, 23, 12, tone('#3A3540', 0.3), M_HAIR);
    P.set(17, 26, INK); P.set(22, 26, INK); P.set(19, 28, tone(A, -0.35)); P.set(20, 28, tone(A, -0.35));
    petEyes(P, [14, 23], 16, tone(C, -0.25)); // 반쯤 감긴 눈 — 고집쟁이
  },
};

function petBust(d, lv) {
  const P = new Pix(), C = T[d.colors[0]], A = T[d.colors[1]];
  if (lv >= 10) aura(P);
  (PET_SHAPES[d.shape] || PET_SHAPES.mouse)(P, C, A);
  P.outline();
  return P.url();
}

// ── 공개 API ─────────────────────────────────
const cache = new Map();
export function portrait(d, kind = 'knight', lv = 0) {
  const key = `${kind}:${d.id}:${lv >= 10 ? 1 : 0}`;
  let u = cache.get(key);
  if (!u) { u = kind === 'pet' ? petBust(d, lv) : knightBust(d, lv); cache.set(key, u); }
  return u;
}
