# Lookback iOS 출시 준비

앱 표시 이름은 **Lookback**, 기본 Bundle ID는 `app.lookback.calendar`, 버전은 `1.0.0`입니다. 저장소 이름과 웹 주소 `so-far.pages.dev`는 기존 링크와 기록 호환성을 위해 유지합니다. 현재 앱 타깃은 `ios/`이며 `native/ios/`의 이전 SwiftUI 실험을 제출하지 않습니다.

## 준비된 구성

- 웹 서버 주소를 실행하는 대신 최신 웹 화면과 자산을 앱 안에 번들합니다. 앱 시작에 웹 서버가 필요하지 않습니다.
- PhotoKit 날짜별 선택과 원본 파일 가져오기, iOS 공유 시트, 햅틱을 사용합니다. 제한된 사진 접근과 거부 상태를 지원합니다.
- iPhone 영상은 AVFoundation으로 인코딩합니다. 브라우저의 영상 인코더 지원 여부에 의존하지 않습니다. 사진 원본은 변경하지 않으며 MP4는 압축 영상입니다.
- 시작 화면·아이콘·홈 화면 이름은 Lookback입니다. 앱 내 문의와 개인정보 링크를 제공합니다.
- GitHub Actions `Lookback iOS`가 Xcode 26 이상에서 실제 시뮬레이터 테스트와 서명 없는 Release 아카이브를 만듭니다. 실패한 실행은 통과한 검증이 아닙니다.

## Apple 계정이 필요한 단계

사용자는 아직 Apple Developer Program에 가입하지 않았습니다. 아래 단계는 본인 계정으로 진행해야 합니다. 인증서·비밀번호·개인 키를 채팅이나 Git에 올리지 마세요.

