// 질주 화면의 DOM 접착제: 캔버스 크기 · 입력 · 일시정지 · 루프 수명주기.
import { Run } from './run.js';
import { createLoop } from '../core/loop.js';
import { unlockAudio, setSound, soundOn } from '../core/audio.js';
import { setScale } from './art.js';
import { VIEW_H } from '../data/balance.js';

const MIN_W = 720, MAX_W = 1400, MAX_PIX_H = 1080;

export function startSession(opts, onDone) {
  const root = document.getElementById('game');
  const app = document.getElementById('app');
  const cv = document.getElementById('cv');
  const ui = document.getElementById('game-ui');
  app.hidden = true; root.hidden = false;
  const g = cv.getContext('2d', { alpha: false });
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const run = new Run({ ...opts, g, reducedMotion: calm });
  if (location.search.includes('debug')) window.__run = run; // 밸런스 테스트·자동 플레이 봇용
  const ac = new AbortController();
  const on = (t, ev, fn, o = {}) => t.addEventListener(ev, fn, { ...o, signal: ac.signal });
  let paused = false;

  ui.innerHTML = `
    <button class="g-pause" data-g="pause" aria-label="일시정지"><span></span><span></span></button>
    ${opts.firstRun ? '<div class="g-split" aria-hidden="true"></div>' : ''}
    <div class="g-hint g-hint-l"><b>JUMP</b>왼쪽 탭 · Space/↑/W<small>공중에서 한 번 더 = 2단 점프</small></div>
    <div class="g-hint g-hint-r"><b>SLIDE</b>오른쪽 누르기 · ↓/S/Shift<small>공중에서 누르면 급강하</small></div>
    <div class="g-rotate">가로 화면에서 더 넓게 볼 수 있어요</div>
    <div class="g-panel" hidden>
      <p class="g-panel-k">PAUSED</p>
      <h2>잠시 숨을 고릅니다</h2>
      <div class="g-panel-row">
        <button class="btn btn-or" data-g="resume">계속 달리기</button>
        <button class="btn btn-ghost" data-g="quit">포기하기</button>
      </div>
      <button class="btn btn-ghost g-sound" data-g="sound" aria-pressed="${soundOn()}">효과음 ${soundOn() ? '켜짐' : '꺼짐'}</button>
      <p class="g-panel-help">PC: Space/↑/W 점프 · ↓/S/Shift 슬라이드 · Esc/P 일시정지</p>
    </div>`;
  const panel = ui.querySelector('.g-panel');
  setTimeout(() => ui.querySelectorAll('.g-hint, .g-split').forEach((h) => h.classList.add('fade')), 3500);

  function resize() {
    const cw = root.clientWidth, ch = root.clientHeight;
    if (!cw || !ch) return; // 숨김·회전 중 0 크기 → 다음 resize 를 기다린다
    let W = Math.round((cw / ch) * VIEW_H), dw = cw, dh = ch;
    if (W < MIN_W) { W = MIN_W; dh = (cw * VIEW_H) / MIN_W; }
    else if (W > MAX_W) { W = MAX_W; dw = (ch * MAX_W) / VIEW_H; }
    const pr = Math.min(window.devicePixelRatio || 1, 2); // 고해상도 상한: 채움률 비용 제어
    const ph = Math.min(MAX_PIX_H, Math.round(dh * pr));
    const scale = ph / VIEW_H;
    cv.width = Math.round(W * scale); cv.height = ph;
    cv.style.width = `${dw}px`; cv.style.height = `${dh}px`;
    setScale(scale);
    run.resize(W, scale);
    root.classList.toggle('portrait', ch > cw);
    if (paused) run.render();
  }

  const loop = createLoop((dt) => run.step(dt), () => run.render());

  function pause(v) {
    if (run.state !== 'run') return;
    paused = v; panel.hidden = !v;
    if (v) { loop.stop(); slidePtr.clear(); run.slide(false); } // 누른 채 멈추면 입력이 고착되지 않게
    else loop.start();
  }

  // ── 입력 ──
  const slidePtr = new Set();
  on(window, 'keydown', (e) => {
    if (e.repeat) { if (e.code === 'ArrowDown' || e.key === 'Shift' || e.code === 'KeyS') e.preventDefault(); return; }
    unlockAudio();
    if (e.code === 'Escape' || e.code === 'KeyP') { pause(!paused); return; }
    if (paused) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); run.jump(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.key === 'Shift') { e.preventDefault(); run.slide(true); }
  });
  on(window, 'keyup', (e) => {
    if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.key === 'Shift') run.slide(slidePtr.size > 0);
  });
  on(root, 'pointerdown', (e) => {
    const b = e.target.closest('[data-g]');
    if (b) {
      const a = b.dataset.g;
      if (a === 'pause') pause(true);
      else if (a === 'resume') pause(false);
      else if (a === 'quit') { panel.hidden = true; paused = false; run.abort(); } // 연출 없이 즉시 정산
      else if (a === 'sound') {
        const v = !soundOn(); setSound(v); if (v) unlockAudio();
        b.setAttribute('aria-pressed', String(v)); b.textContent = `효과음 ${v ? '켜짐' : '꺼짐'}`;
        if (opts.onSound) opts.onSound(v);
      }
      return;
    }
    if (paused) return;
    e.preventDefault();
    unlockAudio();
    const r = root.getBoundingClientRect();
    if (e.clientX < r.left + r.width / 2) run.jump();
    else { slidePtr.add(e.pointerId); run.slide(true); }
  });
  const release = (e) => { if (slidePtr.delete(e.pointerId) && slidePtr.size === 0) run.slide(false); };
  // 화면 밖에서 손을 떼도 놓치지 않도록 window 에서 받는다
  on(window, 'pointerup', release);
  on(window, 'pointercancel', release);
  on(root, 'contextmenu', (e) => e.preventDefault());
  on(window, 'resize', resize);
  on(document, 'visibilitychange', () => { if (document.hidden) pause(true); });
  on(window, 'blur', () => pause(true));

  run.onEnd = (res) => {
    loop.stop();
    ac.abort();
    ui.innerHTML = '';
    root.hidden = true;
    onDone(res);
  };

  resize();
  loop.start();
}
