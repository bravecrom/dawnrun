// 세이브 = localStorage 한 키. 스키마가 바뀌면 VERSION 을 올리고 migrate 에 변환을 추가한다.
import { START_COINS } from '../data/balance.js';

const KEY = 'dawnrun.save';
const VERSION = 1;

export function defaultSave() {
  return {
    v: VERSION,
    coins: START_COINS,
    mats: { iron: 0, crest: 0, sun: 0 },
    knights: { tom: { lv: 0 }, oswin: { lv: 0 } },
    pets: { cheese: { lv: 0 } },
    boosters: { relay: 2, startCharge: 1, vigor: 1, lodestone: 0, fortune: 0 },
    use: { relay: true, startCharge: false, vigor: false, lodestone: false, fortune: false },
    squad: { main1: 'tom', main2: 'oswin', support: null, pet: 'cheese' },
    story: { stars: {}, seen: {} },
    endless: { best: 0, bestDist: 0, top: [] },
    milestones: { ch: {}, endless: 0 }, // ch: { 챕터id: 받은 별 보상 수 }, endless: 받은 거리 보상 수
    pity: { knight: 0, pet: 0 },
    daily: '',
    stats: { runs: 0, coins: 0, pulls: 0 },
    settings: { sound: true },
  };
}

function migrate(s) {
  const d = defaultSave();
  if (!s || typeof s !== 'object') return d;
  // 누락된 키를 기본값으로 채운다(2단계 깊이). 새 필드를 추가해도 기존 세이브가 깨지지 않는다.
  for (const k in d) {
    const isObj = d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]);
    if (s[k] === undefined) s[k] = d[k];
    else if (isObj) {
      // 손상된 값(null · 원시값 · 배열)은 그 칸만 기본값으로 — 세이브 전체를 잃지 않는다
      if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) { s[k] = d[k]; continue; }
      for (const k2 in d[k]) if (s[k][k2] === undefined) s[k][k2] = d[k][k2];
    }
  }
  s.v = VERSION;
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : defaultSave();
  } catch {
    return defaultSave();
  }
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장 불가(사생활 모드 등) — 게임은 계속 */ }
}

export function wipe() {
  try { localStorage.removeItem(KEY); } catch { /* noop */ }
}
