import { SCENES, NPCS } from '../../data/story.js';
import { KNIGHTS } from '../../data/knights.js';
import { T } from '../../data/palette.js';
import { portrait } from '../../game/art.js';
import { esc } from '../dom.js';
import { go } from '../router.js';

const speaker = (name) => KNIGHTS.find((k) => k.name === name) || NPCS[name] || null;

export default {
  bare: true,
  render(p) {
    const lines = SCENES[p.id], i = p.i || 0;
    const [who, text] = lines[i];
    const d = speaker(who);
    const c = d ? T[d.colors[0]] : T.sable;
    return `<div class="scene ${d ? '' : 'narr'}" data-act="next" style="--sc:${c}">
      <button class="scene-skip" data-act="skip">건너뛰기 ›</button>
      ${d ? `<div class="scene-art"><img src="${portrait(d, 'knight')}" alt=""></div>` : `<div class="scene-mark">${who === '나레이션' ? '✦' : ''}</div>`}
      <div class="scene-box">
        ${d ? `<p class="scene-who">${esc(who)}</p>` : ''}
        <p class="scene-text">${esc(text)}</p>
        <p class="scene-more">${i + 1} / ${lines.length} · 화면을 눌러 계속</p>
      </div>
    </div>`;
  },
  actions: {
    next(d, p) {
      const i = (p.i || 0) + 1;
      if (i < SCENES[p.id].length) go('scene', { ...p, i });
      else go(p.next || 'home', p.nextParams || {});
    },
    skip(d, p) { go(p.next || 'home', p.nextParams || {}); },
  },
};
