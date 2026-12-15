# Lookback 아이폰 앱 — Mac에서 내 아이폰에 설치하기

이 문서는 Lookback 웹앱을 **아이폰 앱**으로 만들어 내 아이폰에 설치하는 방법을 순서대로 설명합니다.
아이폰 앱에서는 사진 보관함을 직접 읽어서 **날짜별로 모아 보여주는 사진 고르기**를 쓸 수 있습니다(웹앱에서는 불가능).

> 현재 상태: 코드는 준비됐지만 **Xcode 빌드와 실제 아이폰 실행은 아직 아무도 해보지 않았습니다.**
> 처음 실행할 때 오류가 나올 수 있습니다. 오류 문구를 그대로 복사해서 알려 주면 고칩니다.

---

## 0. 준비물

| 준비물 | 설명 |
|---|---|
| Mac | Xcode 최신 버전이 설치되는 macOS |
| 아이폰 | iOS 16 이상, Mac과 연결할 케이블 |
| Apple ID | 평소 쓰는 Apple ID면 됩니다. 유료 개발자 등록($99)은 **필요 없습니다** |
| 시간 | 처음 한 번 약 1시간 (Xcode 다운로드가 대부분) |

---

## 1. Xcode 설치 (처음 한 번)

1. Mac의 **App Store**에서 `Xcode`를 검색해 설치합니다. 용량이 커서 오래 걸립니다.
2. 설치가 끝나면 Xcode를 한 번 실행합니다.
   - "추가 구성 요소 설치" 창이 뜨면 **Install**을 누릅니다.
   - 플랫폼 선택 창이 뜨면 **iOS**를 체크하고 다운로드합니다.
3. Xcode는 닫아도 됩니다.

## 2. Node.js 24 설치 (처음 한 번)

앱을 만드는 도구(Capacitor 9)는 Node.js 24 이상이 필요합니다.

1. https://nodejs.org 에서 **24.x LTS** 버전의 macOS 설치 파일(.pkg)을 받아 설치합니다.
2. **터미널**을 엽니다 (Spotlight에서 `터미널` 검색).
3. 아래를 입력해 버전을 확인합니다. `v24`로 시작하면 됩니다.

```bash
node -v
```

## 3. 코드 받기 (처음 한 번)

터미널에 한 줄씩 붙여 넣습니다.

```bash
cd ~/Documents
git clone https://github.com/yjhong33/so-far.git
cd so-far
```

- `git`을 처음 쓰면 "명령어 라인 개발자 도구를 설치하겠습니까?" 창이 뜹니다. **설치**를 누르고 끝나면 `git clone` 줄을 다시 실행합니다.

## 4. 앱 프로젝트 열기

`so-far` 폴더 안에서 실행합니다.

```bash
npm install
npm run ios
```

- `npm run ios`는 웹앱을 빌드하고, 아이폰 앱 프로젝트에 복사한 뒤, **Xcode를 자동으로 엽니다.**
- Xcode 왼쪽 아래나 위쪽에 "Resolving Package Graph / Fetching…"이 보이면 끝날 때까지 기다립니다 (처음 1–3분).

## 5. 서명 설정 (처음 한 번)

Xcode에서:

1. 왼쪽 파일 목록 맨 위의 파란 **App** 아이콘을 누릅니다.
2. 가운데 화면에서 **TARGETS → App**을 고르고, 위쪽 탭 **Signing & Capabilities**를 누릅니다.
3. **Automatically manage signing**이 체크되어 있는지 확인합니다.
4. **Team**에서 **Add an Account…**를 눌러 Apple ID로 로그인합니다. 로그인 후 Team을 `내 이름 (Personal Team)`으로 고릅니다.
5. **Bundle Identifier**가 `app.lookback.calendar`로 되어 있습니다.
   빨간 오류("Failed to register bundle identifier")가 나오면 다른 사람과 겹친 것이므로 `com.내영문이름.lookback`처럼 바꿉니다. 예: `com.yjhong.lookback`

## 6. 아이폰 준비 (처음 한 번)

1. 아이폰을 케이블로 Mac에 연결하고, 아이폰에 "이 컴퓨터를 신뢰하겠습니까?"가 나오면 **신뢰**를 누릅니다.
2. Xcode 위쪽 가운데의 기기 선택 메뉴에서 **내 아이폰**을 고릅니다.
3. 아이폰에서 **설정 › 개인정보 보호 및 보안 › 개발자 모드**를 켭니다. 아이폰이 재시동되고, 재시동 후 **켜기**를 한 번 더 누릅니다.
   - 메뉴에 개발자 모드가 없으면, 2번에서 Xcode가 아이폰을 인식한 뒤 다시 확인합니다.

## 7. 실행

1. Xcode 왼쪽 위의 **▶ (Run)** 버튼을 누릅니다. 아이폰 잠금은 풀어 둡니다.
2. 처음에는 아이폰에 "신뢰하지 않는 개발자" 안내가 나옵니다.
   아이폰 **설정 › 일반 › VPN 및 기기 관리**에서 내 Apple ID를 누르고 **신뢰**를 누른 뒤, Xcode에서 ▶를 다시 누릅니다.
3. 아이폰 홈 화면에 **Lookback** 앱이 생깁니다.

## 8. 날짜별 사진 고르기 사용법

