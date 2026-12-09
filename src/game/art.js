// 절차적 아트: 이미지 파일 없이 기하 도형으로 그린다(문장학의 평면·기하 언어).
// 모든 스프라이트는 첫 사용 시 오프스크린 캔버스에 한 번 그려 캐시하고, 이후엔 drawImage 만 한다.
import { T, BIOMES } from '../data/palette.js';
import { createRng, hashStr } from '../core/rng.js';
import { PHYS, VIEW_H } from '../data/balance.js';

const H = VIEW_H, GY = PHYS.groundY, TAU = Math.PI * 2;
const TILE = 1024; // 배경 타일 폭
let S = 1;
const cache = new Map();

// 스프라이트 래스터 배율은 0.05 단위로 양자화 → 모바일 주소창이 들락날락하는 미세 리사이즈에 캐시를 버리지 않는다
export function setScale(s) {
  const q = Math.max(0.25, Math.round(s * 20) / 20);
  if (q !== S) { S = q; cache.clear(); }
}

function canvas(w, h, sc) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * sc));
  c.height = Math.max(1, Math.ceil(h * sc));
  const g = c.getContext('2d');
  g.scale(sc, sc);
  return { c, g };
}

function sprite(key, w, h, draw) {
  let c = cache.get(key);
  if (!c) { const o = canvas(w, h, S); draw(o.g); c = o.c; cache.set(key, c); }
  return c;
}

// ── 도형 헬퍼 ───────────────────────────────
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); }
function tri(g, a, b, c, d, e, f) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.closePath(); g.fill(); }
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); }
function poly(g, pts, cx, cy, s) { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(cx + pts[i] * s, cy + pts[i + 1] * s); g.closePath(); g.fill(); }
function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

// ── 문장 도형(charge) ──────────────────────────
export function drawCharge(g, type, color, cx, cy, r) {
  g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'butt';
  switch (type) {
    case 'sun':
      circ(g, cx, cy, r * 0.5);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a);
        tri(g, cx + c * r * 0.6 - s * r * 0.16, cy + s * r * 0.6 + c * r * 0.16, cx + c * r * 0.6 + s * r * 0.16, cy + s * r * 0.6 - c * r * 0.16, cx + c * r, cy + s * r);
      }
      break;
    case 'cross': g.fillRect(cx - r * 0.22, cy - r, r * 0.44, r * 2); g.fillRect(cx - r * 0.8, cy - r * 0.45, r * 1.6, r * 0.44); break;
    case 'crown': poly(g, [-1, 0.6, -1, -0.5, -0.5, 0, 0, -0.8, 0.5, 0, 1, -0.5, 1, 0.6], cx, cy, r); break;
    case 'flame':
      g.beginPath(); g.moveTo(cx, cy - r); g.quadraticCurveTo(cx + r, cy + r * 0.1, cx, cy + r); g.quadraticCurveTo(cx - r, cy + r * 0.1, cx, cy - r); g.fill(); break;
    case 'tower':
      g.fillRect(cx - r * 0.55, cy - r * 0.35, r * 1.1, r * 1.3);
      for (let i = 0; i < 3; i++) g.fillRect(cx - r * 0.55 + i * r * 0.42, cy - r * 0.75, r * 0.26, r * 0.45);
      break;
    case 'chevron': g.lineWidth = r * 0.45; g.beginPath(); g.moveTo(cx - r, cy + r * 0.55); g.lineTo(cx, cy - r * 0.4); g.lineTo(cx + r, cy + r * 0.55); g.stroke(); break;
    case 'star':
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.42 : r; g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); }
      g.closePath(); g.fill(); break;
    case 'leaf': ell(g, cx, cy, r * 0.42, r, 0.6); break;
    case 'chalice':
      g.beginPath(); g.arc(cx, cy - r * 0.35, r * 0.7, 0, Math.PI); g.fill();
      g.fillRect(cx - r * 0.12, cy - r * 0.1, r * 0.24, r * 0.75); g.fillRect(cx - r * 0.5, cy + r * 0.6, r, r * 0.25); break;
    case 'pale': g.fillRect(cx - r * 0.38, cy - r * 1.5, r * 0.76, r * 3); break;
    case 'horseshoe': g.lineWidth = r * 0.4; g.beginPath(); g.arc(cx, cy, r * 0.65, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); break;
    case 'hammer': g.fillRect(cx - r * 0.8, cy - r * 0.85, r * 1.6, r * 0.6); g.fillRect(cx - r * 0.15, cy - r * 0.3, r * 0.3, r * 1.3); break;
    case 'lantern':
      g.fillRect(cx - r * 0.5, cy - r * 0.45, r, r * 1.2); tri(g, cx - r * 0.6, cy - r * 0.45, cx + r * 0.6, cy - r * 0.45, cx, cy - r);
      g.fillStyle = T.sable; g.fillRect(cx - r * 0.25, cy - r * 0.2, r * 0.5, r * 0.6); break;
    case 'wing': // 날개(vol) — 깃 세 장
      for (let i = 0; i < 3; i++) ell(g, cx - r * 0.15 + i * r * 0.18, cy - r * 0.5 + i * r * 0.48, r * (0.95 - i * 0.22), r * 0.24, -0.35);
      break;
    case 'knot': // 매듭 — 밧줄 고리 둘과 늘어진 끝
      g.lineWidth = r * 0.3;
      g.beginPath(); g.arc(cx - r * 0.36, cy - r * 0.25, r * 0.4, 0, TAU); g.stroke();
      g.beginPath(); g.arc(cx + r * 0.36, cy - r * 0.25, r * 0.4, 0, TAU); g.stroke();
      line(g, cx, cy, cx - r * 0.25, cy + r); break;
    default: circ(g, cx, cy, r * 0.6);
  }
}

