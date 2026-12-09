import { SCENES, NPCS } from '../../data/story.js';
import { KNIGHTS } from '../../data/knights.js';
import { T } from '../../data/palette.js';
import { portrait } from '../../game/pixel.js';
import { esc } from '../dom.js';
import { go, currentScreen } from '../router.js';

let keys = null; // 컷신 키보드 리스너 — 화면을 떠나면 스스로 해제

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
        <p class="scene-more">${i + 1} / ${lines.length} · 화면을 누르거나 Space · Enter 로 계속 · Esc 건너뛰기</p>
      </div>
    </div>`;
  },
  mount(app, p) {
    if (keys) keys.abort();
    keys = new AbortController();
    const ctl = keys;
    document.addEventListener('keydown', (e) => {
      if (currentScreen().name !== 'scene') return ctl.abort();
      if (e.repeat) return;
      if (e.key === 'Escape') { e.preventDefault(); ctl.abort(); this.actions.skip(null, p); }
      else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); ctl.abort(); this.actions.next(null, p); }
    }, { signal: ctl.signal });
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
