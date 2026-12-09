// 기사 로스터. 새 기사 = 객체 하나 추가 (docs/05_tech/adding-content.md).
// main   : 선봉/교대로 달릴 때 발동하는 '주행 특성'
// support: 후원 슬롯에 있을 때 팀에 주는 '후원 특성'
// 효과 타입은 src/game/skills.js 의 EFFECTS 키를 사용한다.
// colors: [주색, 문장색] (palette.js 의 틴크처 키) / charge: 가슴의 문장 도형
// source: starter | story | market | gacha (A·S는 반드시 gacha)
export const KNIGHTS = [
  {
    id: 'lumiel', name: '루미엘', title: '새벽의 성기사', tier: 'S', colors: ['argent', 'or'], charge: 'sun', source: 'gacha',
    main: { type: 'shieldPulse', cd: 12, dur: 4 },
    support: { type: 'hpPct', v: 0.15 },
    lore: '부서진 태양검의 마지막 소지자. 그녀가 달린 길 위로는 안개가 감히 내려앉지 못한다.',
  },
  {
    id: 'vargan', name: '바르간', title: '용을 벤 자', tier: 'S', colors: ['gules', 'sable'], charge: 'cross', source: 'gacha',
    main: { type: 'charge', cd: 11, dur: 3.5 },
    support: { type: 'itemDur', v: 0.3 },
    lore: '붉은 용 카르스의 목을 벤 창기사. 멈추는 법을 잊은 사내.',
  },
  {
    id: 'seraphine', name: '세라핀', title: '왕관 없는 여왕', tier: 'S', colors: ['purpure', 'or'], charge: 'crown', source: 'gacha',
    main: { type: 'goldTouch', cd: 12, dur: 5 },
    support: { type: 'coinPct', v: 0.2 },
    lore: '잿빛 왕에게 왕좌를 빼앗긴 옛 여왕. 손끝이 닿는 룬이 모두 금으로 변한다.',
  },
  {
    id: 'igna', name: '이그나', title: '불꽃 문장의 기사', tier: 'A', colors: ['gules', 'or'], charge: 'flame', source: 'gacha',
    main: { type: 'burnPath', cd: 12, dur: 4 },
    support: { type: 'scorePct', v: 0.1 },
    lore: '화염 문장을 품은 변경백의 딸. 그녀의 깃발이 지나간 자리엔 재만 남는다.',
  },
  {
    id: 'morgant', name: '모르간트', title: '흑철 수호자', tier: 'A', colors: ['sable', 'argent'], charge: 'tower', source: 'gacha',
    main: { type: 'revive', pct: 0.5 },
    support: { type: 'dmgReduce', v: 0.15 },
    lore: '잿빛 왕의 수문장이었던 자. 백 년 전 버린 맹세를 다시 줍기로 했다.',
  },
  {
    id: 'elin', name: '엘린', title: '바람의 궁기사', tier: 'A', colors: ['vert', 'argent'], charge: 'chevron', source: 'gacha',
    main: { type: 'wind', cd: 10, dur: 4 },
    support: { type: 'magnetRange', v: 0.4 },
    lore: '가시나무 숲의 길잡이. 바람이 부는 방향을 먼저 아는 사람.',
  },
  {
    id: 'theo', name: '테오', title: '성배 순례자', tier: 'A', colors: ['azure', 'or'], charge: 'chalice', source: 'gacha',
    main: { type: 'heal', cd: 9, amt: 12 },
    support: { type: 'drainReduce', v: 0.1 },
    lore: '침묵의 수도원을 지켜온 노수도사. 성배의 은총은 아직 마르지 않았다.',
  },
  {
    id: 'bron', name: '브론', title: '방패벽', tier: 'B', colors: ['azure', 'argent'], charge: 'pale', source: 'story',
    main: { type: 'block', cd: 14 },
    support: { type: 'startBlock', v: 1 },
    lore: '숲 경비대의 마지막 생존자. 말수는 적고 방패는 두껍다.',
  },
  {
    id: 'pips', name: '핍스', title: '꿈꾸는 종자', tier: 'B', colors: ['vert', 'or'], charge: 'star', source: 'market',
    main: { type: 'runeBonus', v: 0.25 },
    support: { type: 'scorePct', v: 0.05 },
    lore: '별을 세다 기사가 되기로 한 소년. 룬의 반짝임을 누구보다 잘 본다.',
  },
  {
    id: 'maren', name: '마렌', title: '수도원 약초사', tier: 'B', colors: ['vert', 'argent'], charge: 'leaf', source: 'story',
    main: { type: 'potionBoost', v: 0.6 },
    support: { type: 'startHp', v: 15 },
    lore: '수도원 약초밭의 주인. 상처를 꿰매는 손은 빠르고 말은 더 빠르다.',
  },
  {
    id: 'tom', name: '톰', title: '마구간 소년', tier: 'C', colors: ['argent', 'gules'], charge: 'horseshoe', source: 'starter',
    main: { type: 'coinPct', v: 0.1 },
    support: { type: 'coinPct', v: 0.05 },
    lore: '오스윈의 종자. 말보다 빨리 달리는 게 유일한 자랑이다.',
  },
  {
    id: 'greta', name: '그레타', title: '대장장이의 딸', tier: 'C', colors: ['sable', 'or'], charge: 'hammer', source: 'story',
    main: { type: 'block', cd: 16 },
    support: { type: 'matPct', v: 0.15 },
    lore: '마을 대장간의 상속자. 망치 한 자루로 안개 속을 걸어 나왔다.',
  },
  {
    id: 'oswin', name: '오스윈', title: '늙은 파수꾼', tier: 'C', colors: ['azure', 'argent'], charge: 'lantern', source: 'starter',
    main: { type: 'dmgReduce', v: 0.15 },
    support: { type: 'hpPct', v: 0.05 },
    lore: '새벽 기사단의 마지막 파수꾼. 등불 하나로 사십 년을 버텼다.',
  },
];

export const KNIGHT = Object.fromEntries(KNIGHTS.map((k) => [k.id, k]));