// ── 기사 ─────────────────────────────────────
const STEEL = '#C3C7CF', DARK = '#1E1C22', SHADE = 'rgba(0,0,0,.22)';
const METALS = new Set([T.or, T.argent]);
// 틴크처 규칙을 어기는 배색(금속 위 금속, 색 위 색)은 문장학의 해법대로 '테두리(fimbriation)'를 둘러 대비를 만든다
function chargeFimb(g, type, field, color, cx, cy, r) {
  const fm = METALS.has(field), cm = METALS.has(color);
  if (fm === cm) {
    const edge = fm ? T.sable : T.argent;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; drawCharge(g, type, edge, cx + Math.cos(a) * 1.6, cy + Math.sin(a) * 1.6, r); }
  }
  drawCharge(g, type, color, cx, cy, r);
}

export function paintKnight(g, d, pose, lv = 0) {
  const P = T[d.colors[0]], A = T[d.colors[1]];
  g.save();
  g.translate(48, 108);
  if (lv >= 10) { g.fillStyle = 'rgba(226,169,59,.28)'; ell(g, 0, -52, 40, 54); } // 캔버스(112) 안에 들어오게
  if (pose === 'slide') {
    g.fillStyle = P; tri(g, -40, -26, -6, -36, -6, -18);
    g.fillStyle = DARK; g.fillRect(-32, -12, 30, 10);
    g.fillStyle = STEEL; rr(g, -16, -40, 38, 8, 3);
    g.fillStyle = P; g.fillRect(-14, -34, 34, 24);
    g.fillStyle = SHADE; g.fillRect(-14, -34, 34, 6);
    chargeFimb(g, d.charge, P, A, 3, -22, 7);
    g.fillStyle = STEEL; rr(g, 18, -44, 24, 24, [10, 10, 3, 3]);
    g.fillStyle = DARK; g.fillRect(28, -36, 14, 4);
    g.fillStyle = A; g.beginPath(); g.moveTo(20, -42); g.quadraticCurveTo(4, -58, -4, -46); g.quadraticCurveTo(8, -50, 20, -38); g.fill();
    g.strokeStyle = STEEL; g.lineWidth = 4; line(g, 20, -16, 48, -16);
    g.restore();
    return;
  }
  const f = pose === 'jump' ? -1 : +pose.slice(1);
  const ph = (f / 4) * TAU, sw = f < 0 ? 0.4 : Math.sin(ph);
  g.translate(0, f < 0 ? 0 : -Math.abs(Math.cos(ph)) * 3);
  // 망토
  g.fillStyle = P;
  g.beginPath(); g.moveTo(-8, -68); g.lineTo(-32 - sw * 3, -24); g.lineTo(-20, -20); g.lineTo(-4, -40); g.closePath(); g.fill();
  g.fillStyle = SHADE; tri(g, -8, -68, -32 - sw * 3, -24, -20, -20);
  // 다리
  g.fillStyle = DARK;
  if (f < 0) { g.fillRect(-12, -30, 9, 20); g.fillRect(2, -30, 9, 15); }
  else {
    for (const s of [1, -1]) { g.save(); g.translate(s * 4, -30); g.rotate(sw * 0.7 * s); g.fillRect(-4, 0, 9, 30); g.restore(); }
  }
  // 몸통·문장 서코트
  g.fillStyle = STEEL; rr(g, -17, -68, 34, 10, 4);
  g.fillStyle = P; g.fillRect(-15, -62, 30, 34);
  g.fillStyle = SHADE; g.fillRect(-15, -62, 6, 34);
  chargeFimb(g, d.charge, P, A, 0, -46, 9);
  g.fillStyle = DARK; g.fillRect(-15, -31, 30, 4);
  // 투구
  g.fillStyle = STEEL; rr(g, -13, -94, 26, 28, [11, 11, 3, 3]);
  g.fillStyle = SHADE; g.fillRect(-13, -80, 6, 14);
  g.fillStyle = DARK; g.fillRect(-1, -84, 14, 4);
  // 깃털 장식
  g.fillStyle = A;
  g.beginPath(); g.moveTo(-4, -93); g.quadraticCurveTo(-26, -112, -30, -84); g.quadraticCurveTo(-16, -96, -4, -88); g.fill();
  // 팔 + 창
  g.strokeStyle = STEEL; g.lineWidth = 5; g.lineCap = 'round';
  line(g, 6, -54, 34, -62 + sw * 2);
  g.fillStyle = A; tri(g, 34, -68 + sw * 2, 48, -63 + sw * 2, 34, -57 + sw * 2);
  if (d.tier === 'S') { g.fillStyle = T.or; poly(g, [-1, 0, -1, -1, -0.5, -0.4, 0, -1.1, 0.5, -0.4, 1, -1, 1, 0], 0, -95, 9); }
  g.restore();
}

