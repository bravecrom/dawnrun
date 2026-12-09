// 출전 전 사용하는 보급품(부스터). 상점에서 금화로 구매, 1회 출전마다 1개 소모.
export const BOOSTERS = [
  { id: 'relay', name: '교대의 깃발', price: 600, desc: '선봉이 쓰러지면 교대 기사가 이어 달립니다. (교대 슬롯 필요)' },
  { id: 'startCharge', name: '출정의 나팔', price: 400, desc: '출발 직후 5초간 기마 돌격.' },
  { id: 'vigor', name: '활력의 물약', price: 300, desc: '이번 질주 최대 체력 +30.' },
  { id: 'lodestone', name: '자철석 부적', price: 350, desc: '질주 내내 아이템을 끌어당기는 범위가 넓어집니다.' },
  { id: 'fortune', name: '행운의 금화 주머니', price: 500, desc: '이번 질주에서 얻는 금화 +25%.' },
];
export const BOOSTER = Object.fromEntries(BOOSTERS.map((b) => [b.id, b]));

// 달리는 중 줍는 아이템
export const RUN_ITEMS = {
  magnet: { name: '자석' },
  giant: { name: '거인의 축복' },
  charge: { name: '기마 돌격' },
  shield: { name: '수호 방패' },
};

export const MATERIALS = {
  iron: { name: '철 주괴', short: '철' },
  crest: { name: '은빛 문장', short: '문장' },
  sun: { name: '태양 파편', short: '파편' },
};
