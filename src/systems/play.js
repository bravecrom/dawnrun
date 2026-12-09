// 출전 → 질주 → 보상 정산의 흐름. 화면과 질주 엔진 사이의 유일한 연결점.
import { S, commit } from '../state.js';
import { BOOSTERS } from '../data/items.js';
import { STAGE, STAGES, CHAPTERS, STAR_REWARDS } from '../data/stages.js';
import { DUP_REWARD, ENDLESS_MILESTONES } from '../data/balance.js';
import { KNIGHT } from '../data/knights.js';
import { runnerOf, petOf, grant } from './progression.js';
import { startSession } from '../game/session.js';
import { go } from '../ui/router.js';

export function play(mode, stageId) {
  const sq = S.squad;
  const stage = mode === 'story' ? STAGE[stageId] : null;
  const runners = [runnerOf(S, sq.main1)];
  if (sq.main2) runners.push(runnerOf(S, sq.main2));
  const boosters = {};
  for (const b of BOOSTERS) {
    if (!S.use[b.id] || !(S.boosters[b.id] > 0)) continue;
    if (b.id === 'relay' && !sq.main2) continue; // 교대 기사가 없으면 깃발을 소모하지 않는다
    boosters[b.id] = true;
    S.boosters[b.id]--;
  }
  S.stats.runs++;
  commit();
  startSession({
    mode, stage, runners, boosters,
    support: sq.support ? runnerOf(S, sq.support) : null,
    pet: sq.pet ? petOf(S, sq.pet) : null,
    firstRun: S.stats.runs <= 1, // 첫 질주엔 터치 구역 안내선
    onSound: (v) => { S.settings.sound = v; commit(); },
  }, (res) => settle(res));
}

function give(r) {
  S.coins += r.coins || 0;
  for (const m in r.mats) S.mats[m] += r.mats[m];
}

function settle(res) {
  const out = { res, firstClear: false, reward: null, unlock: null, unlockDup: null, milestones: [], newBest: false, outro: null, nextStage: null };
  S.coins += res.coins;
  S.stats.coins += res.coins;
  for (const m in res.mats) S.mats[m] += res.mats[m];

  if (res.mode === 'story') {
    const st = STAGE[res.stageId];
    const prev = S.story.stars[st.id] || 0;
    if (res.cleared) {
      if (!prev) {
        out.firstClear = true;
        out.reward = st.reward;
        give(st.reward);
        const u = st.reward.unlock;
        if (u) {
          if (grant(S, 'knight', u)) out.unlock = u;
          else { out.unlockDup = { id: u, mats: DUP_REWARD.knight[KNIGHT[u].tier] }; give(out.unlockDup); } // 이미 보유 → 재료로 환원
        }
        if (st.boss) out.outro = CHAPTERS[st.ch - 1].outro;
      }
      S.story.stars[st.id] = Math.max(prev, res.stars);
      // 챕터 별 마일스톤
      const total = [1, 2, 3, 4].reduce((a, n) => a + (S.story.stars[`${st.ch}-${n}`] || 0), 0);
      const ms = S.milestones;
      while ((ms.ch[st.ch] || 0) < STAR_REWARDS.length && STAR_REWARDS[ms.ch[st.ch] || 0].stars <= total) {
        const r = STAR_REWARDS[ms.ch[st.ch] || 0];
        give(r); out.milestones.push({ label: `${CHAPTERS[st.ch - 1].name} ★${r.stars}`, r });
        ms.ch[st.ch] = (ms.ch[st.ch] || 0) + 1;
      }
      const idx = STAGES.indexOf(st);
      out.nextStage = STAGES[idx + 1]?.id || null;
    }
  } else {
    const e = S.endless;
    if (res.score > e.best) { e.best = res.score; out.newBest = true; }
    e.bestDist = Math.max(e.bestDist, res.distM);
    const ms = S.milestones;
    while (ms.endless < ENDLESS_MILESTONES.length && ENDLESS_MILESTONES[ms.endless].m <= res.distM) {
      const r = ENDLESS_MILESTONES[ms.endless++];
      give(r); out.milestones.push({ label: `원정 ${r.m.toLocaleString('en-US')} M 돌파`, r });
    }
    e.top.push({ score: res.score, dist: res.distM, knight: S.squad.main1, date: new Date().toLocaleDateString('sv-SE') });
    e.top.sort((a, b) => b.score - a.score);
    e.top.length = Math.min(e.top.length, 10);
  }
  commit();
  go('result', out);
}
