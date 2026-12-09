# DAWNRUN — 작업 가이드

중세 기사 횡스크롤 러너 웹 게임. 빌드 없는 ES Modules + Canvas 2D, GitHub Pages 배포.

## 먼저 볼 것
- 문서 지도: `docs/README.md` (기획 = docs, 수치 = `src/data/balance.js`)
- 디자인 규칙: `docs/04_design/design-principles.md` (틴크처 대비 규칙, 방패 모티프)
- 콘텐츠 추가: `docs/05_tech/adding-content.md`

## 규칙
- 콘텐츠·수치는 `src/data/` 에만. 문서에 숫자를 중복 기록하지 말고 키 경로를 적는다.
- 질주 루프(`src/game/run.js`) 안에서 객체/배열/클로저 생성 금지 — `Pool` 사용. 새 그림은 `art.js › sprite()` 캐시.
- 의존 방향: data ← core ← game ← systems ← ui.
- 세이브 필드 추가 시 `core/storage.js › defaultSave()` 에 기본값.
- 변경 후 `docs/06_live/changelog.md` 에 한 줄.

## 실행 · 검증
- `python3 -m http.server 8137` → http://localhost:8137 (`?debug` 를 붙이면 `window.__run` 노출)
- 밸런스 변경 시 헤드리스 봇 시뮬레이션(`node tools/sim.mjs story 0`)으로 클리어율·금화를 측정해 `docs/02_systems/economy.md` 갱신.
- 지형 패턴·물리 변경 시 `node tools/verify.mjs` 위반 0건 (1단 점프로 사람이 통과 가능한지 검사).
