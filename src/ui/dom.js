// 작은 DOM 유틸: 문자열 템플릿 + 이벤트 위임. 프레임워크 없이 화면 = 함수.
import { S } from '../state.js';
import { MATERIALS } from '../data/items.js';
import { TIER_COLOR } from '../data/palette.js';
import { portrait } from '../game/pixel.js';

export const $ = (s, r = document) => r.querySelector(s);
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
export const fmt = (n) => Math.floor(n).toLocaleString('ko-KR');
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// 토스트는 한 번에 하나 — 새 메시지가 이전 것을 대체한다(겹침 방지)
export function toast(msg) {
  document.querySelectorAll('.toast').forEach((o) => o.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 1800);
  setTimeout(() => t.remove(), 2300);
}

// 모달: html 을 띄우고 data-act 클릭을 actions 로 위임. 닫기 함수 반환.
// 접근성: aria-modal · Esc 로 닫기 · 뒤 화면 inert · 닫으면 원래 포커스로 복귀
let openModals = 0;
export function modal(html, actions = {}, cls = '') {
  const m = document.createElement('div');
  m.className = `modal ${cls}`;
  m.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  const prevFocus = document.activeElement, app = document.getElementById('app');
  let closed = false;
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    if (--openModals === 0) app.inert = false;
    m.classList.add('out');
    setTimeout(() => m.remove(), 160);
    if (prevFocus && prevFocus.isConnected) prevFocus.focus();
  };
  m.addEventListener('click', (e) => {
    if (e.target === m) return close();
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = actions[el.dataset.act];
    if (el.dataset.act === 'close') close();
    else if (fn) fn(el.dataset, close, m);
  });
  document.body.appendChild(m);
  openModals++; app.inert = true;
  document.addEventListener('keydown', onKey);
  (m.querySelector('.modal-card [data-act]:not(.m-x)') || m.querySelector('.modal-card')).focus();
  return { close, el: m };
}

export const tierBadge = (t) => `<span class="tier tier-${t}" style="--tc:${TIER_COLOR[t]}">${t}</span>`;

export function lvPips(lv) {
  let s = '';
  for (let i = 1; i <= 10; i++) s += `<i class="${i <= lv ? 'on' : ''}${i === 5 || i === 10 ? ' aw' : ''}"></i>`;
  return `<span class="pips" aria-label="강화 +${lv}">${s}</span>`;
}

// 카드 = 문장 방패 안의 초상
export function card(def, kind, { lv = 0, owned = true, sel = false, act = '', data = '', sub = '' } = {}) {
  return `<button class="card ${owned ? '' : 'locked'} ${sel ? 'sel' : ''}" style="--tc:${TIER_COLOR[def.tier]}" ${act ? `data-act="${act}"` : ''} ${data}>
    <span class="card-shield"><img src="${portrait(def, kind, lv)}" alt="" loading="lazy" decoding="async"></span>
    ${tierBadge(def.tier)}
    ${owned && lv ? `<span class="card-lv">+${lv}</span>` : ''}
    <span class="card-name">${esc(def.name)}</span>
    <span class="card-sub">${esc(sub || def.title)}</span>
  </button>`;
}

export function currencyBar() {
  const m = S.mats;
  return `<div class="cur">
    <span class="cur-i cur-coin" title="금화"><i></i>${fmt(S.coins)}</span>
    <span class="cur-i cur-mat" title="${MATERIALS.iron.name}"><i class="m-iron"></i>${m.iron}</span>
    <span class="cur-i cur-mat" title="${MATERIALS.crest.name}"><i class="m-crest"></i>${m.crest}</span>
    <span class="cur-i cur-mat" title="${MATERIALS.sun.name}"><i class="m-sun"></i>${m.sun}</span>
  </div>`;
}

export function costLine(c) {
  const parts = [];
  if (c.coins) parts.push(`<span class="c-coin">${fmt(c.coins)}</span>`);
  if (c.iron) parts.push(`<span class="c-iron">${MATERIALS.iron.short} ${c.iron}</span>`);
  if (c.crest) parts.push(`<span class="c-crest">${MATERIALS.crest.short} ${c.crest}</span>`);
  if (c.sun) parts.push(`<span class="c-sun">${MATERIALS.sun.short} ${c.sun}</span>`);
  return parts.join('');
}
