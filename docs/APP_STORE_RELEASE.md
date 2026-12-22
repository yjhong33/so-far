# App Store 출시 준비 (Lookback 1.0)

이 문서는 App Store Connect에 그대로 옮겨 적을 내용과 제출 순서를 담는다. 이 저장소에서 확인한 사실과 아직 정해지지 않은 항목을 구분해 적는다.

## 0. 제출 전에 정해야 하는 것

| 항목 | 상태 | 메모 |
|---|---|---|
| Apple Developer Program 가입 (연 129,000원) | 사용자 결정 | 무료 Personal Team으로는 App Store에 올릴 수 없다. |
| 판매자 이름 | 확인 필요 | 개인 계정으로 가입하면 App Store의 판매자 이름은 **본인 실명**으로 표시된다. "Moment Lab"을 판매자 이름으로 쓰려면 사업자 등록과 D-U-N-S 번호로 **조직 계정**에 가입해야 한다. 앱 안 크레딧과 저작권 표기(© 2026 Moment Lab)는 개인 계정이어도 쓸 수 있다. |
| 지원 URL | **미정** | 필수. 실제로 연락할 수 있는 방법(이메일 등)이 있는 웹페이지여야 한다. |
| 앱 이름 "Lookback" | 확인 필요 | App Store에서 같은 이름이 이미 쓰이면 등록이 거절된다. 막히면 `Lookback: 한 달 사진 달력`처럼 뒤에 설명을 붙인다. |
| 번들 ID | `app.lookback.calendar` | 서명 때 다른 값으로 바꿨다면 그 값으로 App ID를 등록한다. 출시 뒤에는 바꿀 수 없다. |

## 1. 앱 정보 (App Store Connect › 앱 정보)

- 기본 언어: 한국어 (영어 현지화 추가)
- 카테고리: 사진 및 비디오 (보조: 라이프스타일)
- 연령 등급: 설문 모두 "없음" → 4+
- 저작권: `2026 Moment Lab`
- 가격: 무료, 앱 내 구입 없음
- 개인정보 처리방침 URL: `https://so-far.pages.dev/privacy`
- 앱 개인정보(라벨): **데이터를 수집하지 않음** — 코드에 분석·광고·서버 전송이 없다(`src/legal.js`, `docs/IOS_APP.md`). 기능을 바꿔 외부 전송이 생기면 라벨과 방침을 함께 고친다.
- 수출 규정(암호화): `Info.plist`에 `ITSAppUsesNonExemptEncryption = false`가 이미 있어 업로드마다 묻지 않는다.
- 기기: iPhone 전용(`TARGETED_DEVICE_FAMILY = 1`). iPad 화면은 확인하지 않았으므로 iPad용으로 내지 않는다(iPad에서는 iPhone 앱 호환 모드로 실행된다).

## 2. 버전 정보 — 한국어

**이름** (30자): `Lookback`

**부제** (30자): `하루 한 장, 돌아보는 한 달`

**프로모션 텍스트** (170자, 심사 없이 수정 가능):
사진첩에 쌓이기만 하던 한 달을 달력 한 장으로. 날짜별로 나뉜 사진에서 하루 한 장만 고르면 이번 달 결산 끝.

**설명**:
```
사진첩에 쌓이기만 하던 한 달, 달력 한 장으로 정리해 보세요.

Lookback은 이번 달 사진을 찍은 날짜별로 모아 보여 줍니다. 하루에 한 장씩 고르기만 하면 그날 칸에 바로 채워지고, 한 달이 끝나면 나만의 월간 사진 달력이 완성돼요.

■ 하루 한 장만 톡
· 사진이 찍은 날짜별로 이미 나뉘어 있어요
· 넘겨 보기와 모아 보기 중 편한 방식으로 고르세요
· 사진 많은 날은 시간 막대를 밀어 그 시각 사진으로 바로 이동

■ 내 취향대로 꾸미기
· 사진 모양 5가지, 원하는 비율(4:5, 9:16, 1:1 등)
· 달마다 다른 기본 배경, 내 사진 배경, 원하는 단색
· 글자 색과 밝기까지 조절

■ 사진과 영상으로 저장
· 완성한 달력을 고화질 사진으로 저장
· 한 칸씩 채워지는 세로 영상으로 저장해 SNS에 바로 공유

■ 사진은 내 폰에만
· 사진은 기기 안에서만 처리하고 서버로 보내지 않아요
· 회원가입·로그인 없이 바로 시작
· 광고와 추적 도구가 없어요

이번 달, 하루 한 장으로 돌아보세요.
```

**키워드** (100자, 쉼표로 구분, 공백 없이):
`사진달력,월간결산,한달결산,사진정리,포토캘린더,하루한장,연말결산,기록,다이어리,캘린더꾸미기,월말정산`

