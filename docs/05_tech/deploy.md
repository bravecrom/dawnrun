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
GitHub Pages 는 약 10분 캐시. 배포 직후 변경이 안 보이면 강력 새로고침(Cmd+Shift+R).
