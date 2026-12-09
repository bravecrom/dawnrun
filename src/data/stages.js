// 스토리 모드 챕터·스테이지. 스테이지 수치는 makeStage 공식으로 생성하고,
// 특정 스테이지만 바꾸고 싶으면 OVERRIDES 에 덮어쓴다.
export const CHAPTERS = [
  { id: 1, name: '잿빛 들판', en: 'The Ashen Fields', biome: 'fields', intro: 'ch1_intro', outro: 'ch1_outro', unlock: 'greta',
    stages: ['불탄 밀밭', '버려진 풍차', '재의 강 나루', '잿빛 영주의 성문'] },
  { id: 2, name: '가시나무 숲', en: 'Thornwood', biome: 'thorn', intro: 'ch2_intro', outro: 'ch2_outro', unlock: 'bron',
    stages: ['가시 덤불길', '속삭이는 고목', '늑대 골짜기', '가시 여왕의 둥지'] },
  { id: 3, name: '침묵의 수도원', en: 'The Silent Abbey', biome: 'abbey', intro: 'ch3_intro', outro: 'ch3_outro', unlock: 'maren',
    stages: ['순례자의 계단', '무너진 회랑', '울리지 않는 종탑', '침묵의 대성당'] },
  { id: 4, name: '흑철 요새', en: 'Ironhold', biome: 'iron', intro: 'ch4_intro', outro: 'ch4_outro', unlock: null,
    stages: ['녹슨 성벽', '대장간 지옥', '쇠사슬 다리', '잿빛 왕의 옥좌'] },
  { id: 5, name: '새벽 성채', en: 'Dawnspire', biome: 'dawn', intro: 'ch5_intro', outro: 'ch5_outro', unlock: null,
    stages: ['구름 위 오솔길', '빛의 계단', '수호자의 시련', '새벽의 정상'] },
];

const OVERRIDES = {
  // '1-1': { len: 1200 },
};

function makeStage(c, n) {
  const k = (c.id - 1) * 4 + (n - 1); // 0..19 전체 순번
  const base = {
    id: `${c.id}-${n}`, ch: c.id, n, name: c.stages[n - 1], boss: n === 4,
    len: 1500 + k * 90, // m
    speed: 400 + k * 12, // px/s
    drain: 3.3 + k * 0.2 - k * k * 0.0045, // HP/s (흑안개의 냉기) — v0.2 1단 점프 기준 재측정 (economy.md 3차)
    level: Math.min(1, k * 0.055), // 패턴 난이도 상한 0~1
    dmgScale: 1 + (c.id - 1) * 0.05,
    potionEvery: 400 + k * 12, // m — 속도와 같이 늘려 '약 10초마다 1개'(회복 ≈3 HP/s). 후반엔 냉기가 회복을 앞선다
    itemEvery: 520, // m
    reward: {
      coins: 250 + k * 40,
      mats: { iron: 2 + c.id, crest: n === 4 ? c.id : n >= 2 ? 1 : 0, sun: n === 4 && c.id >= 3 ? 1 : 0 },
      unlock: n === 4 ? c.unlock : null,
    },
  };
  return Object.assign(base, OVERRIDES[base.id]);
}

// 챕터 별 마일스톤 — 챕터 별 합계(최대 12)가 stars 에 닿으면 1회 지급
export const STAR_REWARDS = [
  { stars: 6, coins: 600, mats: { iron: 4 } },
  { stars: 9, coins: 0, mats: { crest: 2 } },
  { stars: 12, coins: 0, mats: { sun: 1 } },
];

// 이야기 보상으로 합류하는 기사 → 챕터 (시장·도감 안내용)
export const unlockChapterOf = (knightId) => CHAPTERS.find((c) => c.unlock === knightId) || null;

export const STAGES = CHAPTERS.flatMap((c) => [1, 2, 3, 4].map((n) => makeStage(c, n)));
export const STAGE = Object.fromEntries(STAGES.map((s) => [s.id, s]));
