# Lookback (구 So Far)

> 2026-12-15 앱 이름을 Lookback으로 바꿨습니다. 기존 기록을 지키기 위해 주소(so-far.pages.dev), 기기 저장소 이름(`so-far-monthly`), 백업 형식(`sofar-backup`), 저장소 이름은 그대로 둡니다.

사진으로 한 달의 기억을 만드는 캘린더 앱입니다. 이 저장소에는 현재 배포 중인 웹앱 소스, 사용자가 제공한 리디자인 명세, 별도로 준비한 iOS 소스가 들어 있습니다.

**사용 중인 앱:** https://so-far.pages.dev/

2026-12-13: 월별 기본 풍경 12종과 부드러운 달 전환을 추가했습니다. 새 달력에 적용되며 기존 배경은 유지합니다. 제공한 리디자인 v1도 앱에 반영했습니다. [변경 및 검증 보고서](docs/REDESIGN_V1_REPORT.md)를 확인하세요.

## 실행하기

Node.js 20 이상과 Python 3을 준비합니다.

```bash
npm ci
npm test
npm run build
python3 -m http.server 3001 --directory dist
```

브라우저에서 http://localhost:3001 을 엽니다. 소스를 수정하면 `npm run build`를 다시 실행합니다. 설치한 웹앱 캐시가 남을 수 있으므로 UI 수정 시 `src/sw.js`의 캐시 버전도 갱신합니다.

## Claude에서 편집하기

1. Claude의 GitHub 연결 또는 Claude Code에 이 저장소 접근 권한을 허용합니다.
2. [CLAUDE.md](CLAUDE.md)를 먼저 읽고 작업합니다.
3. 리디자인 작업은 [사용자가 제공한 HTML 명세](docs/design/so-far-redesign-v1.html)를 기준으로 검토합니다. HTML은 원본 그대로 보관하고 실제 구현은 기존 앱의 이벤트·렌더러 구조에 맞췄습니다.
4. 수정 후 빌드와 관련 테스트를 실행하고, 브랜치/PR 또는 커밋으로 변경을 공유합니다.

Claude 웹의 GitHub 연결은 코드 참고만 지원할 수 있습니다. 실제 커밋·푸시는 저장소 쓰기 권한이 있는 Claude Code 또는 코드 작업 환경에서 진행합니다.

## 배포

GitHub Actions가 푸시마다 테스트·빌드하고, Cloudflare 비밀값이 등록돼 있으면 Cloudflare Pages에 배포합니다. `main`은 운영 주소, 다른 브랜치는 미리보기 주소로 올라갑니다. 처음 한 번 설정하는 방법과 기존 데이터 옮기기는 [docs/DEPLOY.md](docs/DEPLOY.md)를 보세요.

기존 ChatGPT 호스팅 주소(`so-far-monthly.yongju5138.chatgpt.site`)는 이 저장소와 연결되어 있지 않아 자동으로 바뀌지 않습니다. 저장소에는 배포용 토큰이나 계정 정보를 넣지 않습니다.

## 구조

| 경로 | 용도 |
| --- | --- |
| `src/app.js`, `src/app.css` | 실제 웹앱 UI·화면 이동·편집·저장 흐름 |
| `src/core.js` | 달력 배치, 날짜 이동, 사진 프레이밍 로직 |
| `src/render.js`, `src/video.js` | 캘린더 이미지·H.264 MP4 렌더링 |
| `src/storage.js` | 기기 내부 IndexedDB·백업·복원 |
| `src/photoViewer.js` | 원본 사진 크게 보기·확대·이동 |
| `src/photoGuide.js`, `src/onboarding.js` | 사진 선택 안내·첫 실행 소개 |
| `src/assets/` | 글꼴·기본 배경·예시 이미지·라이선스 |
| `src/design-review/` | 과거 디자인 검토용 예시 프로토타입. 실제 보관함과 분리 |
| `docs/design/so-far-redesign-v1.html` | 이번에 첨부한 원본 리디자인 명세 |
| `tests/` | 날짜·메타데이터·브라우저·출력 파일 검증 |
| `ios/`, `native/lookback-photos/` | 아이폰 앱(Capacitor 셸 + PhotoKit 날짜별 사진 고르기). 설치: `docs/IOS_APP.md` |
| `native/ios/` | 이전 SwiftUI 실험 소스. 현재 앱과 별개 |
| `.github/workflows/deploy.yml` | 테스트·빌드·Cloudflare Pages 배포 |
| `docs/DEPLOY.md` | 배포 설정·데이터 이전·되돌리기 |
| `VERIFICATION.md` | 실행한 검증과 미검증 사항 |
| `UX-FLOW-REVIEW.md` | 사용성 검토와 개선 기록 |
| `docs/SOURCE_SNAPSHOT.json` | 업로드한 앱 소스 기준 커밋·첨부 원본 해시 |
| `docs/DEVELOPMENT_HISTORY.md` | 기존 개발 기록 |

