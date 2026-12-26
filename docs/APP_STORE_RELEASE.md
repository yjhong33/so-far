# App Store 출시 준비 (Lookback 1.0)

> 2026-12-27 갱신: 설명·키워드·스크린샷을 현재 앱(테마 19종, 글씨·스티커, 붙여넣기 스티커, 영상 속도)에 맞췄다. 빌드 1.0 (1)은 12/24에 올렸지만 이후 기능이 많이 늘었으므로 **빌드 2를 새로 올려 그 빌드로 제출**한다.
>
> 2026-12-24: 개발자 프로그램 승인, 앱 등록(이름 `Lookback: 한 달 사진 달력`), 빌드 1.0 (1) 업로드 완료.

이 문서는 App Store Connect에 그대로 옮겨 적을 내용과 제출 순서를 담는다. 이 저장소에서 확인한 사실과 아직 정해지지 않은 항목을 구분해 적는다.

## 0. 제출 전에 정해야 하는 것

| 항목 | 상태 | 메모 |
|---|---|---|
| Apple Developer Program 가입 | **완료** (개인, Yongju Hong) | |
| 판매자 이름 | 확인 필요 | 개인 계정으로 가입하면 App Store의 판매자 이름은 **본인 실명**으로 표시된다. "Moment Lab"을 판매자 이름으로 쓰려면 사업자 등록과 D-U-N-S 번호로 **조직 계정**에 가입해야 한다. 앱 안 크레딧과 저작권 표기(© 2026 Moment Lab)는 개인 계정이어도 쓸 수 있다. |
| 지원 URL | **완료** `https://so-far.pages.dev/support` | 한국어·영어 FAQ와 문의 이메일(yongju5138@gmail.com, 사용자가 공개에 동의). 개인정보 처리방침에도 같은 문의 주소를 적었다. |
| 앱 이름 | **등록됨** `Lookback: 한 달 사진 달력` | 홈 화면 아이콘 아래 이름은 번들 표시 이름(Lookback) 그대로다. |
| 번들 ID | `app.lookback.calendar` | 서명 때 다른 값으로 바꿨다면 그 값으로 App ID를 등록한다. 출시 뒤에는 바꿀 수 없다. |

## 1. 앱 정보 (App Store Connect › 앱 정보)

- 기본 언어: 한국어 (영어 현지화 추가)
- 카테고리: 사진 및 비디오 (보조: 라이프스타일)
- 연령 등급: 설문 모두 "없음" → 4+
- 저작권: `2026 Moment Lab`
- 가격: 무료, 앱 내 구입 없음
- 개인정보 처리방침 URL: `https://so-far.pages.dev/privacy`
- 지원 URL: `https://so-far.pages.dev/support`
- 판매 지역: **중국 본토 제외** 권장. 중국 본토는 보안 평가 보고서와 AIGC 신고가 필요하다(App Store Connect 안내). 필요해지면 그때 준비한다.
- 앱 개인정보(라벨): **데이터를 수집하지 않음** — 코드에 분석·광고·서버 전송이 없다(`src/legal.js`, `docs/IOS_APP.md`). 기능을 바꿔 외부 전송이 생기면 라벨과 방침을 함께 고친다.
- 수출 규정(암호화): `Info.plist`에 `ITSAppUsesNonExemptEncryption = false`가 이미 있어 업로드마다 묻지 않는다.
- 기기: iPhone 전용(`TARGETED_DEVICE_FAMILY = 1`). iPad 화면은 확인하지 않았으므로 iPad용으로 내지 않는다(iPad에서는 iPhone 앱 호환 모드로 실행된다).

## 2. 버전 정보 — 한국어

**이름** (30자): `Lookback: 한 달 사진 달력` (등록된 이름)

**부제** (30자): `하루 한 장, 돌아보는 한 달`

**프로모션 텍스트** (170자, 심사 없이 수정 가능):
사진첩에 쌓이기만 하던 한 달을 달력 한 장으로. 하루 한 장만 고르면 이번 달 결산 끝. 테마 19가지와 글씨·스티커로 꾸미고, 원하는 속도의 세로 영상으로 저장하세요.

