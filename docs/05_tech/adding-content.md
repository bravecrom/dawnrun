# 05 · 콘텐츠 추가 가이드

> 목적: 코드 지식 최소로 콘텐츠를 늘리는 방법 · 상태: 확정

## 새 기사 추가 (5분)
1. `_templates/knight.md` 를 복사해 기획 의도를 적는다 (선택, 서사가 길 때).
2. `src/data/knights.js` 의 `KNIGHTS` 배열에 객체 추가:
   ```js
   { id: 'rowan', name: '로완', title: '성벽의 석궁수', tier: 'B', colors: ['tenne', 'sable'], charge: 'tower', source: 'market',
     main: { type: 'magnetPulse', cd: 9, dur: 3 },
     support: { type: 'itemDur', v: 0.1 },
     lore: '…' },
   ```
   - `colors`: `palette.js › T` 의 키 / `charge`: `art.js › drawCharge` 의 도형
   - `look`: 도트 초상화 — `{ skin, hair, fringe, hc, eye, face, mouth, acc }` (선택지는 `knights.js` 머리말, 그리기는 `pixel.js`). 없으면 기본 얼굴
   - `type`: `skills.js › EFFECTS` 의 키
3. `docs/03_content/knights.md` 표에 한 줄 추가. 끝. (도감·소환·시장·편성에 자동 반영)

## 새 효과(특성) 추가
`src/game/skills.js › EFFECTS` 에 추가:
```js
fastStart: { text: (p) => `출발 ${p.dur}초 무적`, fire: … , passive: (m, p, w) => { … } },
```
- `passive` 는 `baseMods()` 의 필드를 바꾸고, `fire` 는 `run` 의 스킬 API(`setShield`, `startCharge`, `heal`, `magnet`, `burn`, `addBlock`, `goldTouch`, `coinLine`)를 호출.
- 새 mods 필드가 필요하면 `baseMods()` 에 기본값을 넣고 `run.js` 에서 읽는다.

## 새 펫
`pets.js` 에 객체 추가. 새로운 모양이면 `art.js › paintPet` 에 `case` 추가.

## 새 챕터
1. `palette.js › BIOMES` 에 바이옴 1줄 (배경 장식 `deco` 는 기존 5종 재사용 가능)
2. `stages.js › CHAPTERS` 에 챕터 1개 (스테이지 이름 4개)
3. `story.js › SCENES` 에 `chN_intro`, `chN_outro`
→ 스테이지 수치는 공식이 자동 생성.

## 새 레벨 패턴
`patterns.js › PATTERNS` 에 `{ id, diff, len, plan, build: (b) => {...} }` 추가. 위치·길이는 **초** 단위, 빌더 API 는 파일 상단 주석.
`plan` 에 정답 경로(`['j', t]` 점프, `['s', t0, t1]` 슬라이드)를 적고 **`node tools/verify.mjs` 위반 0건**을 확인한다 (1단 점프 · 허용 폭 · 시야 · 휴식). 봇 시뮬도 이 plan 을 따른다.

## 새 보급품
`items.js › BOOSTERS` 에 추가 → `run.js › setupRunner` 에서 `o.boosters.<id>` 를 읽어 효과 적용.
