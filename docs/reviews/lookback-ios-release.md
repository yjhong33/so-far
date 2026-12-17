# Lookback iOS 출시 준비 검토

## 요청과 변경 위치 — 1차 검토

| 요청 | 적용 위치 | 검증 |
|---|---|---|
| 앱 이름 Lookback 확인 | `capacitor.config.json`, iOS Info.plist·시작 화면·아이콘, 웹 제목·설치 manifest | 표시 이름 Lookback, Bundle ID app.lookback.calendar. 저장소·도메인·기존 DB 키는 호환성을 위해 유지 |
| 기존 웹을 출시 가능한 앱으로 준비 | 기존 `ios/` Capacitor 앱에 최신 화면 번들, `prepare-assets.mjs` | 원격 server.url 없음. 개발 시안·테스트 전용 JS가 Release 자산에 들어가지 않게 검사 |
| 사진 원본 보존 | PhotoKit `original` → `originalPhoto` → 기존 asset 저장 | 브라우저 연결 모의 테스트에서 파일 바이트 일치. 실제 PhotoKit은 아래 Xcode 결과 참조 |
| 안정적인 앱 영상 저장 | `LookbackMovie.swift`, `nativeVideo.js` | 공유 렌더러의 원본 사진 타일·좌표·전환 간격을 사용. 고해상도 H.264, 미지원 시 해상도 대체. 취소·백그라운드 중단 처리 |
| 사용자 제공 문의 주소 | `src/legal/`, 설정, 출시 안내 | yongju5138@gmail.com. 개인정보·도움말을 번들하고 웹에 배포 |
| 배포 준비 | `ios.yml`, `scripts/ios/verify.sh`, `APP_STORE_RELEASE.md` | Xcode 26+ 시뮬레이터 테스트와 서명 없는 Release 아카이브. 개발자 가입·서명·실기기/TestFlight는 별도 |

최신 main의 Lookback 이름·PhotoKit 날짜별 선택·영상 속도를 보존했다. 이전 SwiftUI 실험 폴더 `native/ios/`를 실제 앱으로 혼동하지 않는다. 기존 IndexedDB와 백업 schema는 변경하지 않았다.

로컬 검증: 단위 테스트 44/44, `npm run build`, `npm run ios:sync`, `git diff --check` 통과. `native-release.cjs`는 실제 원본 렌더링과 네이티브 연결 모의 객체를 사용해 PNG 타일 재합성 픽셀·정확한 프레임 수·취소 정리·원본 파일 바이트·지원 링크를 검증했다. `video-fallback.cjs`의 iPhone 해상도 선택·인코더 크기 재시도·MediaRecorder 대체·네이티브 청크 공유 경로, `day-picker.cjs`의 390×844/320×568·권한 거부·스와이프·웹 파일 선택도 통과했다. 이 브라우저 검증은 실제 iOS 검증을 대신하지 않는다.

## 실제 화면 — 2차 검토

1차 검토 후 Chromium에서 Lookback 홈, 앱 연결 모의 설정 화면 1/2·2/2, 개인정보·도움말을 캡처해 직접 확인했다. 설정 링크를 기존 페이지 나누기 안에 배치하고 작은 화면에서 한 줄 메뉴와 연락처에 접근할 수 있음을 확인했다. 캡처 시 화면 전환이 끝나기 전 흐려 보이던 테스트 타이밍을 고쳐 안정된 화면으로 재검토했다. 지원 제목이 이전 페이지에 홀로 남는 문제도 발견해 각 설정의 제목·메뉴·설명을 한 묶음으로 만들었다. 393×700과 320×568에서 두 페이지가 모두 화면 안에 맞고 문의 메뉴에 도달함을 실제 캡처로 다시 확인했다. 이 작업에서 기존 홈 구도나 사진 편집 UI를 다시 디자인하지 않았다.

캡처는 작업 환경의 `/workspace/artifacts/ios-release-web/`에 있다. 개인 사진 대신 번들 QA 자료를 사용했고 산출물·개인 정보는 Git에 커밋하지 않았다.

실제 시뮬레이터 화면은 CI가 생성하도록 구성했다. 현재 환경의 artifact 다운로드 호스트 허용 요청은 승인되지 않았다. 해당 제한을 우회하지 않으며, 다운로드하지 못한 네이티브 화면을 직접 시각 검토했다고 표시하지 않는다.

## 네이티브 검증 상태

[PR #46의 Checks](https://github.com/yjhong33/so-far/pull/46/checks)에서 검증한 커밋과 실제 성공 여부를 확인한다. 실패·취소·대기 실행은 통과로 세지 않는다. macOS 15/Xcode 26.3 검증 실행 50100734905에서 iPhone Release archive 생성과 Lookback 이름·Bundle ID·내장 문서 audit가 성공했다. 이후의 설정 묶음·누락 효과 기본값 수정은 브라우저에서 재검증했고 전체 네이티브 실행 검증은 별도로 진행한다. 시뮬레이터 준비, 실제 사진 원본 바이트 비교, 네이티브 영상의 픽셀·프레임·취소, unsigned archive의 Lookback 이름·Bundle ID·로컬 자산·지원 문서를 각각 검사한다. signed release 워크플로는 인증서가 없어 실제 서명·IPA 내보내기·업로드를 검증하지 않았다. 테스트가 실패해도 진단용 unsigned archive를 생성할 수 있지만 그 경우 CI 전체는 실패로 남는다.

## 남은 출시 단계

Apple Developer Program 미가입 상태다. 실제 개발자 서명, App Store Connect 등록, 실기기의 HEIC/iCloud·제한 권한·저장/공유·백업 이동, TestFlight 배포 및 최종 심사는 아직 완료하지 않았다. 서명 없는 archive나 시뮬레이터 ZIP을 아이폰 설치 링크로 제공하지 않는다. 공개 App Store 이름의 사용 가능 여부도 계정 등록 후 확인해야 한다.
