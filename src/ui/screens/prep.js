import { S, commit } from '../../state.js';
import { STAGE, CHAPTERS } from '../../data/stages.js';
import { KNIGHT } from '../../data/knights.js';
import { PET } from '../../data/pets.js';
import { BOOSTERS, BOOSTER, MATERIALS } from '../../data/items.js';
import { esc, fmt, card, toast } from '../dom.js';
import { describe } from '../../game/skills.js';
import { go, refresh } from '../router.js';
import { play } from '../../systems/play.js';

const slot = (label, id, kind, line) => {
  const def = id && (kind === 'pet' ? PET[id] : KNIGHT[id]);
  const lv = def ? (kind === 'pet' ? S.pets : S.knights)[id]?.lv || 0 : 0;
  return `<div class="pslot"><p class="pslot-k">${label}</p>${def ? card(def, kind, { lv, sub: line(def) }) : '<div class="card empty"><span class="card-name">비어 있음</span></div>'}</div>`;
};

export default {
  title: (p) => (p.mode === 'endless' ? '끝없는 원정' : '출전 준비'),
  en: 'PREPARE',
  back: 'home',
  render(p) {
    let head;
    if (p.mode === 'story') {
      const st = STAGE[p.stage], ch = CHAPTERS[st.ch - 1];
      const rw = st.reward;
      const first = !S.story.stars[st.id];
      head = `<section class="brief">
        <p class="brief-k">CHAPTER ${st.ch} · ${esc(ch.en)}</p>
        <h2 class="brief-title"><span>${st.id}</span>${esc(st.name)}</h2>
        <ul class="goals"><li>★ 성문에 도달</li><li>★★ 룬 60% 수집</li><li>★★★ 룬 85% 수집</li></ul>
        <p class="brief-meta">${st.len.toLocaleString()} M · 안개 냉기 ${st.drain.toFixed(1)}/s${st.boss ? ' <b class="badge-boss">챕터 보스</b>' : ''}</p>
        ${first ? `<p class="brief-reward">첫 정복 보상 — 금화 ${fmt(rw.coins)}${Object.entries(rw.mats).filter(([, v]) => v).map(([k, v]) => ` · ${MATERIALS[k].name} ${v}`).join('')}${rw.unlock ? ` · <b>${KNIGHT[rw.unlock].name} 합류</b>` : ''}</p>` : ''}
      </section>`;
    } else {
      const top = S.endless.top.slice(0, 5);
      head = `<section class="brief">
        <p class="brief-k">ENDLESS CRUSADE</p>
        <h2 class="brief-title big">${fmt(S.endless.best)}</h2>
        <p class="brief-meta">최고 점수 · 최장 거리 ${fmt(S.endless.bestDist)} M · 1,500 M 마다 지역이 바뀌고 안개가 빨라집니다</p>
        ${top.length ? `<ol class="ranks">${top.map((r) => `<li><b>${fmt(r.score)}</b><span>${fmt(r.dist)} M · ${esc(KNIGHT[r.knight]?.name || '')} · ${r.date}</span></li>`).join('')}</ol>` : ''}
      </section>`;
    }
    const sq = S.squad;
    const relayOn = S.use.relay && S.boosters.relay > 0 && sq.main2;
    return `${head}
      <section class="block">
        <div class="block-h"><h3>출전 편성</h3><button class="btn btn-ghost sm" data-act="squad">편성 변경</button></div>
        <div class="pslots">
          ${slot('선봉', sq.main1, 'knight', (d) => describe(d.main))}
          ${slot(!sq.main2 ? '교대 · 기사 없음' : relayOn ? '교대 · 출전' : '교대 · 깃발 필요', sq.main2, 'knight', (d) => describe(d.main))}
          ${slot('후원', sq.support, 'knight', (d) => describe(d.support))}
          ${slot('펫', sq.pet, 'pet', (d) => describe(d.ability))}
        </div>
        <p class="hint roles">선봉 — 처음부터 달림 · 교대 — 깃발이 있을 때 선봉이 쓰러지면 이어 달림 · 후원 — 달리지 않고 특성만 · 펫 — 곁에서 함께 달리며 능력 발동</p>
      </section>
      <section class="block">
        <div class="block-h"><h3>보급품</h3><span class="hint">켜 둔 보급품은 출전 시 1개씩 소모됩니다</span></div>
        <div class="boosters">${BOOSTERS.map((b) => {
          const n = S.boosters[b.id] || 0, on = S.use[b.id] && n > 0;
          return `<div class="booster ${on ? 'on' : ''}">
            <button class="bst-toggle" data-act="toggle" data-id="${b.id}" ${n ? '' : 'disabled'} aria-pressed="${on}">
              <span class="bst-name">${esc(b.name)}</span><span class="bst-desc">${esc(b.desc)}</span>
            </button>
            <span class="bst-n">×${n}</span>
            <button class="btn btn-ghost sm" data-act="buy" data-id="${b.id}">${fmt(b.price)}</button>
          </div>`;
        }).join('')}</div>
      </section>
      <div class="start-bar"><button class="btn btn-start" data-act="start">출정 <span>RUN</span></button></div>`;
  },
  actions: {
    squad(d, p) { go('squad', { back: 'prep', backParams: p }); },
    toggle(d) { S.use[d.id] = !S.use[d.id]; commit(); refresh(); },
    buy(d) {
      const b = BOOSTER[d.id];
      if (S.coins < b.price) return toast('금화가 부족합니다.');
      S.coins -= b.price; S.boosters[b.id] = (S.boosters[b.id] || 0) + 1; S.use[b.id] = true;
      commit(); toast(`${b.name} 구매 · 보유 ${S.boosters[b.id]}`); refresh();
    },
    start(d, p) { play(p.mode, p.stage); },
  },
};