**설명**:
```
사진첩에 쌓이기만 하던 한 달, 달력 한 장으로 정리해 보세요.

Lookback은 이번 달 사진을 찍은 날짜별로 모아 보여 줍니다. 하루에 한 장씩 고르기만 하면 그날 칸에 바로 채워지고, 한 달이 끝나면 나만의 월간 사진 달력이 완성돼요.

■ 하루 한 장만 톡
· 사진이 찍은 날짜별로 이미 나뉘어 있어요
· 넘겨 보기와 모아 보기 중 편한 방식으로 고르세요
· 사진 많은 날은 시간 막대를 밀어 그 시각 사진으로 바로 이동

■ 테마 19가지
· 팝, 낙서, 스크랩북, 커버, 영수증, 필름, 다이어리, 크리스마스 등
· 사진 모양 6가지와 비율 4가지(3:2, 9:16, 4:5, 1:1)
· 비율·배경·테마는 달력 아래 아이콘으로 바로 바꾸기
· 달마다 다른 기본 배경, 내 사진 배경, 원하는 단색

■ 글씨와 스티커로 꾸미기
· 손글씨·필기체 등 서체 10가지와 말풍선·테이프 스타일
· 하트, 반짝이, WOW, Merry Christmas 등 스티커 28종
· 다른 앱에서 복사한 사진을 붙여 넣어 나만의 스티커로
· 손가락으로 옮기고, 키우고, 돌리기

■ 사진과 영상으로 저장
· 완성한 달력을 고화질 사진으로 저장
· 한 칸씩 채워지는 세로 영상으로 저장해 SNS에 바로 공유
· 영상 속도는 0.5×부터 2×까지 골라서

■ 사진은 내 폰에만
· 사진은 기기 안에서만 처리하고 서버로 보내지 않아요
· 회원가입·로그인 없이 바로 시작
· 광고와 추적 도구가 없어요

이번 달, 하루 한 장으로 돌아보세요.
```

**키워드** (100자, 쉼표로 구분, 공백 없이):
`사진달력,월간결산,한달결산,사진정리,포토캘린더,하루한장,연말결산,다이어리,달력꾸미기,스티커,다꾸,테마,필름,영상`

**새로운 기능** (1.0은 비워도 됨)

## 3. 버전 정보 — English

**Name**: `Lookback: 한 달 사진 달력` (registered name; an English localization can use `Lookback: Photo a Day Calendar`)

**Subtitle**: `One photo a day, your month`

**Promotional text**:
Turn a month of camera-roll clutter into one calendar. Pick one photo a day, add themes, text and stickers, then save it as a photo or a video.

**Description**:
```
Turn a month of photos into one beautiful calendar.

Lookback sorts this month's photos by the day you took them. Pick one photo a day and it lands in that day's square. At the end of the month, you have your own photo calendar.

ONE PHOTO A DAY
• Photos are already grouped by date
• Swipe through or see them all in a grid
• Busy day? Slide the timeline to jump to any time

19 THEMES
• Pop, Doodle, Scrapbook, Cover, Receipt, Film, Journal, Christmas and more
• 6 photo shapes and 4 ratios (3:2, 9:16, 4:5, 1:1)
• Switch ratio, background and theme right under the calendar
• A built-in background for every month, your own photo, or any color

TEXT AND STICKERS
• 10 fonts, from handwriting to script, with bubble and tape styles
• 28 stickers: hearts, sparkles, WOW, Merry Christmas and more
• Paste a photo copied from another app as your own sticker
• Move, resize and rotate with your fingers

SAVE AS A PHOTO OR A VIDEO
• Save your calendar as a high-resolution image
• Or as a vertical video that fills in day by day, ready to share
• Choose the video speed, from 0.5× to 2×

YOUR PHOTOS STAY ON YOUR PHONE
• Everything is processed on your device — nothing is uploaded
• No sign-up or login
• No ads, no tracking

Look back on your month, one photo a day.
```

**Keywords**:
`photo calendar,monthly recap,photo a day,month in review,memories,photo diary,stickers,journal`

## 4. 스크린샷

