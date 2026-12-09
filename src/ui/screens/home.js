import { S, commit } from '../../state.js';
import { STAGES } from '../../data/stages.js';
import { KNIGHT } from '../../data/knights.js';
import { PET } from '../../data/pets.js';
import { currencyBar, fmt, modal, toast } from '../dom.js';
import { portrait } from '../../game/pixel.js';
import { setSound } from '../../core/audio.js';
import { wipe } from '../../core/storage.js';
import { go, refresh } from '../router.js';

export const CREST = `<svg viewBox="0 0 100 120" aria-hidden="true">
  <path d="M4 4h92v52c0 34-24 52-46 60C28 108 4 90 4 56z" fill="var(--or)"/>
  <path d="M4 56l46-30 46 30v14L50 40 4 70z" fill="var(--sable)"/>
  <circle cx="50" cy="82" r="11" fill="var(--sable)"/>
  <g fill="var(--sable)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="48.5" y="62" width="3" height="7" transform="rotate(${a} 50 82)"/>`).join('')}</g>
</svg>`;

const tile = (num, label, en, color, attrs, meta = '') => `
  <button class="tile t-${color}" data-act="nav" ${attrs}>
    <span class="tile-num">${num}</span>
    <span class="tile-en">${en}</span>
    <span class="tile-label">${label}</span>
    ${meta ? `<span class="tile-meta">${meta}</span>` : ''}
  </button>`;

export default {
  bare: true,
  render() {
    const stars = Object.values(S.story.stars).reduce((a, b) => a + b, 0);
    const sq = S.squad;
    const heads = [sq.main1, sq.main2, sq.support].filter(Boolean).map((id) => `<img src="${portrait(KNIGHT[id], 'knight', S.knights[id]?.lv)}" alt="${KNIGHT[id].name}">`).join('')
      + (sq.pet ? `<img class="pet" src="${portrait(PET[sq.pet], 'pet')}" alt="${PET[sq.pet].name}">` : '');
    return `
    <div class="home-top">${currencyBar()}<button class="icon-btn" data-act="settings" aria-label="설정">≡</button></div>
    <section class="hero">
      <div class="hero-crest">${CREST}</div>
      <div class="hero-text">
        <p class="hero-k">THE ORDER OF DAWN</p>
        <h1 class="wordmark">DAWN<br>RUN</h1>
        <p class="hero-sub">새벽 기사단 — 안개보다 빠르게</p>
        <div class="hero-squad" aria-label="현재 편성">${heads}</div>
      </div>
    </section>
    <nav class="menu">
      ${tile('I', '이야기', 'STORY', 'gules', 'data-to="story"', `별 ${stars} / ${STAGES.length * 3}`)}
      ${tile('II', '끝없는 원정', 'ENDLESS', 'azure', 'data-to="prep" data-mode="endless"', `최고 기록 ${fmt(S.endless.best)}`)}
      ${tile('III', '출전 편성', 'SQUAD', 'sable', 'data-to="squad"', '선봉 · 교대 · 후원 · 펫')}
      ${tile('IV', '기사단', 'KNIGHTS', 'vert', 'data-to="roster"', '도감 · 강화')}
      ${tile('V', '상점', 'SHOP', 'or', 'data-to="shop"', '소환 · 보급품 · 시장')}
    </nav>
    <footer class="home-foot">PC · Space/↑/W 점프 / ↓/S/Shift 슬라이드 / Esc 일시정지 &nbsp;|&nbsp; 모바일 · 왼쪽 탭 점프 / 오른쪽 누르기 슬라이드</footer>`;
  },
  actions: {
    settings() {
      modal(`
        <p class="m-k">SETTINGS</p><h2>설정</h2>
        <div class="set-row"><span>효과음</span><button class="btn ${S.settings.sound ? 'btn-or' : 'btn-ghost'}" data-act="sound" aria-pressed="${S.settings.sound}">${S.settings.sound ? '켜짐' : '꺼짐'}</button></div>
        <div class="set-row"><span>프롤로그 다시 보기</span><button class="btn btn-ghost" data-act="prologue">보기</button></div>
        <div class="set-row"><span>모든 기록 초기화</span><button class="btn btn-gules" data-act="wipe">초기화</button></div>
        <div class="m-foot"><button class="btn btn-ghost" data-act="close">닫기</button></div>`, {
        sound(d, close) { S.settings.sound = !S.settings.sound; setSound(S.settings.sound); commit(); close(); refresh(); },
        prologue(d, close) { close(); go('scene', { id: 'prologue', next: 'home' }); },
        wipe(d, close, m) {
          const b = m.querySelector('[data-act="wipe"]');
          if (b.dataset.armed) { wipe(); location.reload(); return; }
          b.dataset.armed = '1'; b.textContent = '정말 초기화'; toast('4초 안에 한 번 더 누르면 모든 진행이 삭제됩니다.');
          setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = '초기화'; } }, 4000); // 시간이 지나면 자동 해제
        },
      });
    },
  },
};
