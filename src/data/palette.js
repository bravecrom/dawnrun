// 문장학(Heraldry) 틴크처 = 게임 전체 색 체계. docs/04_design/design-principles.md 참고.
// 규칙: 금속(or, argent) 위에는 색(gules, azure, vert, purpure, sable)만, 색 위에는 금속만 올린다.
export const T = {
  sable: '#16151A', // 흑
  argent: '#EEE9DE', // 은
  or: '#E2A93B', // 금
  gules: '#C2352B', // 적
  azure: '#2B54A3', // 청
  vert: '#2B7550', // 녹 (은 글자와 대비 4.6:1 — WCAG AA)
  purpure: '#6E3E83', // 자
  steel: '#8A8F99', // 강철(보조)
  tenne: '#B8642B', // 황갈(보조)
};

// 초상화(도트) 전용 — 피부·머리 색. 틴크처 규칙의 대상이 아니다(문장이 아니라 사람).
export const SKIN = { fair: '#F6D7C3', light: '#EBC29F', tan: '#CF9468', brown: '#A0694A', deep: '#6B432E', ash: '#D8CFC8' };
export const HAIR = {
  platinum: '#EDE6CF', gold: '#E8C25A', honey: '#D9A35A', flame: '#D2482B', copper: '#B2562E', auburn: '#8E3B26',
  chestnut: '#6E432A', brown: '#5E3E2A', black: '#2A2526', ink: '#262B3D', plum: '#5B3570', moss: '#3E6B47', grey: '#9AA0A6', white: '#F2EEE6',
};

export const TIER_ORDER = ['S', 'A', 'B', 'C'];
export const TIER_COLOR = { S: T.or, A: T.purpure, B: T.azure, C: T.steel };

// 바이옴 = 챕터별 배경 세트. 새 챕터를 만들면 여기 한 줄 추가.
export const BIOMES = {
  fields: { name: '잿빛 들판', sky: ['#2E2734', '#C9875A'], sun: '#F3C27A', far: '#5A4A55', mid: '#3E3440', near: '#2A2330', ground: '#3A2E2A', top: '#7A6A4A', wood: '#7A5236', deco: 'castle' },
  thorn: { name: '가시나무 숲', sky: ['#14211F', '#5E7A5A'], sun: '#DDE6C0', far: '#2F4A3E', mid: '#21362D', near: '#15241E', ground: '#2A2620', top: '#46613A', wood: '#5B4030', deco: 'trees' },
  abbey: { name: '침묵의 수도원', sky: ['#10152B', '#4A4F86'], sun: '#E8E6F5', far: '#2C3159', mid: '#1F2346', near: '#141733', ground: '#2B2A38', top: '#5D5B78', wood: '#57506A', deco: 'spires', stars: true },
  iron: { name: '흑철 요새', sky: ['#150D0F', '#7A2A22'], sun: '#F08A4B', far: '#4A2424', mid: '#2E1718', near: '#1C0F10', ground: '#231B1B', top: '#5A3A30', wood: '#4A322C', deco: 'fortress' },
  dawn: { name: '새벽 성채', sky: ['#E9C68C', '#FFF3DA'], sun: '#FFFFFF', far: '#D3B47C', mid: '#AF8F58', near: '#86693F', ground: '#5E4B31', top: '#D9B877', wood: '#6E5232', deco: 'peaks' },
};
export const BIOME_CYCLE = ['fields', 'thorn', 'abbey', 'iron', 'dawn'];
