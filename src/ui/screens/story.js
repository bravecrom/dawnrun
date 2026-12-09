import { S, commit } from '../../state.js';
import { CHAPTERS, STAGES, STAGE, STAR_REWARDS } from '../../data/stages.js';
import { BIOMES } from '../../data/palette.js';
import { ROMAN, esc } from '../dom.js';
import { go } from '../router.js';

const cleared = (id) => (S.story.stars[id] || 0) > 0;
export function stageOpen(id) {
  const i = STAGES.findIndex((s) => s.id === id);
  return i === 0 || cleared(STAGES[i - 1].id);
}
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

export default {
  title: '이야기', en: 'STORY',
  render() {
    return `<p class="lede">태양검 「여명」의 다섯 조각을 찾아 안개보다 빠르게 달려라.</p>` + CHAPTERS.map((c) => {
      const open = stageOpen(`${c.id}-1`);
      const got = [1, 2, 3, 4].reduce((a, n) => a + (S.story.stars[`${c.id}-${n}`] || 0), 0);
      const b = BIOMES[c.biome];
      return `<section class="chapter ${open ? '' : 'locked'} ${c.biome === 'dawn' ? 'chapter-light' : ''}" style="--c1:${b.sky[0]};--c2:${b.sky[1]}">
        <header class="ch-head">
          <span class="ch-num">${ROMAN[c.id]}</span>
          <div class="ch-title"><p class="ch-en">${esc(c.en)}</p><h2>${esc(c.name)}</h2></div>
          <span class="ch-stars">★ ${got}/12${(() => { const nx = STAR_REWARDS[S.milestones.ch[c.id] || 0]; return nx ? `<small class="ch-next">다음 보상 ★${nx.stars}</small>` : ''; })()}</span>
        </header>
        <div class="ch-stages">${c.stages.map((nm, i) => {
          const id = `${c.id}-${i + 1}`, ok = stageOpen(id), st = STAGE[id];
          return `<button class="stage ${ok ? '' : 'locked'} ${st.boss ? 'boss' : ''}" data-act="stage" data-id="${id}" ${ok ? '' : 'disabled'}>
            <span class="st-n">${id}</span><span class="st-name">${esc(nm)}</span>
            <span class="st-stars">${ok ? starStr(S.story.stars[id] || 0) : '잠김'}</span></button>`;
        }).join('')}</div>
      </section>`;
    }).join('');
  },
  actions: {
    stage(d) {
      const st = STAGE[d.id];
      const ch = CHAPTERS[st.ch - 1];
      if (!S.story.seen[ch.intro]) {
        S.story.seen[ch.intro] = true; commit();
        go('scene', { id: ch.intro, next: 'prep', nextParams: { mode: 'story', stage: d.id } });
      } else go('prep', { mode: 'story', stage: d.id });
    },
  },
};