1. [Apple Developer Program](https://developer.apple.com/programs/enroll/)에 가입하고 본인 확인과 약관 동의를 마칩니다. 지역별 가입비는 Apple 화면에서 확인합니다.
2. [App Store Connect](https://appstoreconnect.apple.com/)에서 계약 상태를 확인합니다. Developer 계정의 Certificates, Identifiers & Profiles에서 실제 사용할 Bundle ID를 등록합니다. `app.lookback.calendar`를 등록할 수 없다면 고유한 ID를 정한 뒤 Capacitor 설정과 Xcode 설정을 함께 변경합니다.
3. App Store Connect의 앱 → 새 앱에서 플랫폼 iOS, 이름 Lookback, 기본 언어 한국어, 등록한 Bundle ID를 선택합니다. 앱 이름의 사용 가능 여부는 이 단계에서 확인합니다.
4. Mac에 Node.js 24와 Xcode 26 이상을 설치하고 저장소를 받습니다. `npm ci`, `npm run ios`를 실행합니다.
5. Xcode → App 타깃 → Signing & Capabilities에서 유료 개발자 **Team**을 선택하고 자동 서명을 켭니다. 최소 iOS는 17.0입니다. 일반 iOS 기기를 대상으로 Product → Archive를 실행합니다.
6. Organizer에서 Validate App을 수행한 뒤 Distribute App → App Store Connect로 업로드합니다. GitHub의 unsigned archive ZIP은 아이폰 설치 파일이나 TestFlight 링크가 아닙니다.
7. TestFlight에서 빌드 처리가 끝나면 먼저 내부 테스트를 합니다. 친구에게 배포할 외부 테스트는 Apple의 베타 앱 심사가 필요할 수 있습니다. 공개 설치 링크는 이 단계가 끝나야 생깁니다.
8. 실제 기기 체크리스트를 완료하고 최종 화면 캡처·메타데이터를 App Store Connect에 입력한 뒤 심사에 제출합니다. 자동으로 심사 제출하거나 출시하지 않습니다.

아이폰만으로 개발자 가입과 App Store Connect 일부 관리는 할 수 있지만, 현재 프로젝트의 서명·아카이브에는 Mac/Xcode 또는 별도 구성한 macOS 빌드 환경이 필요합니다.

## App Store 입력 초안

| 항목 | 값 |
|---|---|
| 이름 | Lookback |
| 부제 | 사진으로 남기는 나만의 한 달 |
| 기본 카테고리 | 사진 및 비디오 |
| 버전 | 1.0.0 |
| 지원 URL | https://so-far.pages.dev/support.html |
| 개인정보 처리방침 | https://so-far.pages.dev/privacy.html |
| 지원 이메일 | yongju5138@gmail.com |
| 로그인 | 없음 |
| 광고·추적 | 없음 |

설명 초안:

> 사진으로 한 달을 돌아보세요. Lookback은 좋아하는 사진을 달력에 담아 한 장의 이미지와 영상으로 남기는 앱입니다.
>
> 날짜별로 모인 사진을 고르고, 사진을 끌어 원하는 날로 옮겨보세요. 배경과 사진의 위치는 손으로 맞추고, 완성한 달력은 사진이나 영상으로 저장해 공유할 수 있어요.
>
> 사진과 달력은 기기에 보관합니다. 별도의 계정이나 사진 업로드 없이 사용할 수 있어요. 중요한 기록은 설정에서 백업하세요.

심사 메모 초안: 회원가입이 필요하지 않습니다. 첫 안내를 완료하고 달력을 누르면 사진 접근 안내가 나옵니다. 사진 접근은 전체/제한/거부를 지원하며 제한된 접근에서는 사용자가 허용한 사진만 표시합니다. 달력은 기기에 저장되고 공유는 사용자가 iOS 공유 메뉴에서 직접 실행합니다. 실제 테스트 과정과 기능에 맞게 제출 전 다시 확인합니다.

App Privacy는 현재 구현대로 앱 운영자가 데이터를 수집하지 않는지 확인한 뒤 응답합니다. 사용자 사진을 저장·전송하는 기능이나 분석 SDK를 추가하면 개인정보 문서와 응답을 다시 검토해야 합니다. 연령 등급·콘텐츠 권리·배포 국가·저작권 명의는 계정 소유자가 실제 정보로 입력합니다.

## 실제 기기 출시 전 체크리스트

- 전체/제한/거부 권한, 권한 변경 후 복귀, iCloud 원본 다운로드, HEIC·회전·야간 날짜 경계.
- 원본 사진 편집·핀치·달력 날짜 이동·자동 배치·실행 취소와 앱 재시작 후 보존.
- 사진·영상의 실제 사진 앱 저장 및 공유, 여러 장·빈 달력·취소·백그라운드 복귀, 저메모리 기기.
- 세로/가로 달력의 글자 선명도, 작은 iPhone과 iPad의 화면·공유 팝오버, VoiceOver와 줄어든 움직임.
- 웹 백업을 앱에 복원하고 원본·날짜·크롭·기존 저장 달력이 보존되는지 확인.
- 원래 앱 삭제 시 로컬 기록이 사라진다는 안내와 백업 절차 확인.
- 실제 지원/개인정보 URL이 공개 운영 배포에서 열리는지 확인.

출시용 스크린샷은 최종 서명 빌드에서 개인 사진 대신 허가된 예시 사진으로 촬영합니다. 시뮬레이터·모의 브라우저 테스트는 실제 iPhone 저장·공유 검증을 대신하지 않습니다.

## GitHub에서 서명 빌드하기 (개발자 가입 후)

Mac을 직접 사용하지 않는 경우를 위해 `Lookback signed release` 수동 워크플로도 준비했습니다. **아직 인증서가 없어 서명·IPA 내보내기·업로드는 실제 검증하지 않았습니다.** Apple Developer 계정 준비 후 처음 한 번 확인해야 합니다.

GitHub 저장소 Settings → Secrets and variables → Actions에 다음 값을 등록합니다. 값을 채팅이나 코드에 붙여 넣지 않습니다.

| Secret | 내용 |
|---|---|
| `APPLE_TEAM_ID` | 유료 개발자 Team의 10자리 ID |
| `IOS_DISTRIBUTION_P12_BASE64` | 개인 키를 포함한 Apple Distribution 인증서 .p12의 Base64 |
| `IOS_DISTRIBUTION_P12_PASSWORD` | 위 .p12의 내보내기 비밀번호 |
| `IOS_APP_STORE_PROFILE_BASE64` | Lookback Bundle ID의 App Store 배포 프로파일 .mobileprovision의 Base64 |
| `APP_STORE_CONNECT_KEY_ID` | TestFlight 업로드 시 필요한 App Store Connect API Key ID |
| `APP_STORE_CONNECT_ISSUER_ID` | 위 API 키의 Issuer ID |
| `APP_STORE_CONNECT_PRIVATE_KEY` | 위 API 키의 .p8 파일 원문 |

인증서에는 개인 키가 포함돼야 합니다. `.cer` 파일만으로는 서명할 수 없습니다. API 키는 업로드에 필요한 권한만 부여합니다. 계정 소유자의 개발자 가입·약관 동의·Bundle ID/앱 등록은 자동화할 수 없습니다.

Actions → Lookback signed release → Run workflow에서 검증한 브랜치를 선택하고 이전에 쓰지 않은 양의 빌드 번호를 입력합니다. 기본값은 **TestFlight 업로드 안 함**입니다. 시뮬레이터 테스트와 unsigned archive를 먼저 통과한 뒤 임시 키체인으로 서명하고 App Store용 IPA를 만듭니다. 선택한 경우에만 TestFlight용 업로드를 수행하며 앱 심사 제출·공개 출시는 하지 않습니다. 완료 또는 실패 시 임시 인증서·개인 키·프로파일을 정리합니다.

성공한 실행의 IPA는 App Store 배포용이며 링크를 눌러 아무 아이폰에나 설치하는 파일이 아닙니다. 친구 설치는 TestFlight에서 외부 테스트를 설정한 후 Apple이 제공하는 초대 링크를 사용합니다.
