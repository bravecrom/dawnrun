// 확률 연출 — 소환 결과 공개와 강화(망치질). 결과는 이미 저장된 뒤에 보여 주므로 언제 닫아도 손해가 없다.
// 참고한 장르 문법: 빛의 색이 등급을 예고(은→보라→금), 가끔의 '승급' 페이크(짧게, 드물게),
// 높은 등급만 직접 눌러서 뒤집기, 강화는 세 번의 타격과 마지막 불꽃 색으로 결과 예고.
// prefers-reduced-motion 이면 의식·흔들림 없이 바로 결과.
import { GACHA } from '../data/balance.js';
import { TIER_COLOR } from '../data/palette.js';
import { MATERIALS } from '../data/items.js';
import { modal, card, esc, tierBadge } from './dom.js';
import { portrait } from '../game/pixel.js';
import { sfx } from '../core/audio.js';

const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const HIGH = { S: 1, A: 1 };
const T_ARGENT = '#EEE9DE'; // 의식 시작 빛(은)
const matText = (m) => Object.entries(m).map(([k, v]) => `${MATERIALS[k].short} ${v}`).join(' · ');

// ── 소환 ──────────────────────────────────────
export function summonReveal(res, kind) {
  const best = res.some((r) => r.tier === 'S') ? 'S' : res.some((r) => r.tier === 'A') ? 'A' : 'B';
  const tease = best === 'S' && Math.random() < GACHA.tease;
  const timers = [];
  const later = (ms, f) => timers.push(setTimeout(() => { if (m.el.isConnected) f(); }, ms));
  const cards = res.map((r, i) => `<div class="rv tier-${r.tier} ${HIGH[r.tier] ? 'sealed' : ''}" style="--i:${i};--tc:${TIER_COLOR[r.tier]}" ${HIGH[r.tier] ? `data-act="open" data-i="${i}" role="button" tabindex="0" aria-label="${r.tier} 등급 카드 공개"` : ''}>
      <div class="rv-in">
        <div class="rv-back"><span class="rv-mark">${HIGH[r.tier] ? r.tier : ''}</span></div>
        <div class="rv-front">${card(r.def, kind, { owned: true, sub: r.isNew ? 'NEW' : '중복 → ' + matText(r.dup) })}</div>
      </div></div>`).join('');
  const m = modal(`<div class="summon" style="--rc:${T_ARGENT}">
      <div class="ritual" aria-hidden="true"><div class="seal"></div><div class="pillar"></div><div class="flash"></div></div>
      <p class="ritual-t" role="status">새벽의 문이 열린다…</p>
      <div class="reveal">${cards}</div>
      <div class="splash" hidden></div>
      <div class="m-foot"><button class="btn btn-ghost" data-act="skip">건너뛰기</button><button class="btn btn-or" data-act="close">확인</button></div>
    </div>`, {
    skip: () => finishRitual(true),
    open: (d) => openCard(+d.i),
    all: () => res.forEach((r, i) => HIGH[r.tier] && openCard(i, true)),
    splash: () => closeSplash(),
  }, 'modal-wide modal-summon');
  const root = m.el.querySelector('.summon');
  const setColor = (t) => root.style.setProperty('--rc', TIER_COLOR[t] || T_ARGENT);

  let ritualDone = false;
  function finishRitual(skipped) {
    if (ritualDone) return;
    ritualDone = true;
    timers.forEach(clearTimeout);
    root.classList.add('done');
    root.querySelector('.ritual-t').textContent = res.some((r) => HIGH[r.tier]) ? '빛나는 카드를 눌러 공개하세요' : '소환 결과';
    const skip = root.querySelector('[data-act="skip"]');
    if (res.some((r) => HIGH[r.tier])) { skip.textContent = '모두 공개'; skip.dataset.act = 'all'; } else skip.remove();
    // 낮은 등급은 순서대로 자동으로 뒤집힌다
    root.querySelectorAll('.rv:not(.sealed)').forEach((el) => el.classList.add('open'));
    if (!skipped) sfx.ui();
  }

  function openCard(i, quiet = false) {
    const el = root.querySelector(`.rv[data-i="${i}"]`);
    if (!el || el.classList.contains('open')) return;
    el.classList.add('open', 'burst');
    el.removeAttribute('role'); el.removeAttribute('tabindex');
    const r = res[i];
    sfx.chime(r.tier === 'S' ? 1320 : 990);
    if (r.tier === 'S' && !quiet && !calm()) showSplash(r);
  }

  // S 등급: 화면 가득 초상화 + 회전하는 빛살 + 이름
  function showSplash(r) {
    const sp = root.querySelector('.splash');
    sp.hidden = false;
    sp.dataset.act = 'splash';
    sp.innerHTML = `<div class="sp-rays"></div>
      <img class="sp-art" src="${portrait(r.def, kind)}" alt="">
      <div class="sp-txt"><p class="m-k">${r.isNew ? 'NEW ' : ''}${kind === 'pet' ? 'PET' : 'KNIGHT'} ${tierBadge('S')}</p>
      <h2>${esc(r.def.name)}</h2><p>${esc(r.def.title)}</p><small>눌러서 계속</small></div>`;
    [0, 120, 240].forEach((ms, k) => setTimeout(() => sfx.chime([1046, 1318, 1568][k]), ms));
    later(2600, closeSplash);
  }
  function closeSplash() { const sp = root.querySelector('.splash'); sp.hidden = true; sp.innerHTML = ''; }

  // 키보드: 봉인 카드에 포커스 후 Enter/Space
  root.addEventListener('keydown', (e) => {
    const el = e.target.closest('.rv.sealed');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCard(+el.dataset.i); }
  });

  if (calm()) { finishRitual(true); return; }
  // 의식: 은빛 충전 → 등급 색(가끔 보라에서 금으로 승급) → 섬광 → 카드
  root.classList.add('charge');
  sfx.riser();
  later(900, () => { setColor(tease ? 'A' : best === 'B' ? null : best); root.classList.add('lit'); sfx.chime(best === 'B' ? 660 : 880); });
  if (tease) later(1500, () => { setColor('S'); root.classList.add('upgrade'); sfx.chime(1320); });
  later(tease ? 2100 : 1600, () => { root.classList.add('flashing'); });
  later(tease ? 2350 : 1850, () => finishRitual(false));
}
// ── 강화 ──────────────────────────────────────
// r = enhance() 결과 { lv, great, refund }. 닫히면 onDone().
export function forgeReveal(def, kind, r, onDone) {
  const timers = [];
  const later = (ms, f) => timers.push(setTimeout(() => { if (m.el.isConnected) f(); }, ms));
  const aw = r.lv === 5 ? '각성 I' : r.lv === 10 ? '각성 II' : '';
  const m = modal(`<div class="forge" style="--tc:${TIER_COLOR[def.tier]}">
      <div class="forge-art"><img src="${portrait(def, kind, r.lv - 1)}" alt=""></div>
      <div class="anvil" aria-hidden="true"><div class="sparks"></div></div>
      <div class="gauge" aria-hidden="true"><i></i></div>
      <p class="forge-t" role="status">${esc(def.name)} +${r.lv - 1} → +${r.lv}</p>
      <div class="forge-res" hidden></div>
      <div class="m-foot"><button class="btn btn-ghost" data-act="skip">건너뛰기</button></div>
    </div>`, { skip: () => result() }, 'modal-forge');
  const root = m.el.querySelector('.forge');
  const obs = new MutationObserver(() => { if (!m.el.isConnected) { obs.disconnect(); timers.forEach(clearTimeout); onDone(); } });
  obs.observe(document.body, { childList: true });

  let shown = false;
  function strike(k) {
    root.classList.remove('strike'); void root.offsetWidth; root.classList.add('strike');
    root.style.setProperty('--g', `${(k + 1) * 33.4}%`);
    // 마지막 타격의 불꽃 색이 결과를 예고한다: 은빛 = 성공, 금빛 = 대성공
    root.dataset.spark = k === 2 && r.great ? 'gold' : 'argent';
    sfx.anvil(900 + k * 220);
  }
  function result() {
    if (shown) return;
    shown = true;
    timers.forEach(clearTimeout);
    root.classList.add('done', r.great ? 'great' : 'ok');
    root.querySelector('.forge-art img').src = portrait(def, kind, r.lv);
    const res = root.querySelector('.forge-res');
    res.hidden = false;
    res.innerHTML = `<h2>${r.great ? '대성공!' : '강화 성공'} <span class="lv">+${r.lv}</span></h2>
      ${aw ? `<p class="aw">${aw} — ${r.lv === 10 ? '체력·위력 +10%, 금빛 오라' : '위력 +10%'}</p>` : ''}
      ${r.great ? `<p class="refund">재료 환급 · ${matText(r.refund)}</p>` : ''}`;
    const foot = root.querySelector('.m-foot');
    foot.innerHTML = '<button class="btn btn-or" data-act="close">확인</button>';
    foot.querySelector('button').focus();
    if (r.great || aw) [0, 110, 220].forEach((ms, k) => setTimeout(() => sfx.chime([988, 1245, 1480][k]), ms));
    else sfx.chime(988);
  }

  if (calm()) { result(); return; }
  later(250, () => strike(0));
  later(800, () => strike(1));
  later(1250, () => root.classList.add('windup')); // 마지막 일격 전 숨 고르기
  later(1650, () => { root.classList.remove('windup'); strike(2); });
  later(2050, result);
}
