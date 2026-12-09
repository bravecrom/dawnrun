import { S, commit } from '../../state.js';
import { KNIGHTS } from '../../data/knights.js';
import { PETS } from '../../data/pets.js';
import { TIER_ORDER, TIER_COLOR } from '../../data/palette.js';
import { ENH_MAX } from '../../data/balance.js';
import { unlockChapterOf } from '../../data/stages.js';
import { card, esc, modal, tierBadge, lvPips, costLine, toast } from '../dom.js';
import { describe } from '../../game/skills.js';
import { portrait } from '../../game/art.js';
import { defOf, ownedOf, enhanceCost, canAfford, enhance, knightHp, power, cdMul } from '../../systems/progression.js';
import { go, refresh } from '../router.js';
import { sfx } from '../../core/audio.js';

// 획득 경로 — 실제 소환 풀(gacha.js: 모든 등급)·시장(MARKET_PRICE: B·C)과 일치
function sourceText(def) {
  if (def.tier === 'S' || def.tier === 'A') return '소환 전용';
  if (def.source === 'starter') return '기본 지급';
  const ch = def.source === 'story' ? unlockChapterOf(def.id) : null;
  return `${ch ? `${ch.id}-4 「${ch.stages[3]}」 첫 정복 시 무료 합류 · ` : ''}시장 구매 · 소환`;
}
const sortDefs = (list, own) => list.slice().sort((a, b) => (own[b.id] ? 1 : 0) - (own[a.id] ? 1 : 0) || TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier));

// 현재 수치, 강화 가능하면 다음 단계 미리보기(→)
function statLine(kind, def, lv, next) {
  const arrow = (a, b) => (next && a !== b ? `${a} <span class="up">→ ${b}</span>` : `${a}`);
  const hp = kind === 'knight' ? `<b>체력</b> ${arrow(knightHp(def, lv), knightHp(def, lv + 1))} ` : '';
  const cd = `<b>쿨타임</b> ${arrow(`×${cdMul(lv).toFixed(2)}`, `×${cdMul(lv + 1).toFixed(2)}`)}`;
  return `<p class="stat">${hp}<b>위력</b> ${arrow(`×${power(lv).toFixed(2)}`, `×${power(lv + 1).toFixed(2)}`)} ${cd}</p>`;
}

function detailHtml(kind, id) {
  const def = defOf(kind, id), own = ownedOf(S, kind)[id], lv = own?.lv || 0;
  const cost = own ? enhanceCost(def.tier, lv) : null;
  const fx = kind === 'pet'
    ? `<dl class="fx"><dt>능력</dt><dd>${esc(describe(def.ability))}</dd></dl>`
    : `<dl class="fx"><dt>주행 특성 <small>선봉·교대</small></dt><dd>${esc(describe(def.main))}</dd>
       <dt>후원 특성 <small>후원 슬롯</small></dt><dd>${esc(describe(def.support))}</dd></dl>`;
  return `<div class="detail" style="--tc:${TIER_COLOR[def.tier]}">
    <div class="detail-art"><img src="${portrait(def, kind, lv)}" alt=""></div>
    <div class="detail-body">
      <p class="m-k">${kind === 'pet' ? 'PET' : 'KNIGHT'} ${tierBadge(def.tier)}</p>
      <h2>${esc(def.name)} <small>${esc(def.title)}</small></h2>
      <p class="lore">${esc(def.lore)}</p>
      ${statLine(kind, def, lv, !!(own && cost))}
      ${fx}
      ${own ? `<div class="enh">
          <div class="enh-h"><b>강화 +${lv}</b>${lvPips(lv)}</div>
          <p class="hint">+5 각성 I(위력 +10%) · +10 각성 II(체력·위력 +10%, 금빛 오라)</p>
          ${cost ? `<button class="btn ${canAfford(S, cost) ? 'btn-or' : 'btn-ghost'} wide" data-act="enhance">강화 ${costLine(cost)}</button>` : '<p class="maxed">최대 강화 달성</p>'}
        </div>` : `<p class="how">${esc(sourceText(def))}</p>`}
    </div>
    <button class="m-x" data-act="close" aria-label="닫기">×</button>
  </div>`;
}

export function openDetail(kind, id) {
  const m = modal(detailHtml(kind, id), {
    enhance() {
      const r = enhance(S, kind, id);
      if (!r.ok) return toast(r.why);
      commit(); sfx.item();
      toast(r.lv === ENH_MAX ? '각성 II! 최대 강화 달성' : r.lv === 5 ? '각성 I!' : `+${r.lv} 강화 성공`);
      m.el.querySelector('.modal-card').innerHTML = detailHtml(kind, id);
      refresh();
    },
  }, 'modal-detail');
}

export default {
  title: '기사단', en: 'KNIGHTS',
  render(p) {
    const tab = p.tab || 'knight';
    const own = ownedOf(S, tab);
    const list = sortDefs(tab === 'pet' ? PETS : KNIGHTS, own);
    const n = list.filter((d) => own[d.id]).length;
    return `<div class="tabs">
        <button class="tab ${tab === 'knight' ? 'on' : ''}" data-act="tab" data-tab="knight">기사</button>
        <button class="tab ${tab === 'pet' ? 'on' : ''}" data-act="tab" data-tab="pet">펫</button>
        <span class="tabs-n">${n} / ${list.length}</span>
      </div>
      <div class="grid">${list.map((d) => card(d, tab, { lv: own[d.id]?.lv || 0, owned: !!own[d.id], act: 'detail', data: `data-id="${d.id}"` })).join('')}</div>`;
  },
  actions: {
    tab(d) { go('roster', { tab: d.tab }); },
    detail(d, p) { openDetail(p.tab || 'knight', d.id); },
  },
};