const KNIGHT_W = 96, KNIGHT_H = 112;
export function knightSprite(d, pose, lv) {
  return sprite(`k:${d.id}:${pose}:${lv >= 10 ? 1 : 0}`, KNIGHT_W, KNIGHT_H, (g) => paintKnight(g, d, pose, lv));
}

// ── 펫 ───────────────────────────────────────
export function paintPet(g, d, fr, lv = 0) {
  const P = T[d.colors[0]], A = T[d.colors[1]];
  const fl = Math.sin((fr / 4) * TAU);
  g.save();
  g.translate(32, 60);
  g.lineCap = 'round';
  if (lv >= 10) { g.fillStyle = 'rgba(226,169,59,.3)'; ell(g, 0, -26, 30, 26); } // 각성 II 금빛 오라
  switch (d.shape) {
    case 'bird':
      g.fillStyle = P; tri(g, -14, -24, -30, -16, -14, -16); ell(g, 0, -24, 16, 11); circ(g, 14, -32, 8);
      g.fillStyle = A; tri(g, 20, -35, 30, -31, 20, -28);
      g.fillStyle = DARK; circ(g, 16, -34, 1.8);
      g.fillStyle = A; tri(g, -6, -28, -20, -30 - 20 * fl, 10, -26);
      break;
    case 'dragon':
      g.fillStyle = P; tri(g, -12, -22, -30, -14, -12, -16); ell(g, 0, -24, 15, 10); ell(g, 15, -32, 9, 7);
      g.fillStyle = A; tri(g, 12, -38, 10, -48, 17, -39); tri(g, 18, -38, 20, -48, 22, -37);
      tri(g, -6, -28, -24, -34 - 22 * fl, 8, -28); tri(g, -24, -34 - 22 * fl, -2, -34 - 14 * fl, 8, -28);
      g.fillStyle = DARK; circ(g, 18, -33, 1.8);
      break;
    case 'helm':
      g.fillStyle = A; g.globalAlpha = 0.25; circ(g, 0, -28 + fl * 2, 20); g.globalAlpha = 1;
      g.fillStyle = P; rr(g, -12, -44 + fl * 2, 24, 28, [11, 11, 3, 3]);
      g.fillStyle = DARK; g.fillRect(-2, -34 + fl * 2, 13, 4);
      g.fillStyle = A; tri(g, -4, -44 + fl * 2, -18, -52 + fl * 2, -6, -38 + fl * 2);
      break;
    case 'stag':
      g.fillStyle = P;
      for (const [x, s] of [[-10, 1], [-4, -1], [6, 1], [11, -1]]) { g.save(); g.translate(x, -18); g.rotate(fl * 0.5 * s); g.fillRect(-1.5, 0, 3, 18); g.restore(); }
      ell(g, 0, -24, 16, 9); g.fillRect(10, -38, 6, 14); ell(g, 17, -38, 7, 5);
      g.strokeStyle = A; g.lineWidth = 2;
      line(g, 14, -42, 10, -56); line(g, 12, -50, 6, -54); line(g, 18, -42, 22, -56); line(g, 21, -50, 27, -53);
      g.fillStyle = DARK; circ(g, 19, -39, 1.5);
      break;
    case 'hound':
      g.fillStyle = P;
      for (const [x, s] of [[-10, 1], [-5, -1], [6, 1], [10, -1]]) { g.save(); g.translate(x, -16); g.rotate(fl * 0.6 * s); g.fillRect(-2, 0, 4, 16); g.restore(); }
      ell(g, 0, -22, 15, 8); ell(g, 15, -28, 8, 6); g.fillRect(18, -28, 8, 5);
      g.fillStyle = A; ell(g, 11, -30, 3, 7, 0.4); g.fillRect(-4, -30, 10, 4);
      g.strokeStyle = P; g.lineWidth = 3; line(g, -14, -24, -22, -32 - fl * 3);
      g.fillStyle = DARK; circ(g, 17, -30, 1.5);
      break;
    case 'mouse':
      g.fillStyle = P; ell(g, 0, -12, 11, 8); circ(g, 9, -18, 6); circ(g, 6, -25, 4);
      g.fillStyle = A; rr(g, 4, -27, 11, 7, [5, 5, 1, 1]);
      g.strokeStyle = STEEL; g.lineWidth = 2; line(g, 10, -10, 24, -18 + fl * 2);
      g.strokeStyle = P; g.lineWidth = 1.5; line(g, -11, -10, -22, -14 - fl * 3);
      g.fillStyle = DARK; circ(g, 12, -19, 1.2);
      break;
    case 'donkey':
      g.fillStyle = P;
      for (const [x, s] of [[-10, 1], [-5, -1], [6, 1], [10, -1]]) { g.save(); g.translate(x, -16); g.rotate(fl * 0.5 * s); g.fillRect(-2, 0, 4, 16); g.restore(); }
      ell(g, 0, -22, 15, 9); g.fillRect(10, -34, 7, 14); ell(g, 19, -32, 8, 5);
      ell(g, 11, -42, 2.5, 8, -0.2); ell(g, 15, -42, 2.5, 8, 0.2);
      g.fillStyle = A; rr(g, -10, -36, 16, 10, 3);
      g.fillStyle = DARK; circ(g, 19, -34, 1.4);
      break;
  }
  g.restore();
}
export function petSprite(d, fr, lv = 0) {
  const aw = lv >= 10 ? 1 : 0;
  return sprite(`p:${d.id}:${fr}:${aw}`, 64, 64, (g) => paintPet(g, d, fr, lv));
}

