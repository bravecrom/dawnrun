// 기사 로스터. 새 기사 = 객체 하나 추가 (docs/05_tech/adding-content.md).
// main   : 선봉/교대로 달릴 때 발동하는 '주행 특성'
// support: 후원 슬롯에 있을 때 팀에 주는 '후원 특성'
// 효과 타입은 src/game/skills.js 의 EFFECTS 키를 사용한다.
// colors: [주색, 문장색] (palette.js 의 틴크처 키) / charge: 가슴의 문장 도형
// look: 도트 초상화 (src/game/pixel.js) — skin·hc 는 palette.js 의 SKIN·HAIR 키
//   hair: long|bob|short|spiky|pony|twin|braid|tonsure|hood  fringe: soft|side|short|spiky|part|none
//   face: soft|sharp|old  mouth: smile|grin|calm|smirk  acc: 장신구·특징 목록(pixel.js › ACC)
// source: starter | story | market | gacha (A·S는 반드시 gacha)
export const KNIGHTS = [
  {
    id: 'lumiel', name: '루미엘', title: '새벽의 성기사', tier: 'S', colors: ['argent', 'or'], charge: 'sun', source: 'gacha',
    look: { skin: 'fair', hair: 'long', fringe: 'soft', hc: 'platinum', eye: '#3F7FD9', face: 'soft', mouth: 'smile', acc: ['circlet'] },
    main: { type: 'shieldPulse', cd: 12, dur: 4 },
    support: { type: 'hpPct', v: 0.15 },
    lore: '부서진 태양검의 마지막 소지자. 그녀가 달린 길 위로는 안개가 감히 내려앉지 못한다.',
  },
  {
    id: 'vargan', name: '바르간', title: '용을 벤 자', tier: 'S', colors: ['gules', 'sable'], charge: 'cross', source: 'gacha',
    look: { skin: 'tan', hair: 'spiky', fringe: 'spiky', hc: 'auburn', eye: '#C08A2E', face: 'sharp', mouth: 'smirk', acc: ['scar', 'stubble'] },
    main: { type: 'charge', cd: 11, dur: 3 },
    support: { type: 'itemDur', v: 0.3 },
    lore: '붉은 용 카르스의 목을 벤 창기사. 멈추는 법을 잊은 사내.',
  },
  {
    id: 'seraphine', name: '세라핀', title: '왕관 없는 여왕', tier: 'S', colors: ['purpure', 'or'], charge: 'crown', source: 'gacha',
    look: { skin: 'light', hair: 'long', fringe: 'part', hc: 'plum', eye: '#A066C8', face: 'soft', mouth: 'calm', acc: ['crown', 'earring'] },
    main: { type: 'goldTouch', cd: 12, dur: 5 },
    support: { type: 'coinPct', v: 0.2 },
    lore: '잿빛 왕에게 왕좌를 빼앗긴 옛 여왕. 손끝이 닿는 룬이 모두 금으로 변한다.',
  },
  {
    id: 'igna', name: '이그나', title: '불꽃 문장의 기사', tier: 'A', colors: ['gules', 'or'], charge: 'flame', source: 'gacha',
    look: { skin: 'light', hair: 'pony', fringe: 'side', hc: 'flame', eye: '#E58A2E', face: 'soft', mouth: 'grin', acc: ['freckles'] },
    main: { type: 'burnPath', cd: 12, dur: 4 },
    support: { type: 'scorePct', v: 0.1 },
    lore: '화염 문장을 품은 변경백의 딸. 그녀의 깃발이 지나간 자리엔 재만 남는다.',
  },
  {
    id: 'morgant', name: '모르간트', title: '흑철 수호자', tier: 'A', colors: ['sable', 'argent'], charge: 'tower', source: 'gacha',
    look: { skin: 'ash', hair: 'short', fringe: 'part', hc: 'grey', eye: '#7FA3B8', face: 'old', mouth: 'calm', acc: ['helm', 'eyepatch', 'stubble'] },
    main: { type: 'revive', pct: 0.5 },
    support: { type: 'dmgReduce', v: 0.15 },
    lore: '잿빛 왕의 수문장이었던 자. 백 년 전 버린 맹세를 다시 줍기로 했다.',
  },
  {
    id: 'elin', name: '엘린', title: '바람의 궁기사', tier: 'A', colors: ['vert', 'argent'], charge: 'chevron', source: 'gacha',
    look: { skin: 'fair', hair: 'braid', fringe: 'side', hc: 'moss', eye: '#3FA66B', face: 'sharp', mouth: 'calm', acc: ['leafpin', 'earring', 'lashes'] },
    main: { type: 'wind', cd: 10, dur: 4 },
    support: { type: 'magnetRange', v: 0.4 },
    lore: '가시나무 숲의 길잡이. 바람이 부는 방향을 먼저 아는 사람.',
  },
  {
    id: 'theo', name: '테오', title: '성배 순례자', tier: 'A', colors: ['azure', 'or'], charge: 'chalice', source: 'gacha',
    look: { skin: 'brown', hair: 'tonsure', fringe: 'none', hc: 'white', eye: '#5A3A2A', face: 'old', mouth: 'smile', acc: ['beard', 'kind'] },
    main: { type: 'heal', cd: 9, amt: 12 },
    support: { type: 'drainReduce', v: 0.1 },
    lore: '침묵의 수도원을 지켜온 노수도사. 성배의 은총은 아직 마르지 않았다.',
  },
  {
    id: 'bron', name: '브론', title: '방패벽', tier: 'B', colors: ['azure', 'argent'], charge: 'pale', source: 'story',
    look: { skin: 'deep', hair: 'short', fringe: 'short', hc: 'black', eye: '#3A2A22', face: 'sharp', mouth: 'calm', acc: ['shortbeard'] },
    main: { type: 'block', cd: 14 },
    support: { type: 'startBlock', v: 1 },
    lore: '숲 경비대의 마지막 생존자. 말수는 적고 방패는 두껍다.',
  },
  {
    id: 'pips', name: '핍스', title: '꿈꾸는 종자', tier: 'B', colors: ['vert', 'or'], charge: 'star', source: 'market',
    look: { skin: 'fair', hair: 'spiky', fringe: 'spiky', hc: 'gold', eye: '#3F7FD9', face: 'soft', mouth: 'grin', acc: ['freckles', 'stars'] },
    main: { type: 'runeBonus', v: 0.25 },
    support: { type: 'scorePct', v: 0.05 },
    lore: '별을 세다 기사가 되기로 한 소년. 룬의 반짝임을 누구보다 잘 본다.',
  },
  {
    id: 'maren', name: '마렌', title: '수도원 약초사', tier: 'B', colors: ['vert', 'argent'], charge: 'leaf', source: 'story',
    look: { skin: 'tan', hair: 'bob', fringe: 'soft', hc: 'chestnut', eye: '#3FA66B', face: 'soft', mouth: 'grin', acc: ['kerchief'] },
    main: { type: 'potionBoost', v: 0.6 },
    support: { type: 'startHp', v: 15 },
    lore: '수도원 약초밭의 주인. 상처를 꿰매는 손은 빠르고 말은 더 빠르다.',
  },
  {
    id: 'ria', name: '리아', title: '깃털 발의 전령', tier: 'B', colors: ['azure', 'argent'], charge: 'wing', source: 'market',
    look: { skin: 'light', hair: 'twin', fringe: 'soft', hc: 'honey', eye: '#2E9BD6', face: 'soft', mouth: 'smile', acc: ['feather'] },
    main: { type: 'doubleJump' },
    support: { type: 'magnetRange', v: 0.2 },
    lore: '성과 성 사이를 하루 만에 잇는 소녀 전령. 발 디딜 곳이 없으면 바람을 한 번 더 밟는다.',
  },
  {
    id: 'cass', name: '카스', title: '밧줄 쥔 견습 기사', tier: 'B', colors: ['purpure', 'argent'], charge: 'knot', source: 'market',
    look: { skin: 'fair', hair: 'short', fringe: 'side', hc: 'ink', eye: '#C23B5A', face: 'sharp', mouth: 'smirk', acc: ['earring', 'rope'] },
    main: { type: 'pitGuard' },
    support: { type: 'hpPct', v: 0.08 },
    lore: '성벽 공략조 출신의 앳된 견습 기사. 허리에 감은 밧줄 덕에 낭떠러지 앞에서도 웃는다.',
  },
  {
    id: 'tom', name: '톰', title: '마구간 소년', tier: 'C', colors: ['argent', 'gules'], charge: 'horseshoe', source: 'starter',
    look: { skin: 'light', hair: 'short', fringe: 'short', hc: 'brown', eye: '#6A4A2A', face: 'soft', mouth: 'grin', acc: ['freckles'] },
    main: { type: 'coinPct', v: 0.1 },
    support: { type: 'coinPct', v: 0.05 },
    lore: '오스윈의 종자. 말보다 빨리 달리는 게 유일한 자랑이다.',
  },
  {
    id: 'greta', name: '그레타', title: '대장장이의 딸', tier: 'C', colors: ['sable', 'or'], charge: 'hammer', source: 'story',
    look: { skin: 'brown', hair: 'bob', fringe: 'soft', hc: 'copper', eye: '#C08A2E', face: 'soft', mouth: 'grin', acc: ['headband', 'soot'] },
    main: { type: 'block', cd: 16 },
    support: { type: 'matPct', v: 0.15 },
    lore: '마을 대장간의 상속자. 망치 한 자루로 안개 속을 걸어 나왔다.',
  },
  {
    id: 'oswin', name: '오스윈', title: '늙은 파수꾼', tier: 'C', colors: ['azure', 'argent'], charge: 'lantern', source: 'starter',
    look: { skin: 'tan', hair: 'hood', fringe: 'short', hc: 'grey', eye: '#5A6A7A', face: 'old', mouth: 'calm', acc: ['stache'] },
    main: { type: 'dmgReduce', v: 0.15 },
    support: { type: 'hpPct', v: 0.05 },
    lore: '새벽 기사단의 마지막 파수꾼. 등불 하나로 사십 년을 버텼다.',
  },
];

export const KNIGHT = Object.fromEntries(KNIGHTS.map((k) => [k.id, k]));
