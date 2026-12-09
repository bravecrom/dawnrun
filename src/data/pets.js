// 펫 로스터. 기사 옆에서 함께 달리며(날며) ability 를 발동한다.
// shape: art.js 의 펫 형태 (bird | dragon | helm | stag | hound | mouse | donkey)
// fly: true 면 공중에서 따라온다.
export const PETS = [
  { id: 'sky', name: '스카이', title: '은빛 그리핀', tier: 'S', shape: 'bird', fly: true, colors: ['argent', 'or'], source: 'gacha',
    ability: { type: 'coinLine', cd: 8 }, lore: '왕실 그리핀의 마지막 새끼. 날갯짓마다 금화가 흩날린다.' },
  { id: 'ember', name: '엠버', title: '꼬마 적룡', tier: 'S', shape: 'dragon', fly: true, colors: ['gules', 'or'], source: 'gacha',
    ability: { type: 'burnPath', cd: 10, dur: 2 }, lore: '바르간이 벤 용의 알에서 태어났다. 주인은 그 사실을 모른다.' },
  { id: 'hollow', name: '할로', title: '빈 갑주의 혼', tier: 'A', shape: 'helm', fly: true, colors: ['steel', 'azure'], source: 'gacha',
    ability: { type: 'block', cd: 11 }, lore: '주인을 잃은 투구에 깃든 충성. 아직 지킬 사람을 찾는다.' },
  { id: 'ceres', name: '세레스', title: '성스러운 흰사슴', tier: 'A', shape: 'stag', colors: ['argent', 'or'], source: 'gacha',
    ability: { type: 'heal', cd: 10, amt: 8 }, lore: '수도원 숲의 수호 짐승. 뿔 끝에서 새벽빛이 맺힌다.' },
  { id: 'kit', name: '킷', title: '전령 매', tier: 'B', shape: 'bird', fly: true, colors: ['tenne', 'argent'], source: 'market',
    ability: { type: 'magnetPulse', cd: 7, dur: 2.5 }, lore: '편지 대신 금화를 물어 오는 버릇이 있다.' },
  { id: 'bask', name: '바스크', title: '사냥개', tier: 'B', shape: 'hound', colors: ['tenne', 'sable'], source: 'market',
    ability: { type: 'coinPct', v: 0.12 }, lore: '금화 냄새를 맡으면 꼬리가 멈추지 않는다.' },
  { id: 'cheese', name: '치즈', title: '생쥐 기사', tier: 'C', shape: 'mouse', colors: ['steel', 'gules'], source: 'starter',
    ability: { type: 'runeBonus', v: 0.06 }, lore: '바늘 검을 찬 용감한 생쥐. 톰의 주머니에 산다.' },
  { id: 'dolly', name: '돌리', title: '짐 나르는 당나귀', tier: 'C', shape: 'donkey', colors: ['steel', 'argent'], source: 'market',
    ability: { type: 'startHp', v: 10 }, lore: '물약 주머니를 잔뜩 짊어진 고집쟁이.' },
];

export const PET = Object.fromEntries(PETS.map((p) => [p.id, p]));
