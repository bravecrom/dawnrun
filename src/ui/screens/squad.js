import { S, commit } from '../../state.js';
import { KNIGHTS, KNIGHT } from '../../data/knights.js';
import { PETS, PET } from '../../data/pets.js';
import { TIER_ORDER } from '../../data/palette.js';
import { card, esc, toast } from '../dom.js';
import { describe } from '../../game/skills.js';
import { squadHp } from '../../systems/progression.js';
import { go } from '../router.js';

const SLOTS = [
  { id: 'main1', label: '선봉', en: 'MAIN I', note: '처음부터 달리는 기사 · 주행 특성 발동' },
  { id: 'main2', label: '교대', en: 'MAIN II', note: '교대의 깃발 사용 시 선봉이 쓰러지면 이어 달림' },
  { id: 'support', label: '후원', en: 'SUPPORT', note: '달리지 않고 후원 특성으로 팀 전체 버프' },
  { id: 'pet', label: '펫', en: 'PET', note: '곁에서 함께 달리며 능력 발동' },
];
const KNIGHT_SLOTS = ['main1', 'main2', 'support'];
const byTier = (a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier);

function effectOf(slotId, def) {
  if (slotId === 'pet') return describe(def.ability);
  if (slotId === 'support') return describe(def.support);
  return describe(def.main);
}

export default {
  title: '출전 편성', en: 'SQUAD',
  render(p) {
    const sel = p.slot || 'main1';
    const sq = S.squad;
    if (!sq.main1 || !S.knights[sq.main1]) sq.main1 = Object.keys(S.knights)[0] || 'tom'; // 손상된 세이브 방어
    const slots = SLOTS.map((s) => {
      const id = sq[s.id];
      const def = id && (s.id === 'pet' ? PET[id] : KNIGHT[id]);
      return `<button class="slot ${sel === s.id ? 'sel' : ''}" data-act="slot" data-slot="${s.id}">
        <span class="slot-k">${s.en}</span><span class="slot-label">${s.label}</span>
        <span class="slot-who">${def ? esc(def.name) : '— 비어 있음 —'}</span>
        <span class="slot-fx">${def ? esc(effectOf(s.id, def)) : esc(s.note)}</span>
      </button>`;
    }).join('');
    const isPet = sel === 'pet';
    const list = (isPet ? PETS.filter((d) => S.pets[d.id]) : KNIGHTS.filter((d) => S.knights[d.id])).sort(byTier);
    const cur = sq[sel];
    const picks = list.map((d) => {
      const lv = (isPet ? S.pets : S.knights)[d.id].lv;
      const where = isPet ? '' : KNIGHT_SLOTS.find((k) => sq[k] === d.id);
      const tag = where && where !== sel ? `${SLOTS.find((s) => s.id === where).label} 배치 중` : effectOf(sel, d);
      return card(d, isPet ? 'pet' : 'knight', { lv, sel: cur === d.id, act: 'assign', data: `data-id="${d.id}"`, sub: tag });
    }).join('');
    return `<p class="lede">달리는 기사는 한 명. <b>교대의 깃발</b>이 있을 때만 두 번째 기사가 이어 달립니다. 후원 기사는 달리지 않고 특성만 빌려줍니다.</p>
      <div class="slots">${slots}</div>
      <p class="sq-sum">출발 체력 <b>${squadHp(S, sq.main1)}</b><span>선봉 + 후원·펫 특성 합산 · 보급품 제외${sq.main2 && S.knights[sq.main2] ? ` · 교대 ${squadHp(S, sq.main2)}` : ''}</span></p>
      <section class="block">
        <div class="block-h"><h3>${SLOTS.find((s) => s.id === sel).label} 선택</h3>
          ${sel !== 'main1' && cur ? '<button class="btn btn-ghost sm" data-act="clear">비우기</button>' : ''}</div>
        <p class="hint">${esc(SLOTS.find((s) => s.id === sel).note)}</p>
        <div class="grid">${picks || `<p class="hint">보유한 ${isPet ? '펫' : '기사'}이 없습니다 — 상점의 시장·소환에서 데려오세요.</p>`}</div>
      </section>`;
  },
  actions: {
    slot(d, p) { go('squad', { ...p, slot: d.slot }); },
    assign(d, p) {
      const sel = p.slot || 'main1', sq = S.squad;
      if (sel === 'pet') sq.pet = d.id;
      else {
        const from = KNIGHT_SLOTS.find((k) => sq[k] === d.id);
        if (from && from !== sel) {
          if (from === 'main1' && !sq[sel]) return toast('선봉은 비울 수 없습니다.');
          sq[from] = sq[sel];
        }
        sq[sel] = d.id;
      }
      commit(); go('squad', p);
    },
    clear(d, p) { S.squad[p.slot] = null; commit(); go('squad', p); },
  },
};
