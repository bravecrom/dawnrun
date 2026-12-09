// 효과 레지스트리: 기사 주행 특성 · 후원 특성 · 펫 능력이 모두 이 표를 공유한다.
// passive(m, p, w): 질주 시작 시 수치 보정(mods)에 적용
// fire(run, p, w) : p.cd 초마다 발동
// w = 강화 레벨에 따른 위력 배수 (src/systems/progression.js)
import { ENH_PER_LV, AWAKEN, RUN } from '../data/balance.js';

const pct = (v) => `${Math.round(v * 100)}%`;
// +5 각성(위력 배수)부터 방패 계열 특성이 한 단계 강해진다 — 위력이 무의미했던 특성의 성장감
const AW1 = 1 + 5 * ENH_PER_LV.power + AWAKEN[5].power;
const blockN = (w) => (w >= AW1 - 1e-9 ? 2 : 1);

export const EFFECTS = {
  shieldPulse: { text: (p) => `${p.cd}초마다 ${p.dur}초간 성광의 방패 (무적·장애물 파괴)`, fire: (r, p, w) => r.setShield(p.dur * w) },
  charge: { text: (p) => `${p.cd}초마다 ${p.dur}초간 기마 돌격 (가속·무적)`, fire: (r, p, w) => r.startCharge(p.dur * w) },
  goldTouch: { text: (p) => `${p.cd}초마다 ${p.dur}초간 룬을 금화로 바꾸고 끌어당김`, fire: (r, p, w) => r.goldTouch(p.dur * w) },
  burnPath: { text: (p) => `${p.cd}초마다 ${p.dur}초간 앞길의 장애물을 불태움`, fire: (r, p, w) => r.burn(p.dur * w) },
  heal: { text: (p) => `${p.cd}초마다 체력 ${p.amt} 회복`, fire: (r, p, w) => r.heal(p.amt * w) },
  block: { text: (p) => `${p.cd}초마다 방패 1개 (+5 각성부터 2개, 최대 3)`, fire: (r, p, w) => r.addBlock(blockN(w)) },
  magnetPulse: { text: (p) => `${p.cd}초마다 ${p.dur}초간 자석`, fire: (r, p, w) => r.magnet(p.dur * w) },
  coinLine: { text: (p) => `${p.cd}초마다 하늘에 금화 길을 놓음`, fire: (r, p, w) => r.coinLine(w) },
  wind: { text: (p) => `2단 점프 · ${p.cd}초마다 ${p.dur}초간 바람 자석`, passive: (m) => { m.maxJumps = Math.max(m.maxJumps, 2); }, fire: (r, p, w) => r.magnet(p.dur * w) },
  doubleJump: { text: () => '2단 점프 (공중에서 한 번 더 점프)', passive: (m) => { m.maxJumps = Math.max(m.maxJumps, 2); } },
  pitGuard: { text: () => `구덩이에 빠져도 즉사하지 않음 — 체력 ${RUN.pitPenalty}만 잃고 구출`, passive: (m) => { m.pitGuard = true; } },
  revive: { text: (p) => `쓰러지면 1회 체력 ${pct(p.pct)}로 부활`, passive: (m, p, w) => { m.revive = Math.min(0.9, p.pct * w); } },
  runeBonus: { text: (p) => `룬 점수 +${pct(p.v)}`, passive: (m, p, w) => { m.runeMul += p.v * w; } },
  potionBoost: { text: (p) => `물약 회복량 +${pct(p.v)}`, passive: (m, p, w) => { m.potionMul += p.v * w; } },
  coinPct: { text: (p) => `금화 획득 +${pct(p.v)}`, passive: (m, p, w) => { m.coinMul += p.v * w; } },
  scorePct: { text: (p) => `전체 점수 +${pct(p.v)}`, passive: (m, p, w) => { m.scoreMul += p.v * w; } },
  hpPct: { text: (p) => `최대 체력 +${pct(p.v)}`, passive: (m, p, w) => { m.hpMul += p.v * w; } },
  itemDur: { text: (p) => `아이템 지속시간 +${pct(p.v)}`, passive: (m, p, w) => { m.itemDurMul += p.v * w; } },
  dmgReduce: { text: (p) => `받는 피해 -${pct(p.v)}`, passive: (m, p, w) => { m.dmgMul *= 1 - Math.min(0.6, p.v * w); } },
  magnetRange: { text: (p) => `자석 범위 +${pct(p.v)}`, passive: (m, p, w) => { m.magnetMul += p.v * w; } },
  drainReduce: { text: (p) => `안개 냉기(체력 감소) -${pct(p.v)}`, passive: (m, p, w) => { m.drainMul *= 1 - Math.min(0.5, p.v * w); } },
  startBlock: { text: (p) => `출발 시 방패 ${p.v}개 (+5 각성부터 +1)`, passive: (m, p, w) => { m.startBlock += p.v + blockN(w) - 1; } },
  startHp: { text: (p) => `출발 체력 +${p.v}`, passive: (m, p, w) => { m.startHp += Math.round(p.v * w); } },
  matPct: { text: (p) => `강화 재료 발견 +${pct(p.v)}`, passive: (m, p, w) => { m.matMul += p.v * w; } },
};

export const describe = (p) => (EFFECTS[p.type] ? EFFECTS[p.type].text(p) : p.type);

export function baseMods() {
  return {
    hpMul: 1, coinMul: 1, scoreMul: 1, runeMul: 1, itemDurMul: 1, dmgMul: 1,
    magnetMul: 1, drainMul: 1, potionMul: 1, matMul: 1,
    startBlock: 0, startHp: 0, maxJumps: 1, revive: 0, pitGuard: false, // 기본은 1단 점프 · 낙사 즉사
  };
}

export function applyPassive(m, p, w) {
  const e = EFFECTS[p.type];
  if (e && e.passive) e.passive(m, p, w);
}

export function makeActor(p, w, cdMul) {
  const e = EFFECTS[p.type];
  if (!e || !e.fire || !p.cd) return null;
  const cd = p.cd * cdMul;
  return { cd, t: cd * 0.6, fire: (r) => e.fire(r, p, w) };
}