// ── 장애물 · 픽업 ─────────────────────────────
export const OB_SIZE = { stake: [34, 46], fence: [40, 104] }; // fence 는 1단 점프(최고 160px)로 넘는 높이

export function obstacleSprite(kind, biomeId) {
  const b = BIOMES[biomeId];
  const [w, h] = OB_SIZE[kind];
  return sprite(`o:${kind}:${biomeId}`, w, h, (g) => {
    if (kind === 'stake') {
      for (let i = 0; i < 3; i++) {
        const x = 2 + i * 10;
        g.fillStyle = b.wood; tri(g, x, h, x + 5, 4 + (i % 2) * 8, x + 10, h);
        g.fillStyle = T.argent; tri(g, x + 3, 12 + (i % 2) * 8, x + 5, 4 + (i % 2) * 8, x + 7, 12 + (i % 2) * 8);
      }
      g.fillStyle = DARK; g.fillRect(0, h - 14, w, 4);
    } else {
      for (let i = 0; i < 3; i++) {
        const x = 1 + i * 13;
        g.fillStyle = b.wood; g.fillRect(x, 14, 12, h - 14); tri(g, x, 14, x + 6, 0, x + 12, 14);
        g.fillStyle = SHADE; g.fillRect(x, 14, 3, h - 14);
      }
      g.fillStyle = DARK; g.fillRect(0, 34, w, 6); g.fillRect(0, h - 30, w, 6);
      g.fillStyle = T.gules; g.fillRect(0, 22, w, 3);
    }
  });
}

