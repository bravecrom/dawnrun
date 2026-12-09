import { S, commit } from '../../state.js';
import { GACHA, MARKET_PRICE, MAT_PRICE, SUN } from '../../data/balance.js';
import { KNIGHTS } from '../../data/knights.js';
import { PETS } from '../../data/pets.js';
import { BOOSTERS, BOOSTER, MATERIALS } from '../../data/items.js';
import { unlockChapterOf } from '../../data/stages.js';
import { TIER_COLOR } from '../../data/palette.js';
import { esc, fmt, modal, toast, card } from '../dom.js';
import { describe } from '../../game/skills.js';
import { summon, summonCost } from '../../systems/gacha.js';
import { grant } from '../../systems/progression.js';
import { go, refresh } from '../router.js';
import { sfx } from '../../core/audio.js';
import { openDetail } from './roster.js';

const TABS = [['summon', '소환'], ['supply', '보급품'], ['market', '시장']];
const rates = Object.entries(GACHA.rates).map(([t, r]) => `<span style="--tc:${TIER_COLOR[t]}">${t} ${(r * 100).toFixed(0)}%</span>`).join('');

function banner(kind) {
  const isK = kind === 'knight';
  const pool = isK ? KNIGHTS : PETS;
  const feat = pool.filter((d) => d.tier === 'S').map((d) => esc(d.name)).join(' · ');
  return `<section class="gbanner gb-${kind}">
    <p class="gb-k">${isK ? 'KNIGHT SUMMON' : 'PET SUMMON'}</p>
    <h2>${isK ? '기사 소환' : '펫 소환'}</h2>
    <p class="gb-feat">S 등급 — ${feat}</p>
    <div class="gb-rates">${rates}</div>
    <p class="gb-pity">S 확정까지 <b>${GACHA.pity - S.pity[kind]}</b>회 · 10회 소환 시 A 이상 1회 보장 · 중복은 강화 재료로 환원</p>
    <div class="gb-btns">
      <button class="btn btn-ghost" data-act="pull" data-kind="${kind}" data-n="1">1회 <span class="c-coin">${fmt(summonCost(kind, 1))}</span></button>
      <button class="btn btn-or" data-act="pull" data-kind="${kind}" data-n="10">10회 <span class="c-coin">${fmt(summonCost(kind, 10))}</span></button>
    </div>
  </section>`;
}

function marketItem(def, kind) {
  const ch = kind === 'knight' && def.source === 'story' ? unlockChapterOf(def.id) : null;
  return `<div class="mk-row">
    ${ch ? `<p class="mk-tag">${ch.id}챕터 정복 시 무료 합류</p>` : ''}
    ${card(def, kind, { owned: true, act: 'peek', data: `data-id="${def.id}" data-kind="${kind}"`, sub: describe(kind === 'pet' ? def.ability : def.main) })}
    <button class="btn btn-or sm" data-act="hire" data-id="${def.id}" data-kind="${kind}">${fmt(MARKET_PRICE[def.tier])}</button>
  </div>`;
}

