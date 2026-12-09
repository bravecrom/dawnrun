// 부트스트랩: 화면 등록 → 일일 보상 → (첫 실행이면) 프롤로그 → 홈
import { S, commit } from './state.js';
import { DAILY_GIFT } from './data/balance.js';
import { setSound } from './core/audio.js';
import { register, go } from './ui/router.js';
import { toast } from './ui/dom.js';
import home from './ui/screens/home.js';
import story from './ui/screens/story.js';
import prep from './ui/screens/prep.js';
import squad from './ui/screens/squad.js';
import roster from './ui/screens/roster.js';
import shop from './ui/screens/shop.js';
import result from './ui/screens/result.js';
import scene from './ui/screens/scene.js';

register('home', home);
register('story', story);
register('prep', prep);
register('squad', squad);
register('roster', roster);
register('shop', shop);
register('result', result);
register('scene', scene);

setSound(S.settings.sound);

async function boot() {
  // 캔버스가 웹폰트를 쓰므로 로딩을 잠깐 기다린다(최대 1.5초)
  if (document.fonts) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
  document.body.classList.add('ready');
  const today = new Date().toLocaleDateString('sv-SE');
  let gift = false;
  if (S.daily !== today) { S.daily = today; S.coins += DAILY_GIFT; gift = true; commit(); }
  if (!S.story.seen.prologue) {
    S.story.seen.prologue = true; commit();
    go('scene', { id: 'prologue', next: 'home' });
  } else go('home');
  if (gift) setTimeout(() => toast(`오늘의 보급 — 금화 ${DAILY_GIFT}`), 400);
}

boot();
