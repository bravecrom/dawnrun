// 화면 라우터: 각 화면 모듈은 { title, render(params), actions, mount? } 를 export 한다.
import { $, currencyBar, esc } from './dom.js';
import { sfx, unlockAudio } from '../core/audio.js';

const screens = {};
let current = { name: 'home', params: {} };

export function register(name, mod) { screens[name] = mod; }

export function go(name, params = {}, { preserveScroll = false } = {}) {
  const app = $('#app');
  const y = window.scrollY;
  const s = screens[name];
  current = { name, params };
  app.hidden = false;
  $('#game').hidden = true;
  const top = s.bare ? '' : `<header class="topbar">
      <button class="back" data-act="back" aria-label="뒤로">←</button>
      <h1 class="topbar-title"><span>${esc(s.en || '')}</span>${esc(typeof s.title === 'function' ? s.title(params) : s.title || '')}</h1>
      ${currencyBar()}
    </header>`;
  app.innerHTML = `${top}<main class="screen screen-${name}">${s.render(params)}</main>`;
  app.onclick = (e) => {
    unlockAudio(); // 첫 메뉴 클릭부터 효과음이 나도록
    const el = e.target.closest('[data-act]');
    if (!el || !app.contains(el)) return;
    sfx.ui();
    const act = el.dataset.act;
    if (act === 'back') return go(params.back || s.back || 'home', params.backParams || {});
    if (act === 'nav') return go(el.dataset.to, { ...el.dataset });
    const fn = s.actions && s.actions[act];
    if (fn) fn(el.dataset, params, el);
  };
  if (s.mount) s.mount(app, params);
  window.scrollTo(0, preserveScroll ? y : 0);
}

// 같은 화면 다시 그리기(구매·토글·강화 후) — 스크롤 위치를 지킨다
export const refresh = () => go(current.name, current.params, { preserveScroll: true });
export const currentScreen = () => current;