export function drawGate(g, x, y0, w, y1, b) {
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y0, w, y1 - y0);
  g.fillStyle = b.wood;
  for (let bx = x + 4; bx < x + w - 4; bx += 18) g.fillRect(bx, y0, 6, y1 - y0);
  for (let by = y1 - 24; by > y0; by -= 40) g.fillRect(x, by, w, 6);
  g.fillStyle = STEEL;
  for (let bx = x + 4; bx < x + w - 4; bx += 18) tri(g, bx - 2, y1, bx + 3, y1 + 12, bx + 8, y1);
  g.fillStyle = T.gules; g.fillRect(x, y1 - 30, w, 4);
}

// 성문·결승 깃발은 정적이므로 스프라이트로 캐시 (매 프레임 수십 번의 fillRect 대신 drawImage 1번)
export function gateSprite(w, h, biomeId) {
  return sprite(`gate:${w}:${h}:${biomeId}`, w, h + 12, (g) => drawGate(g, 0, 0, w, h, BIOMES[biomeId]));
}
export function finishSprite() {
  return sprite('finish', 172, 230, (g) => { g.translate(0, -(GY - 230)); drawFinish(g, 6); });
}
// 보스 기믹: 잿빛 왕의 창(왼쪽을 향해 날아옴)
export function boltSprite() {
  return sprite('bolt', 70, 22, (g) => {
    g.fillStyle = 'rgba(40,24,60,.55)'; tri(g, 40, 3, 70, 11, 40, 19);
    g.fillStyle = DARK; g.fillRect(14, 8, 46, 6);
    g.fillStyle = T.gules; tri(g, 0, 11, 18, 2, 18, 20);
    g.fillStyle = STEEL; tri(g, 3, 11, 15, 6, 15, 16);
  });
}
export function warnSprite() {
  return sprite('warn', 44, 44, (g) => {
    g.fillStyle = T.gules; shieldPath(g, 2, 2, 40, 40); g.fill();
    g.fillStyle = T.argent; g.fillRect(19, 9, 6, 17); g.fillRect(19, 29, 6, 6);
  });
}
export function vignetteSprite() {
  return sprite('vig', 320, 180, (g) => {
    const gr = g.createRadialGradient(160, 90, 40, 160, 90, 190);
    gr.addColorStop(0, 'rgba(194,53,43,0)'); gr.addColorStop(0.6, 'rgba(194,53,43,.15)'); gr.addColorStop(1, 'rgba(120,20,20,.85)');
    g.fillStyle = gr; g.fillRect(0, 0, 320, 180);
  });
}