1. 앱 첫 화면에서 **달력**을 누릅니다.
2. 설명 화면에서 **사진 보관함 열기** → iOS 창에서 **전체 접근 허용**을 고릅니다.
   - "제한된 접근"을 고르면 허용한 사진만 보입니다. 나중에 **사진 더 허용**이나 아이폰 설정에서 바꿀 수 있습니다.
3. 위쪽에 **완성될 달력 미리 보기**(지금 고른 비율·배경·모양 그대로)가, 아래에 **그날 찍은 사진만** 나옵니다.
   - 사진을 한 장 누르면 달력의 그 날짜 칸에 바로 들어가고 **사진이 있는 다음 날로 자동으로 넘어갑니다.**
   - 지금 고르는 날은 달력에서 테두리로, 사진이 있지만 아직 안 고른 날은 작은 점으로 표시됩니다.
   - 달력의 날짜를 누르거나 ‹ › 버튼으로 다른 날로 갈 수 있습니다. 원하지 않는 날은 › 로 넘기면 됩니다.
   - 같은 사진을 다시 누르면 취소됩니다.
   - 즐겨찾기(하트) 사진이 앞에, 스크린샷은 뒤에 나옵니다. 앱이 대신 고르지는 않습니다.
4. 아래 **달력에 넣기 · N일**을 누르면 편집 화면으로 넘어갑니다.
5. 편집 화면의 **사진 추가**, 빈 날짜를 눌러 나오는 **사진첩에서 추가**도 같은 화면으로 열립니다.

## 9. 알아둘 점

- **무료 Apple ID로 설치한 앱은 7일 동안만 열립니다.** 7일이 지나 앱이 열리지 않으면 Mac에 연결하고 Xcode에서 ▶를 다시 누르면 됩니다. 달력 데이터는 그대로 남습니다.
- **웹앱(so-far.pages.dev)과 아이폰 앱은 저장 공간이 따로입니다.** 웹앱에서 만든 달력은 자동으로 옮겨지지 않습니다.
  옮기려면 웹앱 **설정 › 전체 기록 백업 저장**으로 파일을 만든 뒤, 아이폰 앱 **설정 › 백업에서 복원**으로 불러옵니다.
- 사진은 아이폰 안에서만 처리됩니다. 앱이 사진을 서버로 보내지 않습니다.
- 저장·공유는 iOS 공유 시트로 열립니다. **이미지 저장 / 비디오 저장**을 누르면 사진 앱에 저장됩니다. 처음 저장할 때 "사진 추가" 권한을 묻습니다.

## 10. 코드가 바뀌었을 때 다시 설치하기

```bash
cd ~/Documents/so-far
git pull
npm install
npm run ios
```

Xcode가 열리면 ▶를 누릅니다.

## 11. 문제 해결

| 증상 | 해결 |
|---|---|
| `The Capacitor CLI requires NodeJS >=24` | 2단계의 Node.js 24를 설치하고 터미널을 새로 엽니다 |
| `Failed to register bundle identifier` | 5단계에서 Bundle Identifier를 내 고유 이름으로 바꿉니다 |
| `No Account for Team` / `Signing requires a development team` | 5단계 Team에서 Personal Team을 고릅니다 |
| `Missing package product 'Capacitor'` / 패키지 오류 | Xcode 메뉴 **File › Packages › Reset Package Caches** 후 ▶ |
| `Developer Mode disabled` | 6단계 3번 |
| `Untrusted Developer` / 앱이 안 열림 | 7단계 2번 |
| 7일 후 앱이 안 열림 | Mac에 연결하고 ▶ 다시 실행 |
| 화면이 하얗게 나옴 | 터미널에서 `npm run ios:sync` 후 Xcode에서 ▶ |

## 12. 처음 실행한 뒤 알려 주면 좋은 것

- [ ] Xcode 빌드 성공 여부 (실패 시 빨간 오류 문구)
- [ ] 권한: 전체 허용 / 제한 / 허용 안 함 각각 화면이 맞게 나오는지
- [ ] 날짜별 사진이 맞는 날에 나오는지 (특히 밤 12시 근처 사진)
- [ ] iCloud에만 있는 사진을 골랐을 때 들어가는지, 걸리는 시간
- [ ] 한 장 고르면 다음 날로 넘어가는 속도가 적당한지
- [ ] 사진 저장 / 영상 저장이 사진 앱에 들어가는지

---

### 개발자 메모

- 구조: 기존 웹앱(`dist/`)을 Capacitor 9 iOS 셸(`ios/`)에 담고, 사진 보관함 기능만 Swift 플러그인 `native/lookback-photos`(PhotoKit)로 추가.
- 플러그인 API: `status`, `requestAccess`, `monthPhotos({year,month})`, `thumbnails({ids,size})`, `image({id,maxEdge})`, `manageLimited`, `openSettings`, `shareFile({data,filename})`.
- 웹(브라우저/PWA)에서는 플러그인이 없으므로 기존 파일 선택 방식 그대로 동작.
- 화면 로직은 `src/app.js`의 Day-by-day photo picker 블록, 순수 함수는 `src/dayPicker.js`, 브라우저 테스트는 `tests/day-picker.cjs`(플러그인 모의 객체 사용 — 실제 PhotoKit 검증이 아님).
- `native/ios/`는 이전에 따로 만든 SwiftUI 실험 소스로, 이 앱과 별개입니다.
