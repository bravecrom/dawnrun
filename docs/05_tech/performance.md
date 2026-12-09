# 05 · 성능 최적화

> 목적: 저사양 모바일에서도 60fps · 상태: 적용됨

## 적용한 기법
| 기법 | 위치 | 효과 |
|---|---|---|
| 고정 타임스텝 1/120초 + 최대 12스텝/프레임 | `core/loop.js` | 주사율 무관 동일 판정, 지연 폭주 방지 |
| 오브젝트 풀 + 제자리 압축 sweep | `core/pool.js` | 질주 중 할당 0 → GC 끊김 없음 |
| 스프라이트 사전 렌더 캐시 | `game/art.js › sprite()` | 매 프레임 path 그리기 대신 `drawImage` 1회 |
| 배경 3겹 타일(1024px) 패럴랙스 | `art.js › drawLayers` | 레이어당 drawImage 1~2회 |
| 하늘 그라데이션 객체 캐시 | `art.js › drawSky` | 프레임마다 gradient 생성 안 함 |
| 캔버스 해상도 상한 (DPR ≤ 2, 높이 ≤ 1080px) | `game/session.js` | 고해상도 폰의 채움률(fill-rate) 폭증 방지 |
| `getContext('2d', { alpha: false })` | `session.js` | 합성 비용 절감 |
| HUD 문자열 캐시 | `run.js › drawHud` | 점수·거리·체력·금화·룬%가 바뀔 때만 문자열 생성, 효과 알약은 고정 Float32Array |
| 지면 구간도 풀(`segs`) | `run.js › pit()` | 구덩이마다 객체 생성·`shift()` 없음 |
| 성문·결승 깃발 스프라이트 캐시 | `art.js › gateSprite/finishSprite` | 성문 1개당 fillRect ~25회 → drawImage 1회 |
| 스프라이트 래스터 배율 0.05 양자화 | `art.js › setScale` | 모바일 주소창 출몰 같은 미세 리사이즈에 캐시 전체 재생성 안 함 |
| 화면 밖 엔티티 렌더 생략 · 지나간 지면/발판 회수 | `run.js` | 엔티티 수 일정 유지 |
| 탭 숨김/포커스 아웃 시 루프 정지 | `session.js` | 배터리·발열 |
| 메뉴는 DOM, 질주만 캔버스 | 구조 | 메뉴에서 캔버스 루프 0 |
| 이미지·오디오 파일 0개 | 절차적 아트 + WebAudio | 첫 로드 = JS/CSS 약 100KB + 웹폰트 |

## 측정 (2026-12-09, 데스크톱 Chrome)
- 시뮬레이션 1스텝: **0.02ms** · 실측 **121fps** (p95 프레임 9.3ms)
- v0.1.1 (타격 정지·보스 창·비네트·파티클 추가 후) 1-4 보스: **120fps**, p95 9.0ms, 파티클 풀 320 고정(증설 없음)

## 밸런스 시뮬레이션 (헤드리스)
`Run` 은 렌더 없이 `step()` 만 돌릴 수 있다 → **`node tools/sim.mjs`** (사용법은 파일 머리말). 20스테이지 × 3판이 수십 초.
지형 공정성은 **`node tools/verify.mjs`** — 전 패턴 × 속도 4종을 실제 물리로 타이밍 전수 검사(수 초).
브라우저에서는 URL 에 `?debug` 를 붙이면 질주 중 `window.__run` 이 노출된다. 측정 결과는 `02_systems/economy.md` 에 기록.

## 성능 예산 (새 기능 추가 시)
- 질주 중 `new`/배열 리터럴/클로저 생성 금지 (풀 사용)
- 새 스프라이트는 `sprite(key, w, h, draw)` 로 캐시
- 프레임당 `fillText` 20회 이하
