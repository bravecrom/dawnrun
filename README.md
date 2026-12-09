# DAWNRUN · 새벽 기사단

> **안개보다 빠르게.** 부서진 태양검의 조각을 찾아 달리는 중세 기사 횡스크롤 러닝 게임.
> PC(키보드)와 모바일(터치) 브라우저에서 설치 없이 플레이.

## 플레이
- 배포 URL: `https://<github-계정>.github.io/<저장소>/` (배포 후 갱신)
- 로컬: `python3 -m http.server 8137` → http://localhost:8137

| | PC | 모바일 |
|---|---|---|
| 점프 (2단 가능) | Space / ↑ | 화면 왼쪽 탭 |
| 슬라이드 | ↓ / Shift 누르기 | 화면 오른쪽 누르기 |
| 일시정지 | Esc | 우상단 버튼 |

## 주요 기능
- **이야기** 5챕터 20스테이지 + 컷신, 별 3개 도전
- **끝없는 원정** 기록 갱신 모드 (지역 순환, 가속)
- **기사 13 · 펫 8**, S/A/B/C 등급 — 모든 기사는 *주행 특성* 과 *후원 특성* 을 함께 가짐
- **편성**: 선봉 · 교대(교대의 깃발 사용 시) · 후원 · 펫
- **소환** (금화 전용, 천장 50회) · **강화** +10 (각성 I/II) · **상점** (소환/보급품/시장)
- 이미지·사운드 파일 0개 — 모든 아트는 기하 도형으로 절차 생성, 효과음은 WebAudio 합성

## 프로젝트 구조
```
index.html · styles/ · src/{core,data,game,systems,ui} · docs/
```
- 콘텐츠·수치는 전부 `src/data/` — 기사 추가는 [docs/05_tech/adding-content.md](docs/05_tech/adding-content.md)
- 기획 문서 지도: [docs/README.md](docs/README.md)

## 기술
빌드 도구 없음(ES Modules) · Canvas 2D · 고정 타임스텝 · 오브젝트 풀 · 스프라이트 캐시 · localStorage 세이브