export default {
  title: '상점', en: 'SHOP',
  render(p) {
    const tab = p.tab || 'summon';
    const tabs = `<div class="tabs">${TABS.map(([id, nm]) => `<button class="tab ${tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}">${nm}</button>`).join('')}</div>`;
    if (tab === 'summon') return `${tabs}<div class="banners">${banner('knight')}${banner('pet')}</div>`;
    if (tab === 'supply') {
      return `${tabs}<p class="lede">보급품은 출전 준비 화면에서 켜고 끌 수 있습니다.</p><div class="boosters">${BOOSTERS.map((b) => `
        <div class="booster shop">
          <div class="bst-toggle static"><span class="bst-name">${esc(b.name)}</span><span class="bst-desc">${esc(b.desc)}</span></div>
          <span class="bst-n">×${S.boosters[b.id] || 0}</span>
          <div class="bst-acts"><button class="btn btn-ghost sm" data-act="buyB" data-id="${b.id}" data-n="1">${fmt(b.price)}</button>
          <button class="btn btn-or sm" data-act="buyB" data-id="${b.id}" data-n="5">×5 ${fmt(b.price * 5)}</button></div>
        </div>`).join('')}</div>`;
    }
    const ks = KNIGHTS.filter((d) => MARKET_PRICE[d.tier] && !S.knights[d.id]);
    const ps = PETS.filter((d) => MARKET_PRICE[d.tier] && !S.pets[d.id]);
    return `${tabs}<p class="lede">B·C 등급은 시장에서 바로 고용할 수 있습니다. A·S 등급은 소환으로만 만날 수 있습니다.</p>
      <section class="block"><div class="block-h"><h3>강화 재료</h3></div><div class="boosters">
        ${['iron', 'crest'].map((m) => `<div class="booster shop">
          <div class="bst-toggle static"><span class="bst-name">${MATERIALS[m].name}</span><span class="bst-desc">강화 재료</span></div>
          <span class="bst-n">×${S.mats[m]}</span>
          <div class="bst-acts"><button class="btn btn-ghost sm" data-act="buyM" data-id="${m}" data-n="1">${fmt(MAT_PRICE[m])}</button>
          <button class="btn btn-or sm" data-act="buyM" data-id="${m}" data-n="5">×5 ${fmt(MAT_PRICE[m] * 5)}</button></div></div>`).join('')}
        <p class="hint">태양 파편은 판매하지 않습니다 — 보스 스테이지 코스, 원정 ${fmt(SUN.endlessFrom)} M 이후, 챕터 ★12·원정 마일스톤 보상으로 얻습니다.</p>
      </div></section>
      <section class="block"><div class="block-h"><h3>기사 고용</h3></div><div class="grid">${ks.map((d) => marketItem(d, 'knight')).join('') || '<p class="hint">모두 고용했습니다.</p>'}</div></section>
      <section class="block"><div class="block-h"><h3>펫 입양</h3></div><div class="grid">${ps.map((d) => marketItem(d, 'pet')).join('') || '<p class="hint">모두 입양했습니다.</p>'}</div></section>`;
  },
  actions: {
    tab(d) { go('shop', { tab: d.tab }); },
    pull(d) {
      const res = summon(S, d.kind, +d.n);
      if (!res) return toast('금화가 부족합니다. 달려서 모아 오세요!');
      commit(); sfx.gacha();
      modal(`<p class="m-k">SUMMON RESULT</p><h2>${d.kind === 'knight' ? '기사' : '펫'} 소환 결과</h2>
        <div class="reveal">${res.map((r, i) => `<div class="rv tier-${r.tier}" style="--i:${i};--tc:${TIER_COLOR[r.tier]}">
          ${card(r.def, d.kind, { owned: true, sub: r.isNew ? 'NEW' : '중복 → ' + Object.entries(r.dup).map(([k, v]) => `${MATERIALS[k].short}${v}`).join(' ') })}
        </div>`).join('')}</div>
        <div class="m-foot"><button class="btn btn-or" data-act="close">확인</button></div>`, {}, 'modal-wide');
      refresh();
    },
    buyB(d) {
      const b = BOOSTER[d.id], n = +d.n, cost = b.price * n;
      if (S.coins < cost) return toast('금화가 부족합니다.');
      S.coins -= cost; S.boosters[b.id] = (S.boosters[b.id] || 0) + n; commit(); toast(`${b.name} +${n}`); refresh();
    },
    buyM(d) {
      const n = +d.n, cost = MAT_PRICE[d.id] * n;
      if (S.coins < cost) return toast('금화가 부족합니다.');
      S.coins -= cost; S.mats[d.id] += n; commit(); toast(`${MATERIALS[d.id].name} +${n}`); refresh();
    },
    hire(d) {
      const pool = d.kind === 'pet' ? PETS : KNIGHTS;
      const def = pool.find((x) => x.id === d.id), cost = MARKET_PRICE[def.tier];
      if (S.coins < cost) return toast('금화가 부족합니다.');
      S.coins -= cost; grant(S, d.kind, d.id); commit(); sfx.item();
      toast(`${def.name} ${d.kind === 'pet' ? '입양' : '고용'} 완료`); refresh();
    },
    peek(d) { openDetail(d.kind, d.id); },
  },
};
