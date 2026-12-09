// 출전 전 사용하는 보급품(부스터). 상점에서 금화로 구매, 1회 출전마다 1개 소모.
// v: 효과 수치(run.js 가 읽는다). desc 는 v 로 만든다 → 숫자는 한 곳에만.
const B = (id, name, price, v, desc) => ({ id, name, price, v, desc: desc(v) });
export const BOOSTERS = [
  B('relay', '교대의 깃발', 350, 0, () => '선봉이 쓰러지면 교대 기사가 이어 달립니다. (교대 슬롯 필요)'),
  B('startCharge', '출정의 나팔', 400, 4, (v) => `출발 직후 ${v}초간 기마 돌격.`),
  B('vigor', '활력의 물약', 300, 30, (v) => `이번 질주 최대 체력 +${v}.`),
  B('lodestone', '자철석 부적', 350, 0, () => '질주 내내 아이템을 끌어당기는 범위가 넓어집니다.'),
  B('fortune', '행운의 금화 주머니', 250, 0.5, (v) => `이번 질주에서 얻는 금화 +${Math.round(v * 100)}%.`),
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
