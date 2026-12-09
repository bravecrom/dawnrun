// 소환(뽑기): 인게임 금화로만 진행. 50회 천장 · 10연 A 이상 1회 보장 · 중복은 강화 재료로 환원.
import { GACHA, DUP_REWARD } from '../data/balance.js';
import { KNIGHTS } from '../data/knights.js';
import { PETS } from '../data/pets.js';
import { ownedOf } from './progression.js';

const POOL = { knight: KNIGHTS, pet: PETS };

function rollTier(rng) {
  let r = rng();
  for (const t of ['S', 'A', 'B', 'C']) { r -= GACHA.rates[t]; if (r < 0) return t; }
  return 'C';
}

export function summonCost(kind, n) { return GACHA.cost[kind][n === 10 ? 1 : 0]; }

export function summon(S, kind, n, rng = Math.random) {
  const cost = summonCost(kind, n);
  if (S.coins < cost) return null;
  S.coins -= cost;
  const out = [];
  let hasHigh = false;
  for (let i = 0; i < n; i++) {
    S.pity[kind]++;
    let tier = S.pity[kind] >= GACHA.pity ? 'S' : rollTier(rng);
    if (n === 10 && i === n - 1 && !hasHigh && (tier === 'B' || tier === 'C')) tier = rng() < GACHA.rates.S / (GACHA.rates.S + GACHA.rates.A) ? 'S' : 'A';
    if (tier === 'S' || tier === 'A') hasHigh = true;
    if (tier === 'S') S.pity[kind] = 0;
    const cands = POOL[kind].filter((d) => d.tier === tier);
    const def = cands[Math.floor(rng() * cands.length)];
    const owned = ownedOf(S, kind);
    let dup = null;
    if (owned[def.id]) {
      dup = DUP_REWARD[kind][tier];
      for (const m in dup) S.mats[m] += dup[m];
    } else owned[def.id] = { lv: 0 };
    out.push({ def, tier, isNew: !dup, dup });
  }
  S.stats.pulls += n;
  return out;
}
