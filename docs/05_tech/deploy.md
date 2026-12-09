# 05 · 배포 (GitHub Pages)

> 목적: URL 하나로 누구나 플레이 · 상태: 워크플로 준비됨 · 코드: `.github/workflows/pages.yml`

## 최초 1회
1. GitHub 에 저장소 생성 후 push (`main` 브랜치)
2. 저장소 **Settings → Pages → Build and deployment → Source: GitHub Actions**
3. push 할 때마다 자동 배포 → `https://<계정>.github.io/<저장소>/`

## 로컬 실행
ES Modules 는 `file://` 로 열면 동작하지 않으므로 로컬 서버가 필요하다.
```bash
python3 -m http.server 8137
```
→ http://localhost:8137

## 캐시 주의
GitHub Pages 는 파일을 약 10분 캐시한다. 모듈을 파일별로 받는 구조라, 그대로 두면 배포 직후 **옛 모듈과 새 모듈이 섞여**
(없는 export 를 import) 빈 화면이 날 수 있다. 그래서 워크플로의 `Cache-bust module URLs` 단계가 배포본의 모든 상대 import 와
`index.html` 의 CSS·진입 스크립트 URL 에 `?v=<커밋 해시 8자>` 를 붙인다. 저장소의 소스는 바꾸지 않는다(로컬 실행은 그대로).
- 새 import 는 `from './x.js'` 처럼 **상대 경로·한 줄**로 쓸 것 (변환 정규식이 그 형태만 잡는다).
- 그래도 index.html 자체가 캐시돼 있으면 최대 10분간 이전 버전(일관된 세트)이 보인다 → 강력 새로고침(Cmd+Shift+R).