export function drawFinish(g, x) {
  g.fillStyle = DARK; g.fillRect(x - 6, GY - 230, 12, 230); g.fillRect(x + 154, GY - 230, 12, 230);
  g.fillStyle = T.or; g.fillRect(x, GY - 222, 160, 70);
  tri(g, x, GY - 152, x + 80, GY - 128, x + 160, GY - 152);
  drawCharge(g, 'sun', T.sable, x + 80, GY - 182, 22);
}

const PICK_SIZE = { rune: 20, coin: 22, bigcoin: 34, potion: 28, item: 40, mat: 28 };
export const pickSize = (k) => PICK_SIZE[k];

export function pickupSprite(k, sub) {
  const s = PICK_SIZE[k];
  return sprite(`u:${k}:${sub || ''}`, s, s, (g) => {
    const c = s / 2;
    switch (k) {
      case 'rune':
        g.fillStyle = T.argent; poly(g, [0, -1, 0.75, 0, 0, 1, -0.75, 0], c, c, c);
        g.fillStyle = T.azure; poly(g, [0, -1, 0.75, 0, 0, 1, -0.75, 0], c, c, c * 0.45);
        break;
      case 'coin': case 'bigcoin':
        g.fillStyle = '#9C6F1E'; circ(g, c, c, c);
        g.fillStyle = T.or; circ(g, c, c, c * 0.84);
        g.fillStyle = '#F6D27C'; g.fillRect(c - c * 0.14, c - c * 0.5, c * 0.28, c);
        if (k === 'bigcoin') drawCharge(g, 'crown', '#9C6F1E', c, c, c * 0.45);
        break;
      case 'potion':
        g.fillStyle = T.argent; g.fillRect(c - 4, 1, 8, 8);
        g.fillStyle = T.gules; circ(g, c, c + 4, c * 0.72);
        g.fillStyle = 'rgba(255,255,255,.5)'; circ(g, c - 4, c + 1, 3);
        break;
      case 'item':
        g.fillStyle = T.or; shieldPath(g, 0, 0, s, s); g.fill();
        g.fillStyle = T.sable; shieldPath(g, 4, 4, s - 8, s - 8); g.fill();
        itemIcon(g, sub, c, c - 2);
        break;
      case 'mat':
        if (sub === 'iron') { g.fillStyle = '#6F7480'; poly(g, [-0.9, 0.5, -0.55, -0.35, 0.55, -0.35, 0.9, 0.5], c, c, c); g.fillStyle = '#A9AEB8'; g.fillRect(c - 8, c - 7, 16, 3); }
        else if (sub === 'crest') { g.fillStyle = T.argent; shieldPath(g, 3, 2, s - 6, s - 4); g.fill(); drawCharge(g, 'cross', T.azure, c, c - 2, 6); }
        else { g.fillStyle = T.or; poly(g, [0, -1, 0.45, 0, 0, 1, -0.45, 0], c, c, c); g.fillStyle = '#FFF3C4'; poly(g, [0, -0.6, 0.2, 0, 0, 0.6, -0.2, 0], c, c, c); }
        break;
    }
  });
}

