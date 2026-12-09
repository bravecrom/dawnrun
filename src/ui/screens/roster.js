import { S, commit } from '../../state.js';
import { KNIGHTS } from '../../data/knights.js';
import { PETS } from '../../data/pets.js';
import { TIER_ORDER, TIER_COLOR } from '../../data/palette.js';
import { ENH_MAX } from '../../data/balance.js';
import { card, esc, modal, tierBadge, lvPips, costLine, toast } from '../dom.js';
import { describe } from '../../game/skills.js';
import { portrait } from '../../game/art.js';
import { defOf, ownedOf, enhanceCost, canAfford, enhance, knightHp, power } from '../../systems/progression.js';
import { go, refresh } from '../router.js';
import { sfx } from '../../core/audio.js';

const SOURCE = { gacha: '소환 전용', market: '상점 · 시장에서 구매', story: '이야기 보상 · 시장 구매', starter: '기본 지급' };
const sortDefs = (list, own) => list.slice().sort((a, b) => (own[b.id] ? 1 : 0) - (own[a.id] ? 1 : 0) || TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier));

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
      ${kind === 'knight' ? `<p class="stat"><b>체력</b> ${knightHp(def, lv)} <b>위력</b> ×${power(lv).toFixed(2)}</p>` : `<p class="stat"><b>위력</b> ×${power(lv).toFixed(2)}</p>`}
      ${fx}
      ${own ? `<div class="enh">
          <div class="enh-h"><b>강화 +${lv}</b>${lvPips(lv)}</div>
          <p class="hint">+5 각성 I(위력 +10%) · +10 각성 II(체력·위력 +10%, 금빛 오라)</p>
          ${cost ? `<button class="btn ${canAfford(S, cost) ? 'btn-or' : 'btn-ghost'} wide" data-act="enhance">강화 ${costLine(cost)}</button>` : '<p class="maxed">최대 강화 달성</p>'}
        </div>` : `<p class="how">${SOURCE[def.tier === 'S' || def.tier === 'A' ? 'gacha' : def.source] || ''}</p>`}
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
