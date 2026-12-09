import { S } from '../../state.js';
import { STAGE } from '../../data/stages.js';
import { KNIGHT } from '../../data/knights.js';
import { MATERIALS } from '../../data/items.js';
import { fmt, esc, card } from '../dom.js';
import { go } from '../router.js';
import { play } from '../../systems/play.js';
import { stageOpen } from './story.js';

export default {
  bare: true,
  render(o) {
    const r = o.res, story = r.mode === 'story';
    const st = story ? STAGE[r.stageId] : null;
    const head = story ? (r.cleared ? '정복' : '쓰러짐') : '원정 종료';
    const tone = story ? (r.cleared ? 'or' : 'gules') : 'azure';
    const mats = Object.entries(r.mats).filter(([, v]) => v).map(([k, v]) => `${MATERIALS[k].name} ${v}`).join(' · ') || '—';
    const next = r.cleared && o.nextStage && stageOpen(o.nextStage);
    return `<section class="result r-${tone}">
      <p class="res-k">${story ? `STAGE ${st.id} · ${esc(st.name)}` : 'ENDLESS CRUSADE'}</p>
      <h1 class="res-h">${head}</h1>
      ${story ? `<p class="res-stars">${'★'.repeat(r.stars)}<span>${'★'.repeat(3 - r.stars)}</span></p>` : ''}
      ${o.newBest ? '<p class="res-best">NEW RECORD</p>' : ''}
      <p class="res-score">${fmt(r.score)}</p>
      <dl class="res-rows">
        <dt>거리</dt><dd>${fmt(r.distM)} M</dd>
        <dt>룬 수집</dt><dd>${Math.round(r.runeRatio * 100)}%</dd>
        <dt>금화</dt><dd class="c-coin">+${fmt(r.coins)}</dd>
        <dt>재료</dt><dd>${mats}</dd>
        ${!story ? `<dt>최고 기록</dt><dd>${fmt(S.endless.best)}</dd>` : ''}
      </dl>
      ${o.firstClear ? `<div class="res-first"><p>첫 정복 보상</p><b>금화 ${fmt(o.reward.coins)}${Object.entries(o.reward.mats).filter(([, v]) => v).map(([k, v]) => ` · ${MATERIALS[k].name} ${v}`).join('')}</b></div>` : ''}
      ${o.unlock ? `<div class="res-unlock"><p>새 기사가 합류했습니다</p>${card(KNIGHT[o.unlock], 'knight')}</div>` : ''}
      <div class="res-btns">
        <button class="btn btn-ghost" data-act="home">${story ? '이야기 목록' : '홈'}</button>
        <button class="btn btn-ghost" data-act="retry">다시 달리기</button>
        ${o.outro ? '<button class="btn btn-or" data-act="outro">이야기 계속</button>' : next ? '<button class="btn btn-or" data-act="next">다음 스테이지</button>' : ''}
      </div>
    </section>`;
  },
  actions: {
    home(d, o) { go(o.res.mode === 'story' ? 'story' : 'home'); },
    retry(d, o) { play(o.res.mode, o.res.stageId); },
    next(d, o) { go('prep', { mode: 'story', stage: o.nextStage }); },
    outro(d, o) { go('scene', { id: o.outro, next: 'story' }); },
  },
};