export function shieldPath(g, x, y, w, h) {
  g.beginPath();
  g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * 0.5);
  g.quadraticCurveTo(x + w, y + h * 0.85, x + w / 2, y + h);
  g.quadraticCurveTo(x, y + h * 0.85, x, y + h * 0.5);
  g.closePath();
}

function itemIcon(g, sub, cx, cy) {
  g.fillStyle = T.argent; g.strokeStyle = T.argent;
  if (sub === 'magnet') { g.lineWidth = 5; g.beginPath(); g.arc(cx, cy - 2, 8, 0, Math.PI); g.stroke(); g.fillStyle = T.gules; g.fillRect(cx - 10.5, cy - 8, 5, 6); g.fillRect(cx + 5.5, cy - 8, 5, 6); }
  else if (sub === 'giant') { tri(g, cx - 10, cy + 2, cx, cy - 11, cx + 10, cy + 2); g.fillRect(cx - 4, cy + 1, 8, 9); }
  else if (sub === 'charge') { g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 9, cy - 9); g.lineTo(cx - 1, cy); g.lineTo(cx - 9, cy + 9); g.moveTo(cx + 1, cy - 9); g.lineTo(cx + 9, cy); g.lineTo(cx + 1, cy + 9); g.stroke(); }
  else { g.fillRect(cx - 3, cy - 10, 6, 20); g.fillRect(cx - 9, cy - 4, 18, 6); }
}

// ── 배경 ─────────────────────────────────────
const LAYERS = [
  { key: 'far', f: 0.12, y0: 170, h: 280 },
  { key: 'mid', f: 0.32, y0: 90, h: 360 },
  { key: 'near', f: 0.62, y0: 380, h: 70 },
];
const skyGrad = new Map();

export function drawSky(g, id, W) {
  const b = BIOMES[id];
  let gr = skyGrad.get(id);
  if (!gr) { gr = g.createLinearGradient(0, 0, 0, GY); gr.addColorStop(0, b.sky[0]); gr.addColorStop(1, b.sky[1]); skyGrad.set(id, gr); }
  g.fillStyle = gr; g.fillRect(-20, -20, W + 40, GY + 22); // 흔들림 여유
  if (b.stars) { const st = starSprite(); for (let x = 0; x < W; x += 1024) g.drawImage(st, x, 0, 1024, 260); } // 와이드 화면 타일링
  g.fillStyle = b.sun; g.globalAlpha = 0.9; circ(g, W * 0.72, 150, 46); g.globalAlpha = 1;
}

function starSprite() {
  return sprite('stars', 1024, 260, (g) => {
    const r = createRng(7);
    g.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.fillRect(r() * 1024, r() * 260, 2, 2); }
  });
}

export function drawLayers(g, id, W, dist) {
  for (let i = 0; i < LAYERS.length; i++) {
    const L = LAYERS[i];
    const img = layerSprite(id, L);
    let x = -((dist * L.f) % TILE);
    for (; x < W; x += TILE) g.drawImage(img, x, L.y0, TILE, L.h);
  }
}

function layerSprite(id, L) {
  return sprite(`bg:${id}:${L.key}`, TILE, L.h, (g) => {
    const b = BIOMES[id];
    const r = createRng(hashStr(id + L.key));
    g.translate(0, -L.y0); // 가상 좌표 그대로 그리기
    if (L.key === 'far') hills(g, r, b.far, 330, 110, 2, 3);
    else if (L.key === 'mid') { hills(g, r, b.mid, 410, 50, 3, 5); deco(g, r, b); }
    else { g.fillStyle = b.near; g.fillRect(0, GY - 14, TILE, 14); for (let x = 20; x < TILE; x += 40 + r() * 80) { const h = 10 + r() * 30; ell(g, x, GY - 12, 18 + r() * 20, h); } }
  });
}

