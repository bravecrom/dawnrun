// 강화 · 능력치 계산 · 보유/해금 처리.
import { TIER_HP, ENH_MAX, ENH_BASE, ENH_TABLE, ENH_PER_LV, AWAKEN, ENH_GREAT } from '../data/balance.js';
import { KNIGHT } from '../data/knights.js';
import { PET } from '../data/pets.js';
import { baseMods, applyPassive } from '../game/skills.js';

const bonus = (lv, key) => (lv >= 5 ? AWAKEN[5][key] || 0 : 0) + (lv >= 10 ? AWAKEN[10][key] || 0 : 0);

export const power = (lv) => 1 + lv * ENH_PER_LV.power + bonus(lv, 'power');
export const cdMul = (lv) => 1 / (1 + lv * ENH_PER_LV.cd);
export const knightHp = (def, lv) => Math.round(TIER_HP[def.tier] * (1 + lv * ENH_PER_LV.hp + bonus(lv, 'hp')));

export const defOf = (kind, id) => (kind === 'pet' ? PET[id] : KNIGHT[id]);
export const ownedOf = (S, kind) => (kind === 'pet' ? S.pets : S.knights);
export const levelOf = (S, kind, id) => ownedOf(S, kind)[id]?.lv ?? 0;

export function enhanceCost(tier, lv) {
  const row = ENH_TABLE[lv];
  if (!row || lv >= ENH_MAX) return null;
  return { coins: Math.round(ENH_BASE[tier] * row.c), iron: row.iron || 0, crest: row.crest || 0, sun: row.sun || 0 };
}

export function canAfford(S, c) {
  return S.coins >= (c.coins || 0) && S.mats.iron >= (c.iron || 0) && S.mats.crest >= (c.crest || 0) && S.mats.sun >= (c.sun || 0);
}

export function pay(S, c) {
  S.coins -= c.coins || 0; S.mats.iron -= c.iron || 0; S.mats.crest -= c.crest || 0; S.mats.sun -= c.sun || 0;
}

export function enhance(S, kind, id, rng = Math.random) {
  const own = ownedOf(S, kind)[id];
  if (!own) return { ok: false, why: '보유하지 않았습니다.' };
  const cost = enhanceCost(defOf(kind, id).tier, own.lv);
  if (!cost) return { ok: false, why: '최대 강화입니다.' };
  if (!canAfford(S, cost)) return { ok: false, why: '재료가 부족합니다.' };
  pay(S, cost);
  own.lv++;
  // 대성공: 이번 단계 재료 환급
  const great = rng() < ENH_GREAT, refund = {};
  if (great) for (const k of ['iron', 'crest', 'sun']) if (cost[k]) { S.mats[k] += cost[k]; refund[k] = cost[k]; }
  return { ok: true, lv: own.lv, great, refund };
}

export function grant(S, kind, id) {
  const o = ownedOf(S, kind);
  if (o[id]) return false;
  o[id] = { lv: 0 };
  return true;
}

// 편성 최종 체력(보급품 제외) — run.js › setupRunner 와 같은 식
export function squadHp(S, mainId) {
  const sq = S.squad, r = runnerOf(S, mainId), m = baseMods();
  applyPassive(m, r.def.main, r.power);
  if (sq.support) { const s = runnerOf(S, sq.support); applyPassive(m, s.def.support, s.power); }
  if (sq.pet) { const p = petOf(S, sq.pet); applyPassive(m, p.def.ability, p.power); }
  return Math.round(r.hp * m.hpMul + m.startHp);
}

// 질주 시작용 런타임 객체
export function runnerOf(S, id) {
  const def = KNIGHT[id], lv = levelOf(S, 'knight', id);
  return { def, lv, hp: knightHp(def, lv), power: power(lv), cdMul: cdMul(lv) };
}
export function petOf(S, id) {
  const def = PET[id], lv = levelOf(S, 'pet', id);
  return { def, lv, power: power(lv), cdMul: cdMul(lv) };
}