- **올릴 파일: `docs/app-store/screenshots-ko/1.jpg` ~ `7.jpg`** (1290×2796, JPEG, 알파 없음). App Store Connect의 **6.9형 디스플레이** 칸에 순서대로 올린다(6.5형 칸은 비워 두면 6.9형을 줄여 쓴다).
- 예시 사진만 사용하고 각 장 오른쪽 아래에 "예시 이미지"를 표기했다. 사용자 사진은 쓰지 않는다.
- 1 사진만 고르면 이번 달 결산 끝 · 2 날짜별로 나뉜 사진 · 3 시간 막대 · **4 테마 19가지**(팝·낙서·스크랩북 렌더와 테마 이름 19개) · **5 글씨·스티커**(서체 10가지·스티커 28종·붙여넣기 스티커) · **6 세로 영상**(속도 0.5×~2× 칩) · 7 프라이버시. 4~6번은 2026-12-27에 새로 만들었다.
- 2·3번은 날짜별 사진 고르기 화면을 예시 사진 목업으로 찍은 것이다. 이 화면이 크게 바뀌면 다시 만든다.
- 영어 현지화에도 같은 한국어 스크린샷이 기본으로 쓰인다. 영어 전용 이미지는 필요할 때 따로 만든다.
- 생성 스크립트와 원본 PNG는 저장소 밖(작업용 폴더)에 있다.

## 5. 심사 메모 (App Review Information › Notes, 영어)

```
Lookback has no account or login, and needs no demo account.

How to try it:
1. Allow photo access (full or limited both work).
2. On the home screen, tap the calendar to open the day-by-day picker.
3. Tap a day, pick one photo, then tap "달력에 넣기" (Add to calendar). The app is also available in English (Settings › Language, or the device language).
4. The three icons under the calendar change ratio (each tap switches 3:2 / 9:16 / 4:5 / 1:1), background and theme.
   In the editor, "글씨" (Text) and "스티커" (Sticker) add text and stickers; a photo copied in another app can be pasted as a sticker.
5. In the editor, tap "사진 저장" (Save photo) or "영상 만들기" (Make video), then "저장·공유" (Save & Share) in the preview. Video speed (0.5×–2×) is chosen in the preview. Saving to Photos asks for add-only access.

Privacy: all photos are processed on the device. The app makes no network requests for user data and has no analytics or ads.
```
- 연락처: 이름·전화·이메일은 심사팀만 본다(공개되지 않음).
- **로그인 필요(Sign-in required) 체크는 해제한다.** 계정이 없는 앱이다.

## 6. 제출 순서

1. ✅ Apple Developer Program 가입·승인(개인).
2. ✅ App Store Connect 신규 앱 등록: `Lookback: 한 달 사진 달력`, 번들 ID `app.lookback.calendar`.
3. ✅ Mac에서 Archive → Distribute App → App Store Connect → Upload (빌드 1.0 (1), "Ready to Submit"). Xcode Cloud 설정 창이 뜨면 취소한다(필요 없음).
4. TestFlight **내부 테스트**(심사 없음)로 내 iPhone에서 7번 목록 확인. 외부 베타는 사용자 결정으로 생략.
5. Pricing and Availability: 무료, **중국 본토 제외**.
6. App Information / App Privacy / Age Rating: 1번 표 내용 입력(데이터 수집 안 함, 4+, 사진 및 비디오, 지원 URL).
7. 버전 1.0 페이지: 2·3번 문구, 4번 스크린샷, 5번 심사 메모, **빌드 2** 선택 → **Add for Review → Submit**.
8. 출시 방식은 **수동 출시**를 권장(승인 뒤 확인하고 공개). 다시 올릴 때는 Xcode General › Build를 2, 3…으로 올린다.

## 7. 출시 전 iPhone 확인 (이 환경에서는 실행하지 않음)

- [ ] 첫 실행 소개 화면, 2쪽 날짜 묶음 사진 표시
- [ ] 사진 권한: 전체 허용 / 선택한 사진만 / 허용 안 함 화면
- [ ] 15일 이상 고르고 달력에 넣기 → 깜빡임 없음
- [ ] 사진 저장·영상 저장이 사진 앱에 들어가고 오른쪽 아래 Lookback 마크가 보임
- [ ] 설정 › 언어 전환(기기 설정 / 한국어 / English)
- [ ] 기기 언어 English에서 한글이 보이지 않음
- [ ] 홈·편집의 비율 아이콘을 누를 때마다 비율이 바로 바뀜, 테마 시트에서 19개 테마 적용
- [ ] 글씨·스티커 추가, 다른 앱에서 복사한 사진 붙여넣기 스티커
- [ ] 영상 속도 칩(0.5× / 1× / 1.5× / 2×)을 바꾸면 영상 길이가 바뀜
- [ ] 첫 실행 인트로 영상 → 홈
