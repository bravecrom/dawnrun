# 05 · 아키텍처

> 목적: 코드 구조와 책임 분리 · 상태: 구현됨

## 원칙
- **빌드 도구 없음.** 순수 ES Modules + Canvas 2D + DOM. `index.html` 을 정적 호스팅하면 끝 (GitHub Pages).
- **데이터 주도.** 콘텐츠(기사·펫·스테이지·대사·수치)는 `src/data/` 에만. 로직은 데이터를 읽기만 한다.
- **질주 엔진은 DOM 을 모른다.** `Run` 은 `jump()/slide()` 입력과 `ctx` 만 받는다 → 헤드리스 시뮬레이션(밸런스 봇) 가능.

## 폴더
```
index.html               진입점 (폰트·CSS·main.js)
styles/main.css          디자인 토큰 + 모든 UI 스타일
src/
  main.js                부트: 화면 등록 → 일일 보상 → 프롤로그/홈
  state.js               세이브 상태 S + commit()
  core/                  게임과 무관한 범용 도구
    loop.js              고정 타임스텝 루프 (1/120s)
    pool.js              오브젝트 풀 (GC 0)
    rng.js               시드 난수
    storage.js           localStorage 세이브 + 마이그레이션
    audio.js             WebAudio 합성 효과음
  data/                  ★ 콘텐츠 & 밸런스 (기획자가 가장 자주 여는 곳)
    balance.js           모든 수치
    knights.js pets.js   로스터
    stages.js story.js   챕터·스테이지·대사
    items.js palette.js  보급품·재료 / 색·바이옴
  game/                  질주(인게임)
    run.js               시뮬레이션 + 렌더 + HUD
    session.js           캔버스 크기·입력·일시정지 (DOM 접착)
    patterns.js          레벨 패턴
    skills.js            효과 레지스트리 (특성·능력 공용)
    art.js               절차적 스프라이트 + 캐시
  systems/               메타 시스템 (순수 로직)
    progression.js       능력치·강화·보유
    gacha.js             소환
    play.js              출전 → 질주 → 정산
  ui/
    router.js dom.js     화면 전환 · 공용 컴포넌트(카드·모달·토스트)
    screens/*.js         화면 1개 = 파일 1개
docs/                    기획 문서
```

## 의존 방향
`data` ← `core` ← `game` ← `systems` ← `ui` (오른쪽이 왼쪽을 import). 역방향 import 금지.
예외: `systems/play.js` 는 흐름 제어를 위해 `ui/router` 를 사용.

## 세이브 스키마
`storage.js › defaultSave()` 가 원본. 필드 추가 시 기본값만 넣으면 `migrate()` 가 기존 세이브를 자동 보완.
스키마를 깨는 변경 시 `VERSION` 을 올리고 `migrate()` 에 변환 코드 추가.
