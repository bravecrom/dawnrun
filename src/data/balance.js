// 모든 밸런스 수치의 단일 출처. 기획 문서: docs/02_systems/economy.md, enhancement.md, gacha.md
export const VIEW_H = 540; // 가상 해상도 높이 (가로는 화면비에 따라 720~1400)
export const PX_PER_M = 10; // 10px = 1m

export const PHYS = {
  gravity: 2700,
  jumpV: -930, // 1단 점프 최고 높이 ≈ 160px
  airJumpV: -860, // 공중 점프
  fastFall: 5200, // 공중에서 슬라이드 = 급강하
  groundY: 450,
  playerX: 230,
  standH: 82,
  slideH: 42,
  halfW: 15,
  gateGap: 62, // 성문 아래 틈 (서 있으면 걸리고 슬라이드면 통과)
  jumpBuffer: 0.12,
  coyote: 0.08, // 발판·지면을 벗어난 직후에도 이 시간 동안은 지상 점프
}
// 패턴 사이 간격(px): gap0 + 난수·gapRand·(1 − level·gapLvl), 단 max(gapFloor, 속도·gapSec) 이상
export const GEN = { gap0: 150, gapRand: 170, gapLvl: 0.45, gapFloor: 220, gapSec: 0.42 };;

export const TIER_HP = { S: 180, A: 150, B: 130, C: 110 };

// 손맛 — 피격·파괴 순간 세계를 잠깐 멈춘다(초). prefers-reduced-motion 이면 흔들림·번쩍임과 함께 꺼진다.
export const FEEL = { hitStop: 0.045, smashStop: 0.025, lowHp: 0.25 };
// 보스 스테이지 기믹: 코스 from 지점부터 every 초마다 잿빛 창(예고 warn 초 → 우측에서 vx 로 날아옴)
// 낮은 창 = 점프, 높은 창 = 슬라이드로 피한다.
export const BOSS = { from: 0.35, every: 5.5, warn: 1.0, vx: 340, lowY: 44, highY: 78, w: 70, h: 22 };

export const RUN = {
  dmg: 20, // 장애물 기본 피해
  potionHeal: 30,
  invulnAfterHit: 1.1,
  pickupR: 30,
  magnetR: 280,
  lodestoneR: 110,
  pitPenalty: 25,
  smashScore: 50,
  runeScore: 10,
  coinScore: 2,
  meterScore: 1,
  coinValue: 5, // 금화 1개 = 5골드
  bigCoin: 30,
  distCoinPerM: 1 / 6, // 주행 거리 보너스 (6m 당 1골드)
};

export const ITEM_DUR = { magnet: 6, giant: 4.5, charge: 3 };

export const ENDLESS = {
  speed0: 430, speedMax: 760, speedPerKm: 70,
  drain0: 2.6, drainPerKm: 0.55, drainMax: 7,
  potionSec: 8, itemEvery: 480, // 물약은 거리 대신 '초' 간격 → 고속에서도 회복량이 늘지 않는다
  levelPerKm: 0.18, biomeEvery: 1500, dmgPerLevel: 0.4,
};

// ── 강화 (최대 +10) ─────────────────────────────
export const ENH_MAX = 10;
export const ENH_BASE = { C: 200, B: 300, A: 500, S: 800 }; // 금화 기본값 × 배수(c)
export const ENH_TABLE = [ // index = 현재 레벨, 결과 = 다음 레벨
  { c: 1, iron: 2 }, { c: 1.5, iron: 3 }, { c: 2, iron: 4 }, { c: 2.5, iron: 5 },
  { c: 3, iron: 6, crest: 1 }, // → +5 각성 I
  { c: 4, iron: 6, crest: 1 }, { c: 5, iron: 8, crest: 2 }, { c: 6, iron: 8, crest: 3 },
  { c: 8, crest: 4, sun: 1 },
  { c: 10, crest: 5, sun: 2 }, // → +10 각성 II
];
export const ENH_PER_LV = { hp: 0.04, power: 0.05, cd: 0.02 };
export const AWAKEN = { 5: { power: 0.1 }, 10: { hp: 0.1, power: 0.1 } };

// ── 소환 ─────────────────────────────────────
export const GACHA = {
  rates: { S: 0.03, A: 0.12, B: 0.35, C: 0.5 },
  pity: 50, // 50회째 S 확정
  cost: { knight: [1200, 10800], pet: [800, 7200] }, // [1회, 10회]
};
// 중복 환원 — 펫 소환이 더 싸므로 환원도 낮춘다(1회 기대 가치 < 소환가, 시장 재료 구매보다 유리하지 않게)
export const DUP_REWARD = {
  knight: { C: { iron: 2 }, B: { iron: 4, crest: 1 }, A: { crest: 3 }, S: { crest: 3, sun: 2 } },
  pet: { C: { iron: 1 }, B: { iron: 2 }, A: { crest: 2 }, S: { crest: 2, sun: 1 } },
};
// 원정 거리 마일스톤(최초 1회)
export const ENDLESS_MILESTONES = [
  { m: 1000, coins: 500, mats: {} },
  { m: 2000, coins: 0, mats: { crest: 2 } },
  { m: 3500, coins: 0, mats: { sun: 1 } },
];
// 태양 파편 — 보스 스테이지엔 코스 bossAt 지점에 1개 확정, 원정은 endlessFrom(m) 이후 패턴 사이 확률
export const SUN = { bossAt: 0.6, endlessFrom: 2000, endlessRate: 0.015 };

// ── 상점 ─────────────────────────────────────
export const MARKET_PRICE = { C: 1500, B: 4000 }; // A 이상은 소환 전용
export const MAT_PRICE = { iron: 150, crest: 700 }; // 태양 파편은 비매품
export const DAILY_GIFT = 500;
export const START_COINS = 3000;