**새로운 기능** (1.0은 비워도 됨)

## 3. 버전 정보 — English

**Name**: `Lookback`

**Subtitle**: `One photo a day, your month`

**Promotional text**:
Turn a month of camera-roll clutter into one calendar. Your photos are already sorted by day — pick one a day and your month is done.

**Description**:
```
Turn a month of photos into one beautiful calendar.

Lookback sorts this month's photos by the day you took them. Pick one photo a day and it lands in that day's square. At the end of the month, you have your own photo calendar.

ONE PHOTO A DAY
• Photos are already grouped by date
• Swipe through or see them all in a grid
• Busy day? Slide the timeline to jump to any time

MAKE IT YOURS
• 5 photo shapes and the ratio you need (4:5, 9:16, 1:1 and more)
• A built-in background for every month, your own photo, or any color
• Adjust text color and brightness

SAVE AS A PHOTO OR A VIDEO
• Save your calendar as a high-resolution image
• Or as a vertical video that fills in day by day, ready to share

YOUR PHOTOS STAY ON YOUR PHONE
• Everything is processed on your device — nothing is uploaded
• No sign-up or login
• No ads, no tracking

Look back on your month, one photo a day.
```

**Keywords**:
`photo calendar,monthly recap,photo a day,month in review,memories,photo diary,calendar maker`

## 4. 스크린샷

- 6.7형(1290×2796) 6장, 6.5형(1284×2778) 6장. 예시 사진만 사용하고 각 장에 "예시 이미지"를 표기했다. 사용자 사진은 쓰지 않는다.
- 6.9형 칸에는 6.7형(1290×2796) 이미지를 그대로 올릴 수 있다.
- 6번째 장은 앱 설정에서 백업을 뺀 것에 맞춰 "백업 파일로 직접 보관"을 "광고·추적 없음"으로 바꿨다. 5번째 장 제목은 다른 서비스 이름(릴스)을 빼고 "SNS에 올릴 세로 영상까지 한 번에"로 바꿨다.
- 원본 생성 스크립트와 이미지는 저장소 밖(작업용 폴더)에 있다. 다시 만들 때는 앱 화면 변경을 반영한다.

## 5. 심사 메모 (App Review Information › Notes, 영어)

```
Lookback has no account or login, and needs no demo account.

How to try it:
1. Allow photo access (full or limited both work).
2. On the home screen, tap the calendar to open the day-by-day picker.
3. Tap a day, pick one photo, then tap "달력에 넣기" (Add to calendar). The app is also available in English (Settings › Language, or the device language).
4. In the editor, tap "사진 저장" (Save photo) or "영상 만들기" (Make video). Saving to Photos asks for add-only access.

Privacy: all photos are processed on the device. The app makes no network requests for user data and has no analytics or ads.
```
- 연락처: 이름·전화·이메일은 심사팀만 본다(공개되지 않음).

## 6. 제출 순서

1. developer.apple.com에서 Apple Developer Program 가입·결제(승인까지 보통 1–2일).
2. Certificates, Identifiers & Profiles › Identifiers에서 App ID `app.lookback.calendar` 등록(Xcode 자동 서명이면 Archive 때 자동 등록되기도 한다).
3. App Store Connect › 나의 앱 › + › 신규 앱: 플랫폼 iOS, 이름, 기본 언어 한국어, 번들 ID, SKU(예: `lookback-ios-1`).
4. Mac에서 최신 코드 받기: `cd ~/Documents/so-far && git pull && npm install && npm run ios`
5. Xcode: Signing & Capabilities의 Team을 **유료 개발자 팀**으로 선택 → 상단 기기를 **Any iOS Device (arm64)** → Product › Archive.
6. Organizer 창 › Distribute App › App Store Connect › Upload. 같은 빌드 번호는 다시 올릴 수 없으니, 다시 올릴 때는 General › Build를 2, 3…으로 올린다.
7. (권장) TestFlight에서 내 iPhone으로 설치해 마지막 확인.
8. App Store Connect에 1–5의 내용 입력, 빌드 선택 → 심사에 제출. 심사는 보통 1–3일.

## 7. 출시 전 iPhone 확인 (이 환경에서는 실행하지 않음)

- [ ] 첫 실행 소개 화면, 2쪽 날짜 묶음 사진 표시
- [ ] 사진 권한: 전체 허용 / 선택한 사진만 / 허용 안 함 화면
- [ ] 15일 이상 고르고 달력에 넣기 → 깜빡임 없음
- [ ] 사진 저장·영상 저장이 사진 앱에 들어가고 오른쪽 아래 Lookback 마크가 보임
- [ ] 설정 › 언어 전환(기기 설정 / 한국어 / English)
- [ ] 기기 언어 English에서 한글이 보이지 않음