## 검증

`npm test`는 Node 기반 테스트입니다. 브라우저 테스트는 별도 Playwright/Chromium 환경이 필요합니다. 일부 출력 테스트는 ffmpeg와 ffprobe도 사용합니다.

```bash
npm install --no-save --package-lock=false playwright
node tests/save-dock.cjs
node tests/photo-viewer.cjs
```

위 브라우저 스크립트는 현재 `http://127.0.0.1:3001` 서버와 `/usr/bin/chromium`을 사용하므로 환경에 맞춰 준비해야 합니다. 예전 UI의 선택자가 남은 과거 검증 스크립트는 `VERIFICATION.md`에서 구분합니다.

현재 웹앱의 기능에는 사진 자동/직접 배치, 날짜별 드래그, 사진 편집·확대, 사진 배경 위치·밝기, 하단 독의 사진/영상 저장과 설정 팝업이 포함됩니다. 실제 iPhone Safari 공유·PhotoKit·App Store 출시 검증은 완료하지 않았습니다.

## 데이터와 자산

선택한 사진과 달력은 브라우저의 IndexedDB에 저장됩니다. 이 저장소는 사용자 사진·개인 달력 데이터·인증 정보를 포함하지 않습니다. 자동 계정 동기화나 공유 사진 데이터베이스는 없습니다.

예시 사진의 출처는 `src/design-review/assets/ASSETS.md`를 참조하세요. 예시를 실제 사용자 보관함으로 표시하지 않습니다. 글꼴과 의존성의 라이선스를 유지하고, 별도 라이선스를 확인하지 않은 참고 이미지를 App Store 홍보 이미지로 사용하지 않습니다.

## 리디자인 브라우저 검증

Playwright와 Chromium, 출력 검증용 ffmpeg/ffprobe가 설치된 환경에서 빌드와 로컬 서버를 먼저 실행합니다.

```bash
node tests/redesign-v1.cjs
node tests/redesign-output.cjs
```

`BASE_URL`(기본 localhost:3001)과 `CHROMIUM_PATH`를 지정할 수 있습니다. 기존 브라우저 테스트 중 이전 온보딩·저장 시트 선택자를 쓰는 파일은 과거 흐름용입니다. 현재 UI 검증은 위 두 파일이 기준이며 실제 아이폰 Safari 검증을 대체하지 않습니다.

## 현재 편집 흐름 검증 (2026-12-13)

```bash
node tests/simple-editor.cjs
node tests/redesign-v1.cjs
node tests/redesign-output.cjs
node tests/continuous-carousel.cjs
```

`simple-editor.cjs`는 기본 제공 예시만 별도의 브라우저 DB에 넣어 제스처·직접 편집·가이드·취소·출력을 확인합니다. `REVIEW_DIR`로 캡처 경로를 지정할 수 있습니다. 이전 `photo-viewer.cjs`, `control-reference.cjs` 등의 일부 화면 선택자는 과거의 중간 사진 보기·닫을 수 있는 도구 안내 흐름용입니다. 현재는 사진 탭→바로 편집, 달력 아래 상시 제스처 안내, 사진 선택 전 월별 보기 가이드가 기준입니다.