function hills(g, r, color, base, amp, k1, k2) {
  const p1 = r() * TAU, p2 = r() * TAU;
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, GY);
  for (let x = 0; x <= TILE; x += 16) {
    const y = base - amp * (0.55 + 0.3 * Math.sin((x / TILE) * TAU * k1 + p1) + 0.15 * Math.sin((x / TILE) * TAU * k2 + p2));
    g.lineTo(x, y);
  }
  g.lineTo(TILE, GY); g.closePath(); g.fill();
}

function deco(g, r, b) {
  g.fillStyle = b.mid;
  const base = 420;
  const place = (fn, n) => { for (let i = 0; i < n; i++) fn(60 + ((TILE - 160) * (i + r() * 0.6)) / n); };
  switch (b.deco) {
    case 'castle':
      place((x) => {
        const w = 70 + r() * 70, h = 70 + r() * 60;
        g.fillRect(x, base - h, w, h);
        for (let cx = x; cx < x + w - 8; cx += 16) g.fillRect(cx, base - h - 10, 9, 10);
        const tw = 26, th = h + 50 + r() * 40;
        g.fillRect(x - 10, base - th, tw, th); tri(g, x - 14, base - th, x + 3, base - th - 36, x + 20, base - th);
        g.fillStyle = 'rgba(255,200,120,.25)'; g.fillRect(x + w / 2, base - h + 20, 6, 10); g.fillStyle = b.mid;
      }, 3);
      break;
    case 'trees':
      place((x) => {
        for (let j = 0; j < 3; j++) {
          const tx = x + j * 34, h = 110 + r() * 120;
          g.fillRect(tx - 3, base - 20, 6, 20);
          tri(g, tx - 26, base - 18, tx, base - h, tx + 26, base - 18);
          tri(g, tx - 20, base - h * 0.55, tx, base - h * 1.1, tx + 20, base - h * 0.55);
        }
      }, 6);
      break;
    case 'spires':
      place((x) => {
        const h = 160 + r() * 100;
        g.fillRect(x, base - h * 0.5, 90, h * 0.5);
        g.fillRect(x + 30, base - h, 30, h); tri(g, x + 26, base - h, x + 45, base - h - 70, x + 64, base - h);
        g.fillRect(x - 6, base - h * 0.7, 18, h * 0.7); tri(g, x - 8, base - h * 0.7, x + 3, base - h * 0.7 - 34, x + 14, base - h * 0.7);
        g.fillStyle = 'rgba(200,200,255,.25)'; circ(g, x + 45, base - h * 0.75, 9); g.fillStyle = b.mid;
      }, 3);
      break;
    case 'fortress':
      g.fillRect(0, base - 90, TILE, 90);
      for (let cx = 0; cx < TILE; cx += 22) g.fillRect(cx, base - 104, 12, 14);
      place((x) => {
        const h = 200 + r() * 90;
        g.fillRect(x, base - h, 54, h);
        for (let cx = x - 4; cx < x + 56; cx += 15) g.fillRect(cx, base - h - 12, 9, 12);
        g.fillStyle = 'rgba(240,120,60,.35)'; g.fillRect(x + 22, base - h + 40, 10, 16); g.fillStyle = b.mid;
      }, 4);
      break;
    case 'peaks':
      place((x) => {
        const h = 200 + r() * 110, w = 150 + r() * 90;
        tri(g, x - w / 2, base, x, base - h, x + w / 2, base);
        g.fillStyle = '#FFF8EA'; tri(g, x - w * 0.12, base - h * 0.76, x, base - h, x + w * 0.12, base - h * 0.76); g.fillStyle = b.mid;
      }, 4);
      break;
  }
}

// 왼쪽 가장자리를 좇아오는 흑안개
export function fogSprite() {
  return sprite('fog', 260, H, (g) => {
    const gr = g.createLinearGradient(0, 0, 260, 0);
    gr.addColorStop(0, 'rgba(20,12,30,1)'); gr.addColorStop(0.45, 'rgba(40,24,60,.55)'); gr.addColorStop(1, 'rgba(40,24,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 260, H);
  });
}

// DOM 용 도트 초상화는 pixel.js › portrait()
