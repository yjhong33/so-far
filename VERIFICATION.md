# Current verification — 스토어 문구·스크린샷 최신화 (2026-12-27)

Docs only; no app code or cache change.
- `docs/APP_STORE_RELEASE.md`: KO/EN promo text, description and keywords now match the app — 19 themes, text (10 fonts) and 28 stickers, pasted-photo stickers, video speed 0.5×–2×. Review notes mention 글씨/스티커 and the speed chips; submission step says build 2; iPhone checklist adds text/sticker, paste, speed and intro film.
- Limits checked: KO promo 95 chars, EN promo 143 (≤170); KO keywords 62, EN 94 (≤100).
- `docs/app-store/screenshots-ko/1–7.jpg` (1290×2796 JPEG, no alpha, sample photos only, "예시 이미지" on each). 1 hero chips now include 테마 19가지; 4 rebuilt with Pop/Doodle/Scrapbook renders and all 19 theme names; 5 new 글씨·스티커 slide (render made with the app's own decor code: fonts, 6 stickers, bubble text); 6 video slide shows the 0.5×/1×/1.5×/2× chips; 7 privacy. 2–3 unchanged screens.
- Calendar images rendered by the app's renderer (`sceneCanvas`) in Chromium.

# Current verification — 편집 하단 유리 스타일 (2026-12-27)

User request (iPhone screenshot, with an iOS app's floating glass tab bar as reference): restyle the editor's bottom tools and save buttons in the glass style.
- Material only, same geometry: the tool bar (사진 추가 · 모양 · 라벨 · 글씨 · 스티커) is a floating translucent capsule — light top rim, darker bottom edge, soft shadow, background blur. A pressed tool shows a lighter capsule behind it, like a selected tab.
- 사진 저장 is a tinted capsule with a glossy top highlight; 영상 만들기 is a glass capsule. The 비율 · 배경 · 테마 pill uses the same glass and now sits inside the 16px page margin (it ran to the screen edge).
- `prefers-reduced-transparency` gets solid fills. Generic iOS pattern; no artwork copied.
- Cache: `sofar-shell-20261227-glass-dock`.

Checks run:
- `npm test` 60/60. Chromium captures at 390×844 and 320×568: tool bar 16→374 / 16→304, save row 8px under it, pill right edge 374 / 304, no scroll. Full browser suite 34/34 (simple-editor had an intermittent race reading the background preview canvas while it repainted; the test now waits for a readable box, 3/3 runs pass).
- NOT RUN: physical iPhone (blur strength and rim look on device).

# Current verification — 사진 날짜 '날짜 없음' 오표시 (2026-12-27)

User report (iPhone screenshot): photos that have a date show "날짜 없음" in the editor's unplaced list.
- Cause: `readCaptureDate` read only EXIF `DateTimeOriginal` and skipped XMP. iPhone screenshots keep their date only in XMP (`photoshop:DateCreated`); many exported or edited images keep only EXIF `DateTimeDigitized` / XMP `CreateDate`.
- Fix (`src/metadata.js`): read in order `DateTimeOriginal` → EXIF `CreateDate` (DateTimeDigitized) → XMP `DateCreated` / `CreateDate`. The written calendar date is kept (no UTC shift). `ModifyDate` and the file's modified/download time are still never used.
- Existing records: when the editor opens, photos with no date have their kept original re-read once per session. Only the missing date is filled (photo list, asset, undo history); nothing is placed by itself — the existing "찍은 날에 넣기 N장" tile then offers it.
- Not fixable from the file: images whose file has no date at all (e.g. saved from a messenger that strips metadata). The Photos app shows the date the image was saved to the library, which the web file picker does not pass on. Those still show "날짜 없음" unless they are added through the iPhone app's day-by-day picker.
- Cache: `sofar-shell-20261227-capture-date`.

Checks run:
- `npm test`: 60/60 (new `capture-date.test.mjs`: XMP-only PNG, XMP with time zone, DateTimeDigitized-only JPEG, DateTimeOriginal wins, impossible/zero dates, ModifyDate ignored).
- Browser (Chromium, local build): new `capture-date` at 390×844 and 320×568 — an old screenshot saved with no date shows 「12월 14일」 after opening the editor, survives a reload, is not auto-placed; a new screenshot added with 사진 추가 is dated at once. Full suite 34/34 (30 + intro-film, paste-sticker, video-speed, capture-date).
- NOT RUN: physical iPhone (whether the iOS web photo picker passes each file's metadata through unchanged).

# Current verification — 영상 속도 조절 (2026-12-26)

User request: let the video speed be adjusted; after review, a small control like the multiplier chips in camera apps (option B of three mock-ups).
- The ready-video sheet shows "영상 · N초" with chips 0.5× 1× 1.5× 2× on the same line (accessible names 느리게 / 보통 / 빠르게 / 더 빠르게). A tap stores the speed on the calendar and remakes the video; the length updates.
- Timing (`src/core.js`): optional project field `speed` (one of `SPEEDS` = 0.5, 1, 1.5, 2) divides the photo interval and transition; the 1.5 s final hold stays. Missing or unknown values play at 1×, so old projects and backups are unchanged; 1× stores no field.
- The editor preview, the save preview, the exported video (WebCodecs and MediaRecorder paths both use `videoTiming`) and every rendered frame (`appearance`) follow the speed.
- Chips look 28 px tall in a 34 px pill; each button's touch area is 44 px tall.
- Cache: `sofar-shell-20261226-video-speed`.

Checks run:
- `npm test`: 55/55 (new `video-speed.test.mjs`).
- Browser suite (Chromium, local build): 30/30 + `intro-film` + `paste-sticker` + new `video-speed`. `video-speed` remakes the video at 1.5× (shorter), 0.5× (longer), back to 1× (original length, no field stored), and checks the choice survives a reload, at 320×568 and 390×844 (chips fit, sheet does not scroll).
- NOT RUN: physical iPhone / Xcode build.

# Current verification — 붙여넣기 스티커 (2026-12-26)

User request: iPhone Photos can lift a subject from a photo and copy it; let that be pasted into the calendar as a sticker.
- Sticker sheet: a first tile "붙여넣기" reads the copied image (`navigator.clipboard.read()`, called in the same tap so iOS shows its own 붙여넣기 confirmation). Up to 4 recently pasted stickers (from saved calendars) follow it as tiles. A paste event (⌘V / text-menu 붙여넣기) in the editor also works.
- Processing (`src/pasteSticker.js`, on the device): trimmed to the visible (non-transparent) pixels, scaled to at most 640 px, PNG so the transparent background survives; nothing is sent anywhere.
- Storage: a new decor kind `image` with the PNG inline as a data URL and its aspect ratio (`src`, `ar`) in the project's `decor`. Backups carry it in the project JSON; no new asset type, IndexedDB schema or backup version. `cleanDecor` accepts only `data:image/(png|webp|jpeg);base64` up to 2,000,000 characters (no SVG, no URLs) and a sane aspect ratio; old projects are unchanged.
- Drawing: the editor layer, saved image and video frames wait until the pasted images are decoded.
- Errors explained by toast: nothing copied (how to copy a subject in Photos), paste not allowed, unsupported, transparent, too long, too large.
- `tests/home-theme.cjs`: waits for all 19 samples before counting them (they paint one after another; the count raced).
- Cache: `sofar-shell-20261226-paste-sticker`.

Checks run:
- `npm test`: 53/53 (new `paste-sticker.test.mjs`: validation rejects URLs, SVG, HTML, oversize and bad shapes; `alphaBox`).
- Browser suite (Chromium, local build): 30/30 + `intro-film` + new `paste-sticker` pass. `paste-sticker` copies a transparent PNG to the clipboard, pastes it from the tile (trimmed to a square), checks the editor layer and the saved PNG contain it, reloads, re-adds it from the recent tile, pastes via a paste event, and checks the empty-clipboard hint.
- Sticker sheet checked at 320×568 and 390×844: tiles and help text fit without scrolling.
- NOT RUN: physical iPhone (Photos subject lift → Copy → 붙여넣기 in the app, the iOS paste confirmation in the WKWebView), Xcode build.

# Current verification — 인트로 끝 겹침 화면 제거 + 사진 선택 안내 삭제 (2026-12-26)

User request (iPhone screenshots): at the end of the intro film an unrelated screen (the old swipe intro page) showed through; and the "월별로 빠르게 찾아보세요" pinch guide before the photo library is no longer needed.
- Cause of the overlap: the film fades out over `#app`, which still held the old swipe intro page, and the next screen was put in place only after the fade.
- Fix: while the film is pending, the intro route renders an empty base (`.intro-film-base`) instead of the swipe pages; closing the film now goes to home (or back to Settings on replay) first, then the film fades over it.
- Photo guide removed: `src/photoGuide.js` and its tests deleted; photo pickers open directly; the web Settings row "아이폰 사진 선택 안내 다시 보기" removed. Tests that walked through the guide now expect the native chooser at once.
- Cache: `sofar-shell-20261226-no-guide`.

Checks run:
- `npm test`: 50/50 pass (the photo-guide unit test was removed with the module).
- Browser suite (Chromium, local build): 30/30 plus `intro-film` pass. `intro-film` now also asserts no `.intro-story` under the film, and that home is in place while the film fades.
- NOT RUN: physical iPhone / Xcode build; the native-app check needs a new build on the Mac.

# Current verification — 첫 실행 인트로 영상 + 새 테마 5종 (2026-12-24)

User request: a first-launch intro close to the reference's structure and pacing, then (after review) no swipe pages; add themes in the reference's style.
- Intro film (`src/introFilm.js`): 10 different photos cut on the reference's measured timing (changes at about 0.4 / 0.85 / 1.15 / 1.35 s, then 0.1 s hard cuts to about 1.9 s, no cross-fade), the last photo held and shrunk into a card, a new calendar every 0.5 s, and a fan of three calendars with 시작하기 at about 8 s. Each change sends a haptic beat in the iPhone app (light for the slow ones, selection ticks for the fast cuts, success at the end); the web stays silent. A tap jumps to the end; 건너뛰기 or 시작하기 finishes the intro and opens home. Shown once (`sofar.introFilm.v1`); Settings → 소개 다시 보기 replays it and returns to Settings. Reduced motion shows the end at once without beats. The old three swipe pages are no longer shown after the film.
- Photos: bundled sample photos plus two owner-supplied photos (a person seen from behind, a bouquet) used with the consent of the person shown; metadata removed.
- Themes: Big Number, Mood, Checker, Stamp, Editorial — reference-inspired but drawn anew (no copied artwork or layout). Mood and Checker crop each photo to fill its cell as a flush mosaic. Month names are capitalized. Theme ids are optional; older projects and backups are unchanged.
- Bug fix (reported on iPhone): the album sheet slid down by itself. Paged sheet content was sized from the sheet's current height, which the sheet takes from its content, so every resize shrank it a little more. Pages are now sized from the room the sheet can grow to, the nav's real height is measured, and the album rows page one by one instead of one clipped block. Reproduced in Chromium (second open: 787 → 135 px in 3 s) and fixed (stays 785 px).
- Visual note: home stays dark after the light film (not changed in this PR).
- Checked: npm test 52/52; browser suite 31/31 (new intro-film test; five tests that look at the swipe pages mark the film as seen; theme list tests expect 19); renders of the new themes at 1080×1920 and 1620×1080 with 20 / 5 photos; recorded previews at 390×844. NOT RUN: physical iPhone (haptic feel, timing on device).
- Cache: `sofar-shell-20261224-intro-film`.

# Current verification — 글씨 · 스티커 (2026-12-24)

User request: add text with handwriting/script fonts and kitsch stickers (speech bubbles etc.) that can be placed anywhere on the calendar and resized like Instagram stories.
- Editor toolbar gains 글씨 and 스티커 (5 tools). Items are free-placed over the whole calendar, not tied to date cells: drag to move, pinch or the corner handle to resize and rotate (snaps at 90°), × to delete, pen to re-edit text; tap elsewhere to deselect; arrow keys/Delete for keyboard users.
- Text: 10 fonts — Latin script/italic (Great Vibes, Dancing Script, Pacifico, Playfair Display Italic; OFL, latin subsets) and Korean handwriting (5 fonts subset to the 2,350 KS X 1001 syllables) plus the UI sans; script fonts fall back to a Korean handwriting font for Hangul. 5 styles (plain, speech bubble, sticker outline, tape, highlighter) and 9 colors.
- Stickers: 28 vector stickers drawn on canvas (hearts, stars, sparkles, flowers, rainbow, crown, WOW/BEST DAY/LOVE, washi tape, plus ring, balloons, cake, baby feet, tree, Just Married, Merry Christmas, HAPPY 1st).
- Data: optional `project.decor` list (max 40, validated on load); older projects and backups without it are unchanged. Saved image and video draw the same items via the renderer.
- Fixes found while testing: a layer could throw before its tap-away handler existed; a selection was dropped when an older paint finished after the add; handles moved outside the item so small stickers can still be dragged.
- Checked: npm test 52/52; browser suite 30/30 (editor-theme now expects 5 tools); in-app add/drag/resize/rotate/text/undo/redo and saved-image preview at 375×667, 320×568 (en) and 390×844; harness renders of all stickers and fonts; no runtime errors. NOT RUN: physical iPhone, Safari font rendering.
- Cache: `sofar-shell-20261224-text-stickers`.

# Current verification — 새 테마 4종: Pop · Doodle · Scrapbook · Minimal (2026-12-24)

User request: themes look cheap — make Instagram-style themes (kitsch, speech-bubble/sticker feel, handwriting).
- Pop: pink paper with checkerboard bands, halftone dots and sparkles; month on a yellow sticker label with a hard shadow and a blue year sticker; empty days are pastel blocks with big numbers; photos are white-bordered stickers (any of the six shapes) with a hard offset shadow and a colored date badge.
- Doodle: cream paper, crayon sun and rainbow, little hearts/stars; month in multi-color crayon letters with a squiggle underline; empty days are hand-drawn boxes; each photo gets a waxy crayon frame (circle for the circle shape) and a colored date.
- Scrapbook (다꾸): dot-grid paper, flower/heart/star stickers and a paper scrap; month on a torn paper strip with washi tape; photos are tilted white-bordered cut-outs with patterned washi tape or a sticker; empty days are dashed slots.
- Minimal: white page, a thin big month number with a hairline, tiny grey dates, photos without borders.
- Fonts: three Latin-only OFL fonts (Lilita One, Gaegu Bold, Caveat; 74 KB total) under `THEME-FONTS-LICENSE.txt`, precached by the service worker; the renderer waits for the theme's font before drawing (editor, saved image and video use the same path). Korean custom titles fall back to the UI font.
- New themes come right after Classic in the picker; old projects/backups are unchanged (theme ids are optional and unknown ids stay Classic).
- Checked: npm test 52/52; browser suite 30/30 (theme list tests updated to 14); renders at 1080×1920 and 1620×1080 with 20 / 5 photos and square / circle shapes; in-app theme sheet with own photos and apply; no runtime errors. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261224-kitsch-themes`.

# Current verification — 테마 스와이프 고르기 · 배경 시트 흔들림 제거 · 시트 끌어내려 닫기 · 라벨 (2026-12-24)

User request: themes looked cheap in the small 5×2 grid — show them big and choose by swiping; picking a color/photo in the background sheet moved the calendar — only the changing part should change, and the 풍경/단색/사진 선택 tiles were not intuitive; sheets must close when pulled down; rename 월 표시 to 라벨.
- Theme sheet: one large preview per theme in a sideways scroll-snap row (the centred card is the choice), the theme name under it, a chip row to jump. In the editor, with 6+ placed photos the previews use the user's own photos; otherwise the sample photos (the help line says which). Choosing always starts from the look the sheet opened with, so swiping past a plain-paper theme and back keeps a photo background. The editor canvas follows the choice.
- Background sheet: a segmented row 풍경 · 단색 · 내 사진 (round month-scenery / color / photo icons) and a fixed-height detail row (month note · color swatches · drag hint + 다른 사진). Switching updates only those rows and the preview; the preview canvas keeps its exact position (measured: same rect across scenery → plain → color → scenery → photo → plain → photo at 375 and 320). Leaving 내 사진 remembers the photo so it can be chosen again in the same sheet.
- Shape sheet: choosing a shape no longer rebuilds the sheet (highlight moves in place).
- Pull to close: every sheet can be dragged down from the handle (larger grab area), the title row or empty space; it follows the finger, springs back, and closes on a long pull or flick. A sheet with unapplied changes springs back and asks first. Home sheets now compare with what they opened with (before, closing a home sheet by the handle always asked).
- 월 표시 → 라벨 (toolbar and sheet title; English already "Labels").
- Checked: npm test 52/52; browser suite 30/30 (home-theme, monthly-backgrounds, redesign-v1, simple-editor updated for the new names); Chromium captures at 320×568 / 375×667 / 430×932, ko and en, 9:16 and 3:2 — no sheet scrolling, no page overflow, no runtime errors. NOT RUN: physical iPhone / Safari touch feel.
- Cache: `sofar-shell-20261224-theme-swipe`.

# Current verification — App Store 자료: 지원 페이지 · 스크린샷 · 문구 (2026-12-24)

User request: prepare what the App Store submission still needs; contact email yongju5138@gmail.com (the user asked to publish it).
- New public support page `/support` (built to `dist/support.html` from `src/legal.js`): contact email, five FAQ items (photo access, saving to Photos, ratio/background/theme icons, data stays on device, language), link to the privacy policy; Korean and English. The privacy policy now ends with the same contact address.
- `docs/app-store/screenshots-ko/1–6.jpg` (1290×2796, sample photos only, "예시 이미지" on each). Screenshot 4 is new: 10 themes (Cover, Receipt, Film renders + theme names) instead of the old 5-shape slide.
- `docs/APP_STORE_RELEASE.md` updated: registered name, support URL, China mainland excluded, description/keywords for 10 themes · 6 shapes · ratio icon, review notes (sign-in not required), submission steps with what is done.
- Checked: support page rendered in Chromium (ko/en, mailto link), settings-native test reads /support.html; npm test; full browser suite. NOT RUN: physical iPhone; the store listing itself is entered by the user.
- Cache: `sofar-shell-20261224-support-page`.

# Current verification — 편집 비율을 아이콘 줄로 (2026-12-23)

User request: move 비율 from the editor toolbar up to the icon row (as on home).
- Editor icon row under the calendar is now 비율 · 배경 · 테마, the same as home. 비율 switches to the next ratio at once (3:2 → 9:16 → 4:5 → 1:1), no sheet; it is one undo step and is remembered for new calendars.
- The toolbar keeps 사진 추가 · 모양 · 월 표시, spread over the full width. The hint wraps between words on narrow screens.
- Tests: layout-rules / redesign-output use the icon; editor-theme expects three tools.
- Checked in Chromium: 375×667, 320×568, 390×844 through all ratios plus undo, no scroll; npm test; full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-editor-ratio-pill`.

# Current verification — 편집 아이콘 아래로 · 커버 9:16 달력 확대 (2026-12-23)

User feedback (iPhone): in the editor the 배경 · 테마 icons sat above the calendar; move them under it, the same as on home. In the 9:16 커버 save, move the calendar up, enlarge it and make the day photos bigger.
- Editor: the hint and the 배경 · 테마 pair now share one row under the calendar (hint left, icons right), as on home. The empty row above the calendar is gone, so the calendar is a little larger.
- 커버 9:16 only: the calendar starts right under the rings, spans 97% of the width (was 94% × 0.9 scale) and each day photo fills 95% of its cell (was 90%), so photos are about 15–20% larger. 4:5 / 1:1 / 3:2 unchanged. Six-week months still fit.
- Checked in Chromium: editor at 375×667, 320×568, 390×844 (one-line hint, theme sheet opens, no scroll); 커버 9:16 January and August (6 weeks); npm test; full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-editor-pill-below`.

# Current verification — 커버 세로 비율 사진 반반 (2026-12-23)

User feedback (iPhone, 9:16 커버): the cover photo was too small; make photo and calendar about half and half.
- Cover photo band: 9:16 now 50% of the height (was 38%), 4:5 42% (was 36%), 1:1 36% (was 32%); 3:2 keeps the left panel. The calendar below scales to fit, six-week months included (last row stays inside the page, checked by the existing 커버 layout test).
- Checked in Chromium: 커버 at 9:16 / 4:5 / 1:1 for January and August (6 weeks); npm test; full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-cover-half`.

# Current verification — 홈 비율 버튼 (2026-12-23)

User request: add 비율 to the icon pair under the home calendar; tapping it should change the ratio right away (no popup) and the card above should follow.
- The pill under the card is now 비율 · 배경 · 테마. Each tap on 비율 moves to the next ratio (3:2 → 9:16 → 4:5 → 1:1 → 3:2), saves it as the ratio new calendars start with, and redraws the month card (and its neighbours) in that shape (about 0.1 s in Chromium). The icon shows the ratio's outline and its numbers; the accessible name is 「비율 X, 눌러서 바꾸기」.
- The carousel sizes the card from the ratio (`--ar`), so tall ratios use the height and wide ones the width; home still fits one screen. The hint row now spans the page margins (lines up with the title) so the hint and three icons fit.
- Month art is cached per ratio.
- New test `tests/home-ratio.cjs` (each ratio drawn at the right shape, no sheet, no scroll, 48px target, 375×667 and 320×568). Updated layout-rules / home-theme for the row position.
- Checked in Chromium: 375×667 ko, 320×568 en, 390×844 ko through all four ratios; npm test; full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-home-ratio`.

# Current verification — 영수증 크게, 테마 이름 영어로 (2026-12-23)

User feedback: the receipt and its photos should be bigger; show every theme name in English.
- 영수증 card: 94% of the width at 9:16 (was 80%), up to 90% of the height at 4:5 / 1:1, 56% of the width at 3:2; tighter header and footer and a smaller inset, so the round photos are about 25% larger.
- Theme names are English in both languages: Classic, Cover, Journal, Receipt, Film, Instant, Notebook, Mono, Seasons, Christmas (theme sheet and the 「테마 X 변경」 label).
- Fixed: the filled-days count (영수증 TOTAL, 다이어리, 필름) counted photos on days the month does not have (e.g. 「29 / 28」 in February); it now counts only that month's days.
- Checked in Chromium: 영수증 at 9:16 / 4:5 / 1:1 / 3:2; npm test; full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-receipt-en-names`.

# Current verification — 다이어리 · 영수증 테마 (2026-12-23)

User request: more themes where the whole background photo stays and the calendar sits inside a paper card on it (references shared as screenshots; the themes follow the concept, not the reference layouts). Lookback branding stays on every saved file.
- 다이어리 (Journal): cream paper card with washi tape on the top corners, italic month name, year and filled-days count, a ruled 7-column grid with photos filling the cells and small date chips, and a MEMO area.
- 영수증 (Receipt): white receipt with torn zigzag edges held by a metal clip; LOOKBACK as the shop name, 「MONTHLY RECEIPT」, month and YEAR / DAYS, round photos (dotted circles for empty days), TOTAL n / days, a barcode and 「SEE YOU NEXT MONTH」.
- Both keep the photo background (the 배경 button still changes it) and lay the calendar out in the card (`cardGeometry`, `left`/`top` = card corner), so taps and drags map as in every theme (tapping day 2 on 영수증 opens its photo).
- Saved photos and videos keep the Lookback mark in the bottom-right corner; on these themes it is white, since the corner is on the photo.
- Theme sheet: 10 themes in 5 columns × 2 rows; fits 375×667 ko and 320×568 en with no truncated names.
- Checked in Chromium: 9:16 / 4:5 / 3:2 renders, editor + save preview for both, theme sheet sizes; npm test (52); full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-card-themes`.

# Current verification — 저장 미리 보기, 홈 배경 · 테마 아이콘 위치 (2026-12-23)

User feedback: show a preview after 사진 저장 (and the same for 영상); move the home 배경 · 테마 pair down next to the hint under the calendar for reach.
- 사진 저장 and 영상 만들기 both open the same preview sheet once the file is made: the image or the looping, muted video, 「사진/영상 미리 보기」 title, 「저장·공유」 (OS share sheet) and 「파일로 저장」. The share now starts from a fresh tap in the sheet, so iOS no longer drops it after a long render. The old direct-share path (`sendPreparedFile`) is removed.
- Home: the 배경 · 테마 icon pair moved from beside the month label to the row under the card, right of 「달력을 누르면 사진을 고를 수 있어요」; the first-time coach bubble follows it. The carousel reserves 56px for that row. English hint shortened to 「Tap to add photos」 so it fits at 320px.
- Checked in Chromium: save preview for image and video at 9:16 and 3:2 (375×667, 320×568; no page scroll); home at 375×667 ko, 390×844 ko, 320×568 en (no scroll, theme sheet opens from the moved icon); npm test; full browser suite. NOT RUN: physical iPhone, the iOS share sheet.
- Cache: `sofar-shell-20261223-save-preview`.

# Current verification — 커버 테마 가로 배치와 커버 사진 편집 (2026-12-23)

User feedback (iPhone home screenshot, 3:2 커버): the cover photo was cut to a thin strip and the calendar sat small in the middle of the paper.
- 커버 at landscape ratios (3:2) now puts the cover photo in a panel on the left (42% of the width, full height) with the month name on it, and the calendar on the paper to the right at full size. Portrait ratios keep the photo band on top.
- Binder rings along the seam between photo and paper (top edge in portrait, left edge in landscape), with a soft shadow on the paper.
- `geometry()` now returns `left` (where the calendar drawing starts) and `hero` (the photo panel); every place that maps taps, drags and slot positions uses `left` instead of centering on its own, so taps still land on the right day.
- The 배경 sheet is titled 「커버 사진」 for this theme, and dragging/pinching the preview is measured against the cover panel, not the whole page.
- Checked in Chromium: 커버 at 3:2 / 9:16 / 4:5 in several months, editor at 3:2 with the cover sheet (title, drag moves the photo, saved); npm test; full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-cover-landscape`.

# Current verification — 즉석 사진 shape, editor 배경 · 테마 icons, richer 크리스마스 (2026-12-23)

User feedback (iPhone screenshot of the editor with the 크리스마스 theme): add the instant-print look as a photo shape; put 배경 and 테마 as icons like on home instead of toolbar tools; make 크리스마스 more decorated with a tree and ornaments.
- New photo shape 즉석 사진 / Snapshot (id `print`): white card with a deeper bottom edge and a hairline outline; the crop editor uses the same photo window (`photoWindow` in render.js), so framing and panning stay aligned. Older versions show such a calendar with plain square photos (no validation rejects the id).
- Editor: 배경 · 테마 are the same quiet icon pair as on home (background thumbnail + theme glyph), right-aligned above the calendar with the 테마 icon in the ··· column; the dock keeps 사진 추가 · 비율 · 모양 · 월 표시 (4 tools; English 「Add Photos」 fits again). Accessible names stay 「배경」 and 「테마 X 변경」.
- 크리스마스: adds baubles hanging from the lights (kept clear of the title), holly in the top corners, scattered gold stars and a decorated tree with garland, baubles and a glowing star on its own snowbank (bottom-left), with the snowman on the right; all under the photos.
- Checked in Chromium: editor at 375×667 and 320×568 (no page scroll, icon pair aligned), shape sheet fits six shapes, 크리스마스 at 9:16 / 4:5 / 3:2 in several months; npm test; full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-print-xmas-tree`.

# Current verification — Portrait theme cards, 크리스마스 theme, credit (2026-12-23)

User feedback: the landscape previews with few photos looked worse than before; go back to portrait cards like the editor renders (the user circled 커버, 필름, 인스턴트, 모노, 모눈 노트, 계절 at 9:16), add a Christmas edition (snowman welcome, can be one theme), and credit only 「Yongju Hong」.
- 테마 sheet: eight portrait 9:16 cards in a 4 + 4 grid (the large preview is gone). Each card is the example calendar (bundled sample photos only) with most days filled; each theme leaves a different handful of days empty. 커버's card keeps the breakfast sample as its hero photo.
- New theme 크리스마스 / Christmas: cranberry paper, cream ink, soft snow, a string of colored lights along the top, a snowman on a snowbank in the bottom-right corner (under the photos), white-framed photos with a slight tilt, single-letter weekdays; gold 「MERRY CHRISTMAS」 under the month name in December (the year in other months; at the left of the title line in landscape). Works in every month and ratio, in saved photos and videos (same renderer). Home 테마 glyph has its own colors.
- English name of 모눈 노트 is now 「Notebook」 (「Graph Note」 was cut off at 320 wide).
- Settings credit: 「만든 사람 Yongju Hong」 / 「Made by Yongju Hong」.
- Checked in Chromium: all eight themes at 9:16, 4:5 and 3:2; sheet fits 375×667 (Korean) and 320×568 (English) without scrolling; npm test; browser tests. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-theme-christmas`.

# Current verification — 테마 sheet previews and credit name (2026-12-23)

User feedback: the theme previews were almost full of photos in the same places (unpleasant to look at); make them landscape with about 12 photos spread out, on different days per theme, and give 커버 a hero photo other than the December scenery so the theme shows what it is for. Also the credit should read LAYMOND / YONGJU HONG in English.
- 테마 sheet: a large preview of the chosen theme on top (home: the example calendar, labelled 「예시」; editor: this calendar itself with the draft theme), seven landscape (3:2) thumbnails below in a 4 + 3 grid. Each sample has 12 photos on days chosen per theme (no two side by side or stacked), so every theme shows a different arrangement. 커버's sample uses the bundled breakfast photo as its hero. Samples use only the bundled example sprite, never the user's photos.
- Saved calendars are unchanged (rendering, data and backups); only the sheet's previews changed.
- Settings credit: 「만든 사람 레이몬드 (홍용주)」 / 「Made by LAYMOND (YONGJU HONG)」.
- Checked in Chromium: home and editor sheets at 375×667 (Korean) and 320×568 (English) fit without scrolling; npm test; browser tests home-theme, editor-theme, settings-native, english, layout-rules. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261223-theme-preview`.

# Current verification — Seven calendar themes, 테마 in the editor, pre-release UI review (2026-12-23)

User request: more themes than 모눈 노트 (film, instant, black-and-white, seasonal, a magazine-style hero photo over the calendar), working for every month, chosen from a theme browser; then a full pre-release review of every screen in Korean and English with captures, and fix what is found.
- Themes (`src/themes.js`): 기본 · 커버 · 필름 · 인스턴트 · 모눈 노트 · 모노 · 계절 (English: Classic, Cover, Film, Instant, Graph Note, Mono, Seasons). 커버 puts the month's scenery or photo background in a hero band with the month name over it and the calendar on paper below; 필름 draws film strips with sprocket holes and frame numbers; 인스턴트 pastes square white-bordered prints on kraft; 모노 turns the photos black and white (pixel conversion, since iOS 16 has no canvas filter) with a plain headline; 계절 picks colors and a motif from the month (winter snow, spring petals, summer sun, autumn leaves). Every theme works for all 12 months and all four ratios, in saved photos and videos (same renderer). The old big 「12」 and 「DECEMBER」 mockup styles were not used.
- Choosing: home 테마 button (with 배경 on the month line, one-time hint) and a new 테마 tool in the editor toolbar (6 tools). The sheet shows each theme drawn with the built-in sample photos (never the user's), 4 + 3 grid. 적용 keeps it; 취소 keeps nothing; 기본 clears the look. Editor taps still land on the right day in 커버 (geometry shared with the renderer).
- Review fixes found in the captures (375×667, 393×852, 320×568; Korean and English): the first-time hint covered the English home title → now sits below the buttons, shorter English copy; English toolbar labels ran together (「Add Photos」, 「Background」) → 「Add」 and label-width columns; English month line pushed the buttons out of the gear column at 320 → it shrinks; English editor title wrapped to two lines at 320 → one line; 테마 sheet help text was cut at 320×568 → 4-column grid; Settings 「언어」 wrapped at 320; licenses page 1 at 320 showed only the intro sentence → each license is two lines; dark pages (필름) got a hairline edge. Copy: 캘린더 → 달력 everywhere for one word; Instagram/Reels names removed from ratio hints and the video toast (trademarks); intro page 3 mentions 테마.
- Compatibility: `theme` is optional; projects, month looks and `sofar-backup` files without it (or with an unknown id) render as 기본.
- Checked: npm test (51), full browser suite incl. new `tests/home-theme.cjs` and `tests/editor-theme.cjs`, captures of every screen and sheet in both languages. NOT RUN: physical iPhone, Safari/WebKit.
- Cache: `sofar-shell-20261223-themes-review`.

# Current verification — Home 배경 · 테마 pair and the 모눈 노트 theme (2026-12-22, candidate for 1.1)

User request: a 테마 button next to the 배경 thumbnail, with a way to tell the two apart (option B of three mockups: different shapes + a one-time bubble).
- Home: 배경 (round thumbnail of the month's background) and 테마 (a tiny calendar card) share one quiet pill on the month line; each target is 44×48; the 테마 button sits in the settings gear's column. On the first visit a bubble 「배경 · 테마를 바꿀 수 있어요」 points at them, never blocks taps, leaves after ~5 s or the first touch, and is not shown again (`lookback.coach.look`).
- 테마 sheet: 기본 / 모눈 노트 drawn with the built-in sample photos (never the user's), 적용 keeps the theme for that month (month look field `theme`), redraws the home card and is carried to a new calendar for that month; 취소 keeps nothing; 기본 with the default look clears the month look. A theme sets the look that suits it (모눈 노트: paper #f5f2ea, navy ink, no dimming); the 배경 button can still change the background afterwards.
- 모눈 노트 rendering: graph-paper lines on the paper background, italic serif month name, single-letter weekdays, small dates at each photo's top-left, photos pasted with a white border (square/rounded shapes), soft shadow, a slight tilt and tape on some days. Works in 9:16, 4:5 and the 3:2 home card, with circle shapes, and in saved photos and videos (same renderer).
- Compatibility: `theme` is optional; existing projects, month looks and `sofar-backup` files without it (or with an unknown id) render exactly as before (basic).
- Not in this change: choosing a theme inside the editor for an existing calendar; paid themes / purchases.
- Checked: npm test (unit `tests/themes.test.mjs`), new browser test `tests/home-theme.cjs`, full browser suite. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261222-theme-note`.

# Current verification — Home background button: thumbnail only (2026-12-22)

User feedback (iPhone screenshot): the 배경 꾸미기 chip stood out (label size and position differed from the month line).
- The button is now only a quiet 24px round thumbnail of the month's background (78% opacity, hairline ring), vertically centered on the month label and in the same column as the settings gear (both centers at x=365 at 393 wide). Tap target stays 48×48; the accessible name stays 「N월 배경 꾸미기」.
- NOT RUN: physical iPhone. Cache: `sofar-shell-20261222-bg-swatch`.

# Current verification — Home chip and hint, Settings language, brand mark (2026-12-22)

User feedback (iPhone screenshots):
- Home: 배경 꾸미기 is now a chip with a round thumbnail of the month's current background (photo, plain color or built-in scenery) instead of the generic picture icon; the hint 「달력을 누르면 사진을 고를 수 있어요」 sits right under the calendar card (card and hint centered together).
- Settings (iPhone app): backup save/restore removed at the user's request (the web keeps them: browser data is easy to lose; the editor's 이 달력 백업 저장 stays); 사진 접근 has a lock icon; new 언어 row with 기기 설정 / 한국어 / English (stored in `lookback.lang`, reloads into Settings); credit 「만든 사람 레이몬드 · © 2026 Moment Lab」; version 1.0.0 (matches the Xcode marketing version 1.0).
- Saved photos and videos carry a small semi-transparent 「Lookback」 wordmark in the bottom-right corner (not in the editor preview).
- Checked in Chromium: settings fit 375×667 in Korean and English (web and app), language switch round trip, mark visible on an exported 9:16 video frame. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261222-settings-brand`.

# Current verification — 「불러오는 중…」 flash after 달력에 넣기 (2026-12-22)

Found while recording the promo videos: after picking all 31 days and tapping 달력에 넣기, the editor showed 「불러오는 중…」 for a moment between the preview flight and the painted calendar.
- Cause: the flying preview faded out after at most 0.9 s, but painting the editor's calendar with many photos took longer, so the empty stage showed through.
- Fix: the flown preview now stays in the editor (as a still copy) until the real calendar is painted, however long the photos take; a re-render of the editor keeps the current calendar instead of clearing it; the loading text itself only fades in after 0.9 s, so short repaints never flash it.
- New test `tests/studio-no-flash.cjs` (image decoding delayed 3 s, all days picked): fails on the previous build (「불러오는 중…」 visible for ~1,400 frames), passes now. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261222-studio-hold`.

# Current verification — Intro page 2 tiles blank on iPhone (2026-12-22)

User report (iPhone screenshot): on intro page 2 the three date stacks showed empty dark squares while the calendar below had its photos.
- Cause (inferred, not reproduced: no WebKit here): the stacks painted a 300%×400% slice of the 3.2 MB `intro-photos.png` as a CSS background; the calendar draws the same sprite through a decoded image, which worked on the phone.
- Fix: the stacks now get small per-tile images cut from the decoded sprite (the same images the calendar uses) and fade in once painted; the shipped sprite is a 430 KB JPEG (`intro-photos.jpg`; the PNG is still built for tests but no longer cached by the service worker); the intro content no longer keeps a permanent compositing layer.
- Checked in Chromium: all nine stack tiles have images. NOT RUN: physical iPhone.
- Cache: `sofar-shell-20261222-intro-tiles`.

# Current verification — Plain background color (2026-12-22)

User request: the plain (단색) background must be changeable too.
- Choosing 단색 (home 배경 꾸미기 or the editor's background sheet) shows a 배경 색 row: deep blue (the original), charcoal, forest, wine, cream, blush, sky, and a custom color. One row; the sheet fits 375×667.
- The plain color is shown at full brightness (brightness slider still available); the 단색 thumbnail follows the color.
- A light color switches white calendar text to charcoal; a dark color or leaving plain in the same visit puts it back. A text color the user picks is left alone.
- Stored as optional `plainColor` on the project (and in the month look with `textColor`). Projects and backups without it keep `#263c4b`; no schema change.
- Tests: new `tests/plain-color.cjs` (row only for plain, 7 swatches + custom, one row and fits, preview/home card pixel colors, auto text color and its undo, saved look, cancel keeps the saved look).
- NOT RUN: physical iPhone (native color picker for the custom swatch).
- Cache: `sofar-shell-20261222-plain-color`.

# Current verification — Smoother, iOS-style intro pages; softer home background label (2026-12-22)

User request: the intro animation looked choppy; check the frames and make it smooth and iPhone-like. Also a softer label than "배경".
- Frame check (CDP screencast, 393×852, also at 4× CPU throttle): before, each page change re-rendered the whole screen (backdrop, header, dots and button blinked), the two pages crossfaded on top of each other, and the calendar card started its entrance before its canvas was drawn, so it slid in empty and the picture popped in. The backdrop was a live `filter: blur(34px)` over the full screen.
- Now: the backdrop is a pre-blurred 288-byte image (`intro-bg.webp`, no live blur). Header, dots and button stay; only the page content slides, both pages side by side like an iOS pager (`cubic-bezier(.32,.72,0,1)`), with no overlap. The page follows the finger, settles back on a short drag, turns past a quarter of the width or on a quick flick, and only stretches a little past the first and last page. The artwork waits for its first frame before its entrance plays (fallback after 0.9s). The first page fades in from the start screen. Reduced motion changes pages at once.
- Rapid taps: a page still leaving is removed before the next turn (no stacked pages). Focus stays on the button that turned the page; after a swipe it moves to the new page.
- Home: the button reads 배경 꾸미기 (label "12월 배경 꾸미기"); fits at 320px.
- Tests: new `tests/intro-motion.cjs` (no live blur, chrome kept across turns, two pages during the slide, drag follows the finger, short drag settles, long drag turns, rubber band at the end, reduced motion). `swipe-intro` and `redesign-v1` wait for the slide to finish before reading the page.
- NOT RUN: physical iPhone. Frame smoothness on device is not measured.
- Cache: `sofar-shell-20261222-intro-motion`.

# Current verification — Home: change the month's background before adding photos (2026-12-22)

User request: on the screen where the month is chosen, add a way to change only the background, so the background comes first and the photos fill it afterwards.
- Home: a 배경 button on the month line (right of "2026년 12월 · 이번 달", ≥48px, label "12월 배경 바꾸기"). It opens the same background sheet as the editor (이번 달 풍경 / 단색 / 사진 선택, drag and pinch, brightness) for the selected month, with no calendar needed.
- 적용 keeps the look for that month only (localStorage `lookback.monthLook`, per year-month; a chosen photo is an asset in IndexedDB owned by `home-YYYY-M`; no schema change), redraws the home card, and shows a short toast. Choosing the defaults again clears the entry.
- A calendar made for that month (day picker from home, or photos added on the web) starts with the look; the day picker preview shows it too. Existing calendars are not changed.
- Cleanup: a photo chosen and then cancelled, or replaced, is removed unless a calendar uses it; deleting a calendar keeps the photo the month's look still uses. If a look's photo is missing, the home card falls back to the month's scenery.
- Tests: `tests/home-background.cjs` (new) checks the button position and label, one-screen home, plain background saved and redrawn, per-month scope, cancel removes the photo, photo look carried into a new calendar from the day picker, and the photo kept after that calendar is deleted.
- NOT RUN: physical iPhone (photo picker for the background file input inside the app shell).
- Cache: `sofar-shell-20261222-month-background`.

# Current verification — Day picker: larger photos, one-line heading, rolling date, grid switch scrolls away (2026-12-22)

User feedback (real iPhone): the photo cards in the day picker were small; keep the 넘겨 보기 / 모아 보기 buttons where they are, tighten the spacing, enlarge the photos without hiding the scrub bubble, drop the "사진 N장 · …" line (the count is already under the card), make the date change roll only the digits and then the weekday in both views, and in the grid let the view switch scroll away for more room.
- Heading: one 48px line — date and weekday, a small hint chip (눌러서 펼쳐 보기 / 고르면 다음 날로 / 길게 눌러 크게 보기 / 고르면 바뀌어요, or the 크게 보고 맞추기 button on a chosen day), arrows.
- Spacing: calendar 16 · switch (46px) · heading · photos; scrub bar 8 above the footer. Cards: 76 → 135px on a 393×852 iPhone (simulated notch 59/34), 90 → 109px on SE, 130 → 189px on Pro Max. The scrub bubble floats over the date captions, never over the cards.
- Motion: the changed digits roll (right digit first), the weekday rolls 90ms later, "일" stays still; the old text rolls out in a copy placed outside the heading, so the heading text stays clean. Grid: the heading rolls when the new photos come in and only the photos slide (swipe also moves only the photos).
- Grid: the view switch is part of the scrolling area; the day heading stays pinned; changing the day keeps the switch tucked away if it was scrolled out.
- Tests: `tests/daypick-layout.cjs` (new) checks the one-line heading and chip, the switch position, card size at 393×852 with the notch, bubble vs cards, the digit/weekday roll and clean heading text, grid scroll/pin/keep-tucked and the fixed switch in the flow view. Updated: day-picker (grid swipe moves the photos, chip text), photo-frame (crop chip), motion-pass (roll runs on the digits), settings-native (weekday selector).
- NOT RUN: physical iPhone (scroll feel, Safari rendering of the clipped roll).
- Cache: `sofar-shell-20261222-daypick-layout`.

# Current verification — English copy rewrite (2026-12-21)

User feedback: the English text was long and read like a translation. Rewrote ~150 entries in `src/en.js` to iOS English conventions: short Title Case buttons (Export Backup, Replay Intro, Fill Manually, Auto-Place by Date), one-line sentence-case hints (Tap to edit · Drag to move or delete), short toasts (Placed by date taken. / Photo deleted. Tap Undo to restore.), shorter onboarding (Sorted by day. Pick one each. / Style it. Share it. Month wrapped.) and home line (Your month, one photo a day.). Permission prompt text shortened. `tests/english.cjs` passes (27 screens, no Korean, no misses, no clipping, one-screen fit at 375×667). Korean unchanged. Cache: `sofar-shell-20261221-english-copy`.

# Current verification — English version (2026-12-21)

User request: a full English version.
- Language follows the device: Korean when the first preferred language is Korean, English otherwise. In the iPhone app the native shell injects the app's own localization (`Bundle.main.preferredLocalizations`), so the iOS per-app language (Settings › Lookback › Language) switches the web screens too. `?lang=en|ko` overrides it for checks. No in-app language switch.
- Mechanism: Korean source text stays the key (`tr('…')`, tagged `tr\`…${n}…\``); `src/en.js` holds ~550 English entries (strings with `{0}` placeholders, or functions for month names and plurals). Missing entries fall back to Korean and are collected in `__i18nMissing`.
- Covered: onboarding, home, month picker, settings, privacy policy (English text), licenses, day picker (dates, spread day, grid, commit), editor and its sheets, save results, records and delete dialog, toasts and errors (including the photo plugin's messages), web install help, iPhone photo-picker tip, the static loading shell. Weekdays/months/time use English formats (`en-US`).
- iOS: permission prompts localized (`en.lproj` / `ko.lproj` `InfoPlist.strings`), `CFBundleLocalizations` ko+en, development region en (fallback English like the web). `/privacy.html` carries Korean and English.
- Tests: `tests/english.cjs` (new) walks 27 screens at 375×667 in English and fails on any visible Korean text or attribute, any missing entry, clipped labels, or screen pages on one-screen pages. Unit `tests/i18n.test.mjs` checks placeholders. Browser tests pin Korean through `LANG`; unit tests through `tests/setup-ko.mjs`. Korean behavior unchanged (all existing tests pass).
- NOT RUN: Xcode build of the new `LookbackBridgeViewController` and `InfoPlist.strings`, physical iPhone language switching, English App Store screenshots.
- Cache: `sofar-shell-20261221-english`.

# Current verification — Settings review: privacy policy, open-source licenses, version in the footer, AGPL font removed (2026-12-21)

User question: is this settings screen really the best? Compared with how iOS apps usually lay out settings (grouped rows, value + chevron, an About group with the privacy policy and acknowledgements, version at the bottom).
- Kept: grouped rows, photo access status with its actions (app), backup/restore, web-only install help, intro replay. No "defaults" section: ratio and day view are remembered where they are used.
- Added: 개인정보 처리방침 (in-app page) and 오픈소스 라이선스 (Pretendard, Cormorant, exifr, mp4-muxer; Capacitor in the app only). The same policy text is published at `/privacy.html` for the App Store privacy policy URL (one source: `src/legal.js`). The policy states only what the code does: no account, no collection, no analytics/ads, photos and calendars stay on the device, files leave only when the user saves/shares, the web host may keep standard access logs.
- Moved: version from a row to the footer ("Lookback 0.1.0 · 만든 사람 홍용주"). Footnotes shortened to one line; the web privacy footnote moved into the policy.
- Removed: `font.otf` (URW, AGPL) and its license from the app bundle and service-worker cache; only the design-review prototype used it, which now uses the bundled Cormorant (OFL).
- Fit: web and app (limited access, the most rows) settings fit one 375×667 screen without screen pages; rows stay ≥48px (compact spacing below 700px height). Privacy policy uses the existing screen pages (1 / 2) at 375×667.
- Tests: `tests/settings-native.cjs` checks the new rows, version format in the footer, one-screen fit at 375×667, privacy/licenses navigation and content, Capacitor listed only in the app, and `/privacy.html` served.
- NOT RUN: physical iPhone, App Store Connect submission. A support contact for the policy is not added (needs the owner's decision).
- Cache: `sofar-shell-20261221-settings-legal`.

# Current verification — introduction page 2: tap a date, its photos spread out, pick one, it drops into the calendar (2026-12-21)

User feedback: the introduction did not make it clear that a date's photos spread out and that you pick one from there.
- Page 2 now plays four beats per date, on a loop: a tap ripple on the date stack → that day's 3–4 example photos fan out over the row (other dates dim, the label reads "12.N · 한 장만 톡") → a tap on one photo (ring, others dim) → the rest fold back into the stack, the chosen photo flies into its day on the real rendered calendar, the stack shows it with a tick. Body copy: "펼쳐서 한 장 누르면 그날 칸에 쏙." The loop restart now fades the calendar out and in instead of blanking it.
- Reduced motion: the finished state only (three ticks, picked photos on the stacks and in the calendar). Leaving the page cancels timers/animations and removes the fan.
- tests/redesign-v1.cjs waits for the fanned photos (.sort-fan) and a completed date. Unit 44/44; all 21 browser tests pass. Screens checked at 393×852 and 320×568 (fan fits the row on the small screen).
NOT RUN: iPhone Safari / the Capacitor app.

Exact deployment marker: `sofar-shell-20261221-intro-tap-cue`.

---
# Current verification — introduction page 2: photos sorted by date, one tap fills the calendar (2026-12-21)

User request: the introduction should show that photos are already split by date and that the calendar fills from there with a tap.
- Page 2 is now "날짜별로 모인 사진, 하루 한 장만 골라요." Example date stacks (12.5 · 4장, 12.14 · 6장, 12.26 · 3장) sit above a real rendered 3:2 calendar. In a loop, each stack lifts, its photo flies into that day's cell (position from core.geometry), the cell fills and the stack gets a tick. Reduced motion shows the finished state with no movement. Leaving the page cancels timers and animations.
- Page 3 merges customising and saving: "꾸미고 저장하면, 이번 달 결산 끝." Page 1 is unchanged. The old stamp-pair page was removed. Example images only (intro-photos sprite), labelled 예시.
- tests/redesign-v1.cjs: the page-2 check now asserts 3 date stacks, the copy, a flying photo, at least one completed stack and a changed calendar canvas. Unit 44/44; all 21 browser tests pass. Manual checks: reduced motion (3 ticks, no flight), leaving mid-flight (no leftover elements), re-entering restarts.
NOT RUN: iPhone Safari / the Capacitor app.

Exact deployment marker: `sofar-shell-20261221-intro-by-date`.

---
# Current verification — open day runs in time order; the axis follows the row (2026-12-21)

User feedback from the iPhone (143 photos in a day): scrolling the photos did not move the time axis to the photo's time.
- Cause: each day's list is ordered favourites first (then non-screenshots, then time) for the grid. The open row used that order while the axis is a clock, so the handle jumped back and forth (a 9:17 PM favourite sat 33rd and the next photo was early afternoon). The open row now runs in capture-time order (favourites keep their heart; grid and card cover unchanged), and the axis reads the row's tracked centre instead of querying the .center class.
tests/day-flow.cjs: open day 2 (favourite taken at 12:00) → it sits 4th; scrolling the row to photos 3, 5, 2, 4 moves aria-valuenow, the handle (±2px of that photo's tick) and the highlighted tick. Fails on the previous build. Unit 44/44; all 21 browser tests pass.
NOT RUN: a real iPhone day with 143 photos.

Exact deployment marker: `sofar-shell-20261221-time-order`.

---
# Current verification — open day: time axis with a small preview (2026-12-21)

User feedback from the iPhone: the thumbnail strip under an open day sliced 34 photos into thin strips ("징그러움"). Four options were mocked (dots, 7 thumbnails, time axis, slider); the user chose the time axis + a small preview.
- The strip is replaced by a time axis: one thin tick per photo at its capture time (bunches = busy hours), hour labels under the line (step 1–6 h so at most 4 labels), handle on the current photo. Dragging jumps to the photo nearest in time; the bubble shows a 40px preview + "오후 3:19 · 21 / 34"; the caption under the middle photo steps aside while dragging. Photos without a time fall back to even spacing.
tests/day-flow.cjs: 6 ticks in time order, ≥2 hour labels, no sliced strip, preview image in the bubble while dragging, caption hidden while dragging, drag to the last tick → 6 / 6 with the handle on it. Unit 44/44; all 21 browser tests pass.
NOT RUN: an iPhone day with hundreds of photos.

Exact deployment marker: `sofar-shell-20261221-time-axis`.

---
# Current verification — date cards with fan-out, fast-scroll bar; home slogan (2026-12-21)

User feedback from the iPhone: "사진이 많으니 스크롤이 불편함. 날짜로 스크롤하고, 날짜를 누르면 펼쳐져서 사진을 스크롤. 빠르게 넘길 수 있는 아래 내비게이션 바." / "어느 달을 남길까요?" → slogan.
- 넘겨 보기 now has two levels. Dates: one stacked card per day with photos (cover = picked photo, else the first non-screenshot), date + count under it, same arc/glow. Tap a card → that day's photos fan out from the card (spring, staggered). Picking a photo flies it into the calendar, folds back to the cards (the card shows the pick with a check) and glides to the next open day. ‹ › or a calendar tap while open opens that day in place. 날짜 button returns to the cards.
- Fast-scroll bar under the row: day scale for the month (bar height ∝ √photos, picked days in accent, handle on the current day; drag/tap jumps with a "12.14 · 6장" bubble and a tick haptic; arrow keys step days). When a day is open: thumbnail strip of that day (drag to jump, current cell raised) + "‹ 날짜".
- Fix found while testing: the arc transform on the scroll-snap items made Chromium snap ~18px short on narrow screens and made a half-pixel centre flip-flop forever (1028↔1029). The transform now sits on an inner .flow-body and sub-pixel offsets are treated as centred.
- Home title "어느 달을 남길까요?" → "하루 한 장, 돌아보는 한 달" (user's choice).
tests/day-flow.cjs rewritten for the two levels (8 cards not 26 photos, stack layers, arc, scale drag + bubble + handle position + keys, fan-out with 6 photos and strip jump to 6/6, ‹ › while open, 날짜 back, pick → fold → next day + picked card/tick, long-press pick, view switch, commit [3,9], touch scroll and touch scale); motion-pass.cjs opens a card before picking and checks the fan-out runs (none with reduced motion). Unit 44/44; all 21 browser tests pass.
NOT RUN: the feel of the fan-out and the scale drag on a real iPhone with hundreds of photos in a day.

Exact deployment marker: `sofar-shell-20261221-date-stacks`.

---
# Current verification — app-only settings, credit, day heading size (2026-12-21)

User feedback from the iPhone: "5일 토요일 부분 이상함" / "앱에서는 필요 없는 설정(홈 화면 설치 안내, 아이폰 사진 선택 안내) 지우고 필요한 설정으로 다시 구성" / "만든 사람·카피라이트".
- Day heading: the weekday rule `.daypick-day-head h2 span` also matched the number span, so "5" was 16px grey while "일" was 24px. Now only the weekday is small; "5일" is one size.
- Settings in the iPhone app (native photo plugin present): 사진 (사진 접근 with live status — 전체 허용 / 선택한 사진만 / 꺼짐 / 제한됨 / 아직 묻지 않음 — tap opens iOS Settings, or asks when not asked yet; 보이는 사진 바꾸기 only when limited), 기록 보관 (백업 파일 저장, 백업에서 복원, iPhone-specific note), 정보 (소개 다시 보기, 버전 from package.json). Status refreshes when the app comes back to the foreground. Web keeps 홈 화면 설치 안내 and 아이폰 사진 선택 안내 under 앱처럼 쓰기.
- Settings stays one screen on 375×667 and larger (the decorative intro line was dropped and notes shortened to make room for the credit); 320×568 still splits into 2 pages as before.
- Credit footer on both: "Lookback · 만든 사람 홍용주" and "© 2026 Yongju Hong. All rights reserved."
New tests/settings-native.cjs: web rows + credit + version; app hides the two web-only rows, shows status per permission (authorized / limited / notDetermined → tap asks → 전체 허용), tap opens settings (mock call), rows ≥48px, day heading number size = 일 size. Unit 44/44; all 21 browser tests pass.
NOT RUN: opening iOS Settings and the limited-library sheet from the settings page on an iPhone (the day picker already uses the same plugin calls).

Exact deployment marker: `sofar-shell-20261221-settings-app`.

---
# Current verification — subtle centred dots; calmer large view (2026-12-21)

User feedback: "점이 너무 도드라짐. 은은하게, 조금만 더 잘 보이게, 대칭적으로, 아이폰에서 자주 쓰는 방식으로. 크게 보기도 마찬가지."
- Dots (picker calendar and its large view): the white dot on a dark ring is replaced by an iPhone-Calendar-style dot — small (≈0.4× the date font), in the calendar's text colour, centred under the date number (landscape left-aligned dates included), soft shadow only for legibility on bright photos.
- Large view (크게 보고 맞추기): iOS Photos crop look — outside the frame dimmed 50% (was 65%), a thin 1px frame line with short white corner brackets (round shapes: line only), thirds grid shown only while a finger is on the photo. Actions laid out symmetrically: hint line, one primary button, then 선택 취소 | 원래대로 as an equal two-column row (원래대로 dimmed/disabled until something changes, instead of popping in).
tests/photo-frame.cjs now checks each dot is small (≤12% of a cell) and centred under its number (±1.5px) on days 2, 3, 5, 9, 14 — this fails on the previous dot; 원래대로 checked via disabled state. Unit 44/44; all 20 browser tests pass.
NOT RUN: how the dot reads on the user's own photos on an iPhone; pinch in the large view on an iPhone.

Exact deployment marker: `sofar-shell-20261221-subtle-dots`.

---
# Current verification — stronger photo dots; large view with framing (2026-12-21)

User feedback from the iPhone:
1. "사진이 있는 날의 점이 더 도드라지게" → the dot is now white, ~1.7× larger, on a dark soft ring (was a pale accent dot that blended into blue skies). Same on the large calendar.
2. "사진 크게 보기로 원하는 부분을 확대하거나 설정" → the long-press view now shows the whole photo large with the calendar-cell frame fixed in the middle (shape/ratio of this calendar, 4:3 for landscape calendars, round for circle). Pinch (or wheel/arrow keys) zooms, drag moves; what is inside the frame goes on the calendar. 이 사진 고르기 picks with that framing; on a picked day the head shows "고른 사진 · 크게 보고 맞추기" → 이대로 넣기 / 선택 취소 / 원래대로. The framing appears on the picker calendar right away and is kept as the placement crop when 달력에 넣기 creates the editor project.
- Fix found while testing: the long-press release guard swallowed a tap on the button within 350ms of moving the photo when the view was opened by button; the guard now applies only to the long-press release.
New tests/photo-frame.cjs: white dot pixels, head button ≥44, large view size, drag + zoom, 원래대로 visibility, calendar pixels change after 이대로 넣기, "맞춘 사진" label, editor placement keeps zoom > 1.3. Unit 44/44; all 20 browser tests pass.
NOT RUN: two-finger pinch inside the view on an iPhone, full-resolution photo sharpness of a zoomed crop in the export.

Exact deployment marker: `sofar-shell-20261221-photo-frame`.

---
# Current verification — tap a date on the calendar to go there; view switch under the calendar (2026-12-21)

User feedback from the iPhone:
- "달력을 누르면 확대되지 말고 바로 그 날짜로 이동" → a tap on the picker's calendar now goes straight to that date (photos below, pick/change right there; the cursor glides). A date without photos shows "N일에는 찍은 사진이 없어요" (or "‘앨범’에 N일 사진이 없어요") and stays put; tapping the current date pulses the cursor. First-time hint now says "날짜를 누르면 바로 이동".
- The large calendar view is still there: two fingers apart on the calendar (direct pinch, no button), or Enter/keyboard activation of the calendar.
- "표시한 버튼이 너무 떨어져 있어 눈에 안 들어옴" → the lone 모아/넘겨 보기 icon in the top-right corner is replaced by a labelled segmented switch "넘겨 보기 | 모아 보기" right under the calendar (sliding pill). Compact sizing below 700px height.
Tests: day-picker.cjs (tap 14 → day 14, no zoom; tap 4 → toast and stays; tap 9; pinch → zoom; keyboard → zoom), day-flow.cjs (switch sits ≤24px under the calendar, no corner icon, tap 5 → day 5 centred in the row), motion-pass.cjs (switch icon + pill slide). Unit 44/44; all 19 browser tests pass.
NOT RUN: real iPhone tap accuracy on small 16:9 calendars, two-finger gesture in WKWebView.

Exact deployment marker: `sofar-shell-20261221-tap-date`.

---
# Current verification — album filter in the day picker (2026-12-21)

Request: pick an album (Favorites, my albums, shared albums) and see its photos by day.
- Header title of the picker is now a button: "12월 사진 고르기 / 모든 사진 ⌄". It opens an 앨범 sheet: 모든 사진, 즐겨찾기, 나의 앨범, 공유 앨범, each with cover photo and photo count; albums without photos are left out.
- Choosing an album reloads the month from that album only (PhotoKit `fetchAssets(in:)` with the same month/image predicate). Picks made before switching are kept, so days can come from different albums. The choice is remembered (`lookback.album`).
- Album with no photos this month: "‘가족’에 12월 사진이 없어요" with 모든 사진 보기 / 다른 앨범 고르기. A remembered album that no longer exists falls back to all photos with a toast.
- App builds without the new native method keep the plain title (old app + new web bundle cannot happen in one install, but the call is guarded).
- Native: new `albums()` (smartAlbumFavorites, albumRegular, albumCloudShared; image count, newest photo as cover) and `monthPhotos({album})`. Swift written against the iOS 16 SDK names; NOT compiled here (Linux).
- Also fixed: the day cursor could show for 200ms while the home calendar copy was still flying in (its fade-in animation overrode the hidden state). motion-pass.cjs now samples every frame of that flight; the check fails on the old code and passes now.
New tests/album-filter.cjs: header label and ≥48 target, sheet rows/groups/counts/covers, album-only days, picks kept across switch, empty album state, remembered choice, deleted album fallback, no album UI without the native method. Unit 44/44; all 19 browser tests pass.
NOT RUN: real PhotoKit albums on an iPhone (shared-album dates, large libraries, limited access), Xcode build.

Exact deployment marker: `sofar-shell-20261221-album-filter`.

---
# Current verification — iOS build fix: PhotosUI import (2026-12-21)

First Xcode build on the user's Mac failed: `LookbackPhotosPlugin.swift:65 Value of type 'PHPhotoLibrary' has no member 'presentLimitedLibraryPicker'`. That method is declared in PhotosUI, not Photos; added `import PhotosUI`. Native-only change, web app unchanged (no service worker bump).
Rest of the plugin re-read against the iOS 16 SDK API names; nothing else found. NOT RUN here: Xcode build (Linux container); the user rebuilds on the Mac.

---
# Current verification — smoother motion: no stalls during transitions (2026-12-20)

Profiling (Chromium, CDP, 390×844) showed the stutter came from background work, not from the animations:
- The export warm-up (pre-rendering the image and pre-encoding the video so 저장/공유 is instant) ran on the main thread exactly when the editor opened and when a sheet opened: long tasks of 106/54/74/108ms during 달력에 넣기 → editor, 173ms when a sheet opened.
- Fix: the warm-up waits while a finger is down and for a short quiet window after touches, scrolls, page changes, sheet open/close and the flying calendar; the video warm-up yields after every frame and pauses while the user is moving. Saving and sharing on demand are unchanged (no pause).
- 달력에 넣기 → editor: the editor paints its canvas after the flying calendar lands (520ms), and the destination stays hidden during the flight, then cross-fades in under the copy (240ms) instead of popping.
- Picker: the current-day outline is now one layer over the calendar that glides from date to date (.34s) instead of being redrawn into the image on every day change; day changes no longer repaint the calendar.

Measured (tests' mock library, same script before/after): 달력에 넣기 → editor long tasks 106/54/74/108ms → one 56ms, worst frame 100 → 50ms; sheet open 173ms long task → none, every frame 17ms. Flow scroll, pick, view toggle, preview zoom: 17ms frames.
Video warm-up still completes in the background (encoder started ~3s after entering the editor when idle).
motion-pass.cjs extended: the cursor sits on a date cell, stays one element across day changes, glides (transform transition) and ends on day 5. Unit 44/44; all 18 browser tests pass.
NOT RUN: iPhone feel in WKWebView (timings on a phone CPU differ from desktop Chromium).

Exact deployment marker: `sofar-shell-20261220-motion-smooth`.

---
# Current verification — motion pass: design unchanged, movement only (2026-12-20)

Reference: "디자인은 그대로 움직임만 바꾸기" (13 motions). Mapped onto Lookback:
- 01 버튼 눌림: buttons press in 80ms and spring back slightly past rest (`--spring`, .46s); photo tiles press to .96.
- 02 탭 밑줄: option groups in sheets (shape, ratio, colour, background, motion, date…) send a highlight ring from the old choice to the new one (.42s) and the new choice springs; `.segmented` controls get a sliding pill (export tabs; that page is not reachable from the current UI).
- 03 숫자 카운트: the picker's day number rolls up/down with the direction of travel; the 달력에 넣기 count rolls.
- 04 카드 펼치기: home month card → the picker's calendar, and the picker's calendar → the editor canvas, fly as one piece (pixel copy, .46s) while the new screen fades in instead of sliding. The picker now shows the calendar already while photos load; re-renders carry the calendar's pixels over (no blank frame, also on 모아/넘겨 보기 switch).
- 07 아이콘 변신: the check mark draws itself on pick; the 모아/넘겨 보기 icon turns into the other one.
- 08 펼쳐지는 버튼: the commit button is the same element from grey hint to button; its fill/colour transition and it springs once on the first pick.
- 10 정렬 이동: keyed items (tray photos, calendar records, recent items) slide from their old place on re-render; newcomers grow in. Helper verified directly (survivors translate from old offsets, newcomer scales from .6); no existing scenario reorders a list, so in-app reorder was not exercised end to end.
- 12 중간에 되돌리기: closing the long-press preview while it is still opening reverses that animation from where it is. All helpers measure the on-screen box, so a tap mid-animation continues from the current position.
- Already present before this pass: 09 direction-aware moves (pages, days, months), 11 drag target highlight, 13 drag-to-trash undo. Not applied: 05 magnetic button and 06 cursor light (need a mouse hover; the product is an iPhone app).
- Fix found by the new test: scrolling the date row during the 0.9s auto-advance did not update the day until the next scroll; the day now updates when the lock ends.
- Reduced motion: no flying copy, no ring, no rolls; everything still works.
New tests/motion-pass.cjs (normal + reduced motion): card copy flies and the picker fades in (no slide), spring timing on buttons, check draw, same commit node + count, day roll, icon turn, pixels kept across re-render, preview close reverses (playbackRate −1), commit copy into the editor, highlight ring on shape change, no leftovers. Unit 44/44; all 18 browser tests pass.
NOT RUN: iPhone feel of these motions in WKWebView.

Exact deployment marker: `sofar-shell-20261220-motion-pass`.

---

# Current verification — date flow on an arc (2026-12-19)

Owner feedback: the reference rolls photos on an arc, smooth and natural — care for the animation and UI.
- The row now rides a dial whose centre is below the screen (radius 2× the row width): each photo is placed on the circle (`translate` by R·sinθ−dx, R·(1−cosθ)) and leans with it (`rotate` 0.75θ), plus a small `rotateY` toward the middle, scale down to .74 and fade to .52 two photos away. Neighbours sit ~30px lower and lean ~±10° (390px wide). Reduced motion keeps the arc but drops the 3D lean. All scroll-linked (native momentum + snap), no timers.
- A soft blurred light behind the middle photo takes that photo's average colour (6×6 sample of the thumbnail) and cross-fades in .7s.
- A selection haptic ticks once per photo passing the middle (≥45ms apart, not during programmatic scrolls), like the iOS picker wheel.
- Space: the row reserves 11% of its width below the middle for the arc; photos are up to 56% of the width (wide photos capped at 62%); deeper shadow on the middle photo.
- Fix: the far-away previous middle photo kept its `center` mark after a long jump.
tests/day-flow.cjs adds: neighbours lower than the middle by >8px, lean left −/right +, middle upright, light tinted. Unit 44/44; all 17 browser tests pass.
NOT RUN: iPhone feel (60/120Hz smoothness, snap, haptic rhythm) in WKWebView.

Exact deployment marker: `sofar-shell-20261219-day-flow-arc`.

---

# Current verification — date flow in the day picker (2026-12-18)

Owner request (with FlipYear reels as reference): photos split by date so they can be browsed and picked easily — borrow the design/function.
- New default view **넘겨 보기** in the iPhone day picker: every photo of the month in one horizontal row, day by day, with the date (M.D) and time under each photo. 8px between photos of a day, 24px between days. Scroll-snap centres one photo; it is larger and flat, side photos turn slightly and fade (`perspective rotateY ±22°`, scale ≥ .84; reduced motion: scale only). A ▲ marks the middle.
- The middle photo's day is the current day: the day title, a haptic tick and (after 160ms) the calendar preview outline follow it. ‹ › and the large-calendar date tap scroll the row to that day (the day's pick if any, else its first photo).
- Tapping any photo picks it for ITS day (side photos too), with the existing fly-into-calendar and auto-advance to the next open day. One photo per day. Long-press preview works in the row and picks for that photo's day.
- **모아 보기** (the previous 3-column grid of one day) stays one tap away (header right); the choice is kept in `lookback.dayView`. Thumbnails load for the current day and two days either side (480px in the row).
- Fix found while building: per-frame tilt writes made Chromium re-snap by a sub-pixel forever, so the preview never updated; updates now skip scroll changes under 1.5px.
- Short screens (≤700px high) shrink the preview in this view so the row keeps room; the head hint uses keep-all.
New tests/day-flow.cjs (390×844, 320×568, touch): default view, 26 photos in 8 day groups, gaps 8/24, middle larger than neighbours, ≥48px targets, no overlap with the marker/footer, scrolling sets day + preview, arrows, pick + advance, side photo goes to its own day and replaces that day's earlier pick, view toggle keeps picks/day and focus, long-press pick, commit places days 3/9/14, touch drag scrolls the row without swiping the section. tests/day-picker.cjs now runs in 모아 보기. Unit 44/44; all 17 browser tests pass.
NOT RUN: iPhone scrolling feel, snap and haptics in WKWebView; Swift unchanged.

Exact deployment marker: `sofar-shell-20261218-day-flow`.

---

# Current verification — video export fallbacks for iPhone (2026-12-17)

Report: "영상이 안만들어져". Not reproducible in Chromium (all video tests pass), so the fix targets iPhone failure points without iPhone access:
- iPhone/iPad (Safari or the app's WKWebView): video starts at 1080p (`formats`), not 4K (`imageFormats`, 2160×3840 for 9:16); desktop keeps 4K first. No background video pre-encode on iPhone (it started a 4K encode right after opening the editor).
- `encodeVideo` tries each size in order (4K → 1080p → 720p on desktop; 1080p → 720p on iPhone) and retries smaller when configure/encode fails. If WebCodecs is missing or every size fails, it records the canvas in real time with MediaRecorder at 1080p (MP4 where supported, else WebM). If nothing works the toast says "영상을 만들지 못했어요 … (size Error: message)" so the cause can be reported. Empty outputs (<1KB) count as failures. Bitrate 0.25 → 0.2 bits/pixel/frame (min 8 Mbps).
- iPhone app: videos over 2MB go to native code in 3MB base64 pieces (`appendFile`, new in LookbackPhotos Swift) and `shareFile` shares the written file; an older app build without `appendFile` falls back to the single-message path.
- File names use the real type (.mp4/.webm); preview/sheet treat any video/* output as video.
New tests/video-fallback.cjs (Chromium, ffprobe): iPhone UA → H.264 1080×1920 with no pre-encode; 4K configure failure → 1080×1920; no VideoEncoder → MediaRecorder MP4 H.264 1080×1920; nothing available → clear error; app share in 5 pieces that add up to the exact file size. Unit 44/44; all 16 browser tests pass.
NOT RUN: iPhone Safari/WKWebView encoding, Swift build of `appendFile`.

Exact deployment marker: `sofar-shell-20261217-video-fallback`.

---

# Current verification — calendar scale between the original and the enlarged one (2026-12-17)

Owner feedback after the enlargement: "조금 더 작게".
- `geometry()`: grid width landscape .92 → .88, tall .96 → .94, square-ish .95 → .92 of W; fill landscape .90 → .84, tall .92 → .90, square-ish .92 → .86 of H. Reduced title/gap proportions kept.
- Photo width share (Dec 2026) original → enlarged → now: 3:2 9.3 → 11.3 → 10.5%, 16:9 7.8 → 9.5 → 8.9%, 9:16 11.8 → 12.3 → 12.1%, 4:5 10.1 → 12.2 → 11.8%, 1:1 8.1 → 10.2 → 9.5%. 6-row month (Nov 2026) fits in every ratio.
Tests: unit 44/44; all 15 browser tests pass.
NOT RUN: iPhone.

Exact deployment marker: `sofar-shell-20261217-calendar-scale-mid`.

---

# Current verification — calendar fills more of the picture (2026-12-17)

Owner feedback: the calendar takes too small a share of the image, so photos are tiny.
- `geometry()` proportions only (same layout, same photo aspect, crops unaffected):
  - Landscape (3:2, 16:9): grid 84% → 92% of width, vertical fill 76% → 90%, title/weekday gaps reduced, centred (+1% H) instead of pushed down 5%.
  - Square-ish (4:5, 1:1): grid 94% → 95%, row 1.42 → 1.28 cells, title/gaps reduced (.13/.10/.065/.07 W → .115/.045/.05/.025 W), fill 88% → 92%, centred vertically.
  - Tall (9:16): grid 94% → 96%, rows 9.25 → 8.6 cell-heights per month, fill 92%.
- Photo width as share of image width, 5-row month (Dec 2026), before → after: 3:2 9.3% → 11.3%, 16:9 7.8% → 9.5%, 9:16 11.8% → 12.3%, 4:5 10.1% → 12.2%, 1:1 8.1% → 10.2%. Photo area share: 3:2 29.9% → 44.6%, 4:5 25.2% → 37.0%, 1:1 20.2% → 32.1%. 6-row month (Nov 2026) checked: all ratios fit, no clipping.
Tests: unit 44/44; all 15 browser tests pass. drag-trash.cjs now dismisses the undo toast before the move step (at 320×568 the toast covered day 2 of the larger calendar).
NOT RUN: iPhone.

Exact deployment marker: `sofar-shell-20261217-bigger-calendar`.

---

# Current verification — iOS-like motion and haptics (2026-12-15)

Owner feedback: moving a photo and the popup shown while holding a photo feel stiff; make motion feel like iOS.
- Editor drag (calendar photo or tray photo): the text popup card (rebuilt on every target change, images reloading) is replaced by the photo itself lifting (spring scale-in, shadow) and following the finger 1:1 above the touch point, with a small label pill ("9일로 이동" / "9일 사진과 바꾸기" / "놓으면 삭제"). The source cell dims, the target outline glides between cells, the trash fades/springs. On drop the photo settles into the target cell (280ms UIKit-like deceleration), springs back to its origin when dropped nowhere, or shrinks into the trash. The move toast is replaced by a screen-reader announcement; the delete toast (with undo) stays.
- Day picker: a pick pops the tile and check (spring), the photo flies into its calendar cell before the preview repaints, then the next day slides in (old content out 150ms, new in 360ms, direction-aware). Days can be swiped left/right with the finger (rubber-band at the ends, velocity or 64px threshold; edge back-swipe zone left alone). Long-press (450ms) opens a blurred preview of the photo (from the tile, larger native image loaded) with the date/time and one action "이 사진 고르기"/"선택 취소"; release does not dismiss or press it; tap outside / Escape / back closes back into the tile.
- iOS system image callout and text selection are off on photo surfaces; Capacitor `ios.allowsLinkPreview: false`.
- Haptics via @capacitor/haptics 9.0.0 (iPhone app only; silent on the web): light on lift/pick/drop, selection tick on target or day change, medium on trash/long-press, success on delete and when every day is picked.
- Motion tokens unified: ease-out cubic-bezier(.32,.72,0,1), spring cubic-bezier(.34,1.4,.64,1), 180/320/440ms; toast is a blurred material that springs down and lifts away; confirm dialog pops with a spring. All new motion respects prefers-reduced-motion.
Tests: unit 44/44; all 15 browser tests pass. day-picker.cjs adds an iPhone-like touch block (swipe follows the finger, short swipe springs back, rubber-band, long-press preview stays after release and does not pick, 고르기 picks, haptics recorded, no callout). drag-trash.cjs adds a move: lift label, source hole, target outline, lift above the finger, settle, no move toast, announcement, haptics. `npx cap sync ios` registers CapacitorHaptics in CapApp-SPM.
Pre-existing: tests/polish-v6.cjs and tests/touch-drag.cjs already fail on main (they wait for a removed home file input); not changed.
NOT RUN: iPhone feel of springs/haptics, Swift build of the haptics package.

Exact deployment marker: `sofar-shell-20261215-ios-motion`.

---

# Current verification — large calendar view: zoom only, no rotation (2026-12-15)

Owner feedback: do not turn the calendar; just enlarge it.
- The enlarged view is always upright. Landscape calendars (3:2, 16:9) open zoomed in (min(2, stage height ÷ fitted height)) centred on the day being picked; portrait ratios open fitted. Pinch out to see the whole month, pinch in up to 4×, one finger pans when zoomed. Hint: "두 손가락으로 벌리면 더 크게, 오므리면 전체가 보여요". The "휴대폰을 옆으로 돌려서 보세요" line and all rotation code are removed.
- Enlarged canvas density raised (up to 4× CSS pixels) so 2× zoom stays sharp on a 3× iPhone screen. Entrance animations aligned at .24s.
tests/day-picker.cjs: not rotated (computed matrix), starts ≥1.5× around the current day, stage on the 16px line, pinch-out (wheel) returns to 1×, then date taps at 1×. Unit 44/44; all 15 browser tests pass.
NOT RUN: iPhone/WKWebView pinch feel, Xcode build.

Exact deployment marker: `sofar-shell-20261215-daypick-zoom-upright`.

---

# Current verification — tap the calendar preview to see it large (2026-12-15)

Owner feedback: the small preview makes it hard to tell which photo went where; tapping it should show it large.
- The day-picker preview is now one button ("…미리 보기. N일 채움, 지금 M일. 눌러서 크게 보기"). A small "눌러서 크게 보기" label sits on it until the first use (`lookback.previewHint` in localStorage). No magnifier icon or zoom button.
- Tapping opens a full-screen dialog "M월 달력" (닫기 on the right, title on the 16px line, 48px target) with the same renderer at up to 3× pixel density. Landscape calendars (3:2, 16:9) are turned 90° when that is ≥1.2× larger on a portrait screen (3:2 at 390×844: 358×239 → 358×537), with the hint "휴대폰을 옆으로 돌려서 보세요". Portrait ratios are shown upright (9:16, 4:5 checked).
- Direct pinch (and mouse wheel) zooms 1–4× around the fingers; one finger pans when zoomed. Tapping a date with photos closes the view and opens that day; a date without photos keeps the view open and says so. Escape / 닫기 / back close it; focus returns to the preview; #app is inert while open; reduced motion skips the fade.
- Tapping the small preview no longer jumps to a date (‹ › and the large view do that).
tests/day-picker.cjs updated: hint shown once, dialog name, enlarged area ≥1.4× the preview, landscape rotation, 16px title, 48px close, all dates mapped on the turned canvas, wheel zoom, Escape restores focus and inert, date without photos keeps it open, date tap jumps, 닫기. Unit 44/44; all 15 browser tests pass. Screens checked: 9:16 and 4:5 at 390×844, 3:2 at 390×844 and 320×568.
NOT RUN: iPhone/WKWebView pinch and rotation feel, Xcode build.

Exact deployment marker: `sofar-shell-20261215-daypick-zoom`.

---

# Current verification — day picker shows the whole calendar (2026-12-15)

Owner feedback: show the whole calendar while picking so the overall design is visible.
- The date strip is replaced by a live preview of the actual calendar (same renderer as the editor: ratio, background, shape, text colour) sized to ≤34svh. Picked photos are drawn into their cells immediately (from thumbnails); the current day has an accent outline; days with photos not yet filled get a small dot. Tapping a date opens that day (dates without photos announce "사진이 없어요"). Day header has ‹ › (48px) for the previous/next day with photos; the separate 건너뛰기 button is gone.
- Existing photos of the calendar (editor entry) appear in the preview; re-picking replaces.
tests/day-picker.cjs updated: preview covers every date, pixel on day 1 changes after picking, label "N일 채움", canvas tap navigation, ‹ › navigation, undo, commit, editor replace, share, denied, web fallback — 390×844 and 320×568 pass. Checked 3:2, 9:16, 4:5 previews visually. Xcode/iPhone NOT RUN.

Exact deployment marker: `sofar-shell-20261215-daypick-calendar`.

---

# Current verification — iPhone app shell + day-by-day photo picker (2026-12-15)

Owner request: in an iPhone app, show the photo library grouped by capture date and pick one photo per day; the app must not pre-pick photos.
- iPhone app: Capacitor 9 iOS shell in `ios/` (SPM, iOS 16+, portrait, Lookback icon/splash) wrapping the existing web build. New local plugin `native/lookback-photos` (Swift, PhotoKit): status/requestAccess, monthPhotos (images only, grouped by the device's local day, favorite/screenshot flags), thumbnails, image (upright JPEG ≤3000px, iCloud allowed), manageLimited, openSettings, shareFile (system share sheet). Info.plist: photo read/add usage strings, automatic limited-access alert suppressed.
- Picker (only when the plugin exists): permission explanation (with "예시" sample tiles) → 사진 보관함 열기; denied → 설정 열기; limited → banner "사진 더 허용"; empty month and error states; all with "사진 직접 고르기" file fallback.
- Ready screen: date strip (days without photos disabled, picked days show their photo, skipped days muted), day title, 3-column grid (favorites first, screenshots last), one primary "달력에 넣기 · N일". Tap = pick and auto-advance to the next open day (420ms; reduced motion 120ms); tapping the picked photo undoes; 건너뛰기; leaving with picks asks first.
- Entry points: home calendar tap, editor 사진 추가, photo library and empty-day sheet (opens on that day). Re-picking a filled day replaces that day's photo (`planPhotoFill` `replace`). In the app, save/share and file download go to the native share sheet.
- Web/PWA unchanged: no plugin → file picker (checked).
Tests: unit 44/44 (new dayPicker + replace). New tests/day-picker.cjs with a mocked plugin at 390×844 and 320×568 (permission → pick/advance/skip/undo → confirm on leave → commit → edit-mode replace → native share; denied state; web fallback). layout-rules, drag-trash, recent-delete, text-color, redesign-output, background-export, swipe-intro, calendar-home, compact-flow, marked-controls, redesign-v1, simple-editor, monthly-backgrounds, continuous-carousel pass (simple-editor header check now tolerates 43.99px subpixel height; it was intermittently failing). `cap sync ios` ran on Linux and registered `LookbackPhotosPlugin` in packageClassList.
NOT RUN: Swift compile/Xcode build, PhotoKit on a device, permission dialogs, iCloud downloads, share sheet, WKWebView video export. Install guide: docs/IOS_APP.md.

Exact deployment marker: `sofar-shell-20261215-day-picker`.

---

# Current verification — layout rules, ratio tool, video preview (2026-12-15)

Owner rules: spacing only 8/16/24 (8 inside a group, 24 between groups), one left line, buttons 48+ with 8 between, one dominant action (Hick's law), quieter auto-place button, preview after making a video.
- Editor: the permanent 3-way ratio row and the duplicate 세로/가로 toggle in the month sheet were removed; ratio is one tool "비율 3:2" in the toolbar that opens a sheet with four rows (shape + use, e.g. "세로 · 릴스, 스토리"); tapping a row applies and closes (no extra 완료).
- Save actions: "사진 저장" is the single filled main action (flex), "영상 만들기" is an outlined secondary sized to its label (390: 225 vs 125px; 320: icon hidden so the main action stays dominant); 8px between, both 48px.
- Auto-place: no longer a separate button; it is the first tile of the photo strip (dashed outline, calendar icon, "3장 넣기"), aria-label "찍은 날에 넣기 3장", transparent background.
- Video: "영상 만들기" now opens "영상 미리 보기" — the finished MP4 plays muted, looped, inline; below it the main "영상 저장·공유" and a text action "파일로 저장" (48px each, 8 apart). Image saving still shares in one tap.
- Spacing (measured 390×844): canvas hint → tray 24, tray title → strip 8, tray → toolbar 24, toolbar → save 8, dock bottom 16; all content starts at x=16. At heights ≤620 the between-group gap is 16 and tools are 48px.
- Home: month label moved directly under the title (48px tap target, left-aligned), calendar group 24 below, help text "달력을 누르면 사진을 고를 수 있어요" (14px) 8 below the calendar, 최근 편집 24 below; list items 8 apart.
New tests/layout-rules.cjs checks these spacings, left line, button sizes, ratio sheet, tile, and the video preview at 390×844 and 320×568. Unit 39/39; layout-rules, drag-trash, recent-delete, text-color, redesign-output, background-export, swipe-intro, calendar-home, compact-flow, marked-controls, redesign-v1, simple-editor, monthly-backgrounds, continuous-carousel pass (redesign-output, redesign-v1, background-export, calendar-home, compact-flow updated for the ratio sheet, preview sheet and new help text). Physical iPhone/Safari video autoplay NOT RUN.

Exact deployment marker: `sofar-shell-20261215-layout-rules`.

---

# Current verification — tray capture dates and quieter auto-place (2026-12-15)

Owner feedback: show the capture date on photos; the "날짜별 자동 배치" button looked too AI-like. Applied the shared spacing references (8/16 spacing, left alignment, 44+ touch targets, one obvious main action).
- Each unplaced photo shows its capture date under the thumbnail ("12월 5일", another year "25.12.5", or "날짜 없음"), also in its accessible name; the photo library grid shows the capture date for unplaced photos.
- The filled, outlined "날짜별 자동 배치" button became a quiet text action "찍은 날에 넣기 N장", shown only when some unplaced photo was taken in this month (otherwise hidden instead of a dead button). Save buttons remain the only filled actions.
- Tray spacing: 8px rhythm, header row 44px, left-aligned with the dock's 16px edge.
Unit 39/39; swipe-intro and compact-flow updated for the new button (quiet style; hidden when nothing is eligible) and pass; drag-trash, recent-delete, text-color, redesign-output, background-export, calendar-home, marked-controls, redesign-v1, simple-editor pass. Captures at 390×844 and 320×568 (docs/reviews/tray-dates.jpg). iPhone/Safari not verified.

Exact deployment marker: `sofar-shell-20261215-tray-dates`.

---

# Current verification — motion pass (2026-12-15)

One motion system (ease-out cubic-bezier(.2,.8,.2,1), 160/260/340ms, nothing loops):
- Page changes: content slides in from the navigation direction (deeper page from the right, back from the left, same level fades); headers stay put. Home "최근 편집" rises in after the calendar.
- Sheets slide up on open and down on close (with scrim fade); re-renders inside an open sheet do not replay it.
- Confirm dialog pops in and fades out; busy overlay fades in; toast drops in and fades out; ⋯ menus scale in from their corner.
- Press feedback (scale .97) on buttons, cards, swatches, ratio and toolbar buttons.
- prefers-reduced-motion: no page/sheet/dialog/toast/menu animation and no press scaling (checked: no data-entering, no sheet animation, modal cleared immediately).
Existing motion (month carousel, onboarding entrance, drag trash) unchanged. Frames captured mid-animation (docs/reviews/motion-frames.jpg). Unit 39/39; drag-trash, recent-delete, text-color, redesign-output, background-export, swipe-intro, calendar-home, compact-flow, marked-controls, redesign-v1, simple-editor, monthly-backgrounds, continuous-carousel pass. 12 older browser tests fail at the same step on the previous main (stale flows). iPhone/Safari not verified.

Exact deployment marker: `sofar-shell-20261215-motion`.

---

# Current verification — drag-to-trash delete (2026-12-15)

- Editor photos: when a photo (on the calendar or in the unplaced tray) is dragged, a trash target slides up at the bottom; it highlights when the finger is over it and the drag card reads "놓으면 사진을 삭제해요". Dropping removes the photo from the calendar (another photo of that day becomes the representative); undo restores it. Dropping elsewhere keeps the existing move behavior.
- Calendars: on home "최근 편집" and the saved list, long-press (~0.4s) a card to pick it up; the trash appears; dropping on it asks for confirmation, then deletes. A quick tap still opens; a swipe before the long-press still scrolls; release away from the trash does nothing. The ⋯ menus keep "달력 삭제" as a non-drag alternative.
- New tests: drag-trash (Chromium emulated touch + mouse at 390×844 and 320×568), unit removePhoto. Unit 39/39; recent-delete, text-color, redesign-output, background-export, swipe-intro, calendar-home, compact-flow, marked-controls, redesign-v1 pass. touch-drag and free-placement fail identically on the previous main (stale entry flows; not touched). Physical iPhone/Safari not verified (long-press + drag on iOS needs a real-device check).

Exact deployment marker: `sofar-shell-20261215-drag-trash`.

---

# Current verification — calendar text color (2026-12-15)

The month display sheet (월 표시) has a "글자 색" row: 8 presets (화이트, 크림, 블러시, 세이지, 스카이, 골드, 차콜, 네이비) and a custom color picker. The color applies to the month title, weekdays and dates in the preview, thumbnails, image and video exports (same renderer). Dark colors get a light date shadow instead of the dark one. Stored as optional `textColor` (#rrggbb) on the project; projects and backups without it render white exactly as before, so existing records and old backups are unchanged. New test text-color (320×568, 390×844: pick, live preview, saved, persisted after reload); unit 38/38 and recent-delete, redesign-output, background-export, swipe-intro, calendar-home, compact-flow, marked-controls, redesign-v1 pass. iPhone/Safari (including its native color picker) not verified.

Exact deployment marker: `sofar-shell-20261215-text-color`.

---

# Current verification — Lookback name, recent edits, calendar delete (2026-12-15)

Owner feedback: (1) no way to delete a calendar after adding photos, (2) the home library icon was not recognized, (3) rename the app to Lookback.

- Home: the unlabeled top-left library icon is replaced by a "최근 편집" strip under the month picker (real thumbnail, month, photo count, tap to reopen) with "전체 보기 N" to the saved list. Hidden when there are no calendars.
- Delete: the editor header has a ⋯ menu (이 달력 백업 저장 / 달력 삭제) using the existing confirm dialog; after deleting, the app returns home. The saved-list ⋯ menu was opening off the left edge of the screen for the first column; it now opens inward. Menus close on an outside tap.
- Name: visible name, page title, manifest, home-screen icon text, backup/export file names (Lookback-…). Domain, IndexedDB `so-far-monthly`, `sofar.*` keys and backup format `sofar-backup` are unchanged, so existing data and old backups keep working. Already-installed home-screen shortcuts may keep the old label until re-added (iOS caches it).

Unit tests 38/38; recent-delete (new), swipe-intro, redesign-output, calendar-home, compact-flow, marked-controls (updated for the removed icon), redesign-v1, background-export pass at the tested sizes. flow-v5 fails identically on the previous main (stale onboarding assertion; not touched). iPhone/Safari not verified.

Exact deployment marker: `sofar-shell-20261215-lookback`.

---

# Current verification — onboarding palette (2026-12-14)

Owner feedback: the first intro story (light beige page, dark-blue December calendar) was too high-contrast and tiring to look at. Each story's backdrop is now its own calendar art, blurred and dimmed (story 1: December dusk blue, story 2: November warm brown, story 3: the existing coast photo), with a soft top/bottom scrim for text. All stories use light text and the same cream CTA. Layout, copy, motion, swipe and the "예시" label are unchanged. Unit tests 38/38, swipe-intro and redesign-output pass; captured at 390×844 and 320×568 (docs/reviews/intro-palette-before-after.jpg). iPhone/Safari not verified.

Exact deployment marker: `sofar-shell-20261214-intro-palette`.

---

# Current verification — onboarding entrance motion (2026-12-14)

Each onboarding story now plays a short one-time entrance: title/subtitle rise, the calendar/stamp cards/reel tilt or rise into their original resting positions, the active page dot stretches. No loops; the reel remains the only playing example. Reduced motion disables all of it (checked computed styles). End states equal the previous layout (-5° calendar, ±10° stamp cards). Monetization decision recorded in docs/MONETIZATION.md (no ads; one-time Pro later; no payment UI until a real provider exists).

Exact deployment marker: `sofar-shell-20261214-intro-motion`.

---

# Current verification — export background drawn once per session (2026-12-14)

Report: video saving fails on the owner's phone. Not reproducible in Chromium (production video save with/without a 12MP photo background succeeds in ~2s). Likely cause (unverified on iPhone): since the photo-background fix, every video frame redrew the full-size original background. Exports now paint the static background (fill + scenery/photo) once into an output-sized layer and copy it per frame; the original bitmap is released after. Video backgrounds are still drawn per frame. Image export, which uses the same path, is pixel-identical to before (same hash); video differences are within encoder run-to-run variation. Unit, output and background-export tests pass.

Exact deployment marker: `sofar-shell-20261214-video-bg-layer`.

---

# Current verification — 19.8% reference appearance speed (2026-12-14)

Photo appearance is 1.2× the previous 16.5% setting: 19.8% of the original reference. Interval ~0.486s (was 0.584s), transition ~0.842s (was 1.010s), final hold 1.5s. 1 photo 2.34s, 12 photos 7.69s, 31 photos 16.93s (was 20.02s).

Exact deployment marker: `sofar-shell-20261214-speed-198`.

---

# Current verification — saved image/video keep the chosen photo background (2026-12-14)

Bug: a photo chosen as background showed in the editor but was missing from saved PNG/MP4 (only the solid fill). Exports decode originals as `ImageBitmap`, which has `width/height` but no `naturalWidth`, so the background was drawn at NaN size. `drawScene` now falls back to `image.width/height`. New `tests/background-export.cjs` fails on the old code and passes now (PNG and MP4 last frame show the photo background, differ from plain and previous). Unit tests and `tests/redesign-output.cjs` pass. Physical iPhone unverified.

Exact deployment marker: `sofar-shell-20261214-export-photo-bg`.

---

# Current verification — share sends only the photo/video file (2026-12-14)

Photo and video sharing now calls `navigator.share({files:[file]})` without `title`, so share targets (Messages, KakaoTalk, etc.) no longer receive an extra "So Far" text message. Backup sharing is unchanged. Unit tests, build and a browser check of the share payload pass; physical iPhone share sheet unverified.

Exact deployment marker: `sofar-shell-20261214-share-file-only`.

---

# Current verification — previous onboarding restored, 16.5% appearance speed (2026-12-14)

Onboarding v4 (Pick · Stamp · Play) was reverted to the prior three-story onboarding at the owner's request. Photo appearance is 10% faster than the 15% setting: 16.5% of the original reference (interval ~0.584s, transition ~1.010s, hold 1.5s; 31 photos ~20.0s). [Evidence](docs/reviews/speed-165.md)

Exact deployment marker: `sofar-shell-20261214-intro-v3-speed-165`.

---

# Current verification — onboarding v4: Pick · Stamp · Play (2026-12-14)

Onboarding redesigned as three full-bleed stories: Just pick (photos drop onto their capture dates, arrows placed from the real calendar geometry), Stamp it (real photoTile stamps), Play it (only animated story, real reel at the current pace; static with reduced motion). One CTA per story, final "내 첫 달력 만들기", every artwork marked 예시. Completion key unchanged (`sofar.intro.v3`). Unit tests, build and `tests/swipe-intro.cjs` (9 checks, three phone sizes) pass. Physical iPhone/Safari unverified. [Evidence](docs/reviews/onboarding-v4.md)

Follow-up: the reel frame on story 3 no longer runs under the page dots (bottom spacing above the footer).

Exact deployment marker: `sofar-shell-20261214-onboarding-v4-1`.

---

# Current verification — 15% reference appearance speed (2026-12-14)

Appearance is now half of the previous 30% setting (15% of the original reference). Spacing ~0.642s, transition ~1.111s, final hold 1.5s. 31 photos now take ~21.9s (was ~11.7s). 38 unit tests and the real browser output test pass; the one-photo MP4 decodes at 2160×3840, 30fps, 79 frames / 2.633s. [Evidence](docs/reviews/speed-15.md)

Exact deployment marker: `sofar-shell-20261214-video-speed-15-v1`.

---

# Current verification — 30% reference appearance speed (2026-12-14)

Appearance is now 30% of the original 100% reference, replacing the prior 70% setting. Spacing and transitions remain fixed across photo counts; duration follows the photo count and the final 1.5s hold. Preview/onboarding/export share timing; saved data and output quality remain intact.

First review: 38 unit tests and six actual output/backup/rollback checks pass. The one-photo MP4 fully decodes at 2160×3840, 30fps, 62 frames / 2.066667s. Second review: directly inspected equal-time prior/new renderer frames and generated an animated comparison. [Evidence](docs/reviews/speed-30.md). Physical iPhone/Safari is unverified.

Exact deployment marker: `sofar-shell-20261214-video-speed-30-v1`.

---

# Current verification — 70% photo appearance speed (2026-12-14)

The shared photo appearance rate is now 70% of the previously deployed speed. Constant intervals across photo counts remain; actual sequence length expands and the final 1.5s hold stays fixed. Preview/onboarding/export use the same timing; source quality, encoding configuration and saved records are unchanged.

First review: 38 unit tests and six real output/backup/rollback checks pass. The one-photo MP4 fully decodes at 2160×3840/30fps/53 frames/1.766667s. Second review: inspected actual prior/new renderer frames at equal elapsed times and generated an animated comparison. [Evidence](docs/reviews/speed-70.md). Physical iPhone/Safari remains unverified.

Exact deployment marker: `sofar-shell-20261214-video-speed-70-v1`.

---

# Current verification — swipe photo rail and full-screen introduction (2026-12-14)

The marked auto-placement action is a filled/bordered 44px button. All unplaced photos slide horizontally; upward dragging still assigns a date. The final shortcut opens the full library. Sliding preserves saved records and edit/Cancel retains the list position.

Three new full-screen onboarding stories follow the supplied composition: short copy above real calendar examples, distinct backgrounds, bottom dots and a full-width 44–48px Next/Start. Startup v3 appears once even for prior v2 users; completion, skip, Settings replay, swipe, keyboard and reduced motion work without modifying calendars.

First review: 38 unit tests; nine dedicated real browser/CDP checks; 30 app flow, 17 touch editor, 11 compact-flow and eight calendar-home regressions pass. Second review: matching before/after marked controls, all new intro pages, intro before/after and 320×568 captures directly inspected. [Mapping, screenshots and scope](docs/reviews/swipe-intro.md).

Physical iPhone/Safari/Photos remain unverified. Exact deployment marker: `sofar-shell-20261214-swipe-intro-v1`.

---

# Current verification — original quality and constant cadence (2026-12-14)

Exports render original blobs instead of 768px JPEG previews. PNG dimensions double (3240×2160 landscape / 2160×3840 portrait); video prefers the same high resolution with pixel-scaled quality bitrate and a supported HD fallback. Originals/records/backups remain intact. PNG encoding is lossless; H264 is not, and a larger output cannot restore detail missing from low-resolution sources.

Photo cadence is fixed at a further 1.2× speedup relative to the previous full-month sequence: ~0.0963s spacing, ~0.1667s transition, final 1.5s hold. Length depends on visible photo count, with actual files of 1.67s/2.73s/4.57s for 1/12/31 photos. Preview, onboarding and exports share timing. Fixed length choices are removed; legacy duration values remain stored.

First review: 38 unit checks; real original-pixel PNG comparison (zero changed channels on PNG round trip); three fully decoded multi-count high-resolution MP4s; original-byte preservation, cancellation and shared background/photo session checks. Existing 30 app-flow, 17 touch, 11 compact-flow, four composition and six portrait output/backup checks pass. Second review: directly inspected before/after output detail and actual decoded video frames after behavior verification. [Evidence and limits](docs/reviews/original-quality.md).

Physical iPhone/Safari, hardware 4K availability and native share recompression remain unverified. Exact deployment marker: `sofar-shell-20261214-original-quality-v1`.

---

# Current verification — calendar-first home (2026-12-14)

Home has no separate Resume row or monthly photo CTA. Tap the calendar to choose photos for the selected month; edit existing calendars through the library icon. One readable fill instruction is below the card, with repetitive subtitle/footer removed. Year/month selection, continuous swipe, guide opt-out and existing records remain.

First review: eight dedicated browser checks cover actual chooser/import, selected month/date, swipe suppression, keyboard entry, guide focus/opt-out, old record preservation and no scroll at three phone sizes. Existing 11 compact-flow, 17 touch, 30 flow, four high-density, four composition, marked controls, carousel and six real output/backup checks pass. All 37 unit tests and build pass.

Second review: actual same-state before/after captures and 320×568 screenshot directly inspected after behavior verification. [Request mapping and screenshots](docs/reviews/calendar-first-home.md).

Physical iPhone/PWA/Safari and actual Apple picker/sharing remain unverified. Exact deployment marker: `sofar-shell-20261214-calendar-first-v1`.

---

# Current verification — compact screen flow and date actions (2026-12-14)

Maps every marked/requested item in [the review](docs/reviews/compact-flow.md): fit onboarding and compact Next; restrained Resume card; guide opt-out with re-enable; 3:2 first/default for new calendars; explicit capture-date auto placement; date taps work while pinched and retain the chosen day through the full library. No explicit zoom UI was reintroduced.

The shell has no page scroll/zoom gesture. Lists use pages, not clipped off-screen entries: 39 photos and 13 records are fully traversed at 320×568; settings actions remain accessible. Short fitting dialogs stay unpaged. Existing calendar ratio, manual placement, representative/crop, original photo bytes and backup formats remain intact.

First review: 37 unit tests, 11 new browser flow checks, 17 touch regressions, 30 end-to-end checks, four high-density checks, four shared-frame checks and carousel continuity pass. Fresh default PNG is 1620×1080. Explicit portrait H264 still fully decodes at 1080×1920/30fps/210 frames/seven seconds. Backup download/restore and failure rollback pass.

Second review: directly compared actual intro/home/guide before/after images and date-selection/library/record screens. Inspected three viewport sizes and controls/illustration bounds; adjusted repeated labels and mixed-ratio album alignment. See screenshots in the linked review.

Not verified: physical iPhone/PWA/Safari, native OS picker/sharing, keyboard/accessibility text sizing. Browser emulation is not physical-device evidence. Deployment proof is the merged commit's Pages upload and anonymous HTTPS checks for the new exact SW marker `sofar-shell-20261214-compact-flow-v2`.

---

# Current verification — crisp typography and pinch-only controls (2026-12-14)

Removed background zoom/reset and calendar zoom/fit controls, in addition to already absent photo edit/viewer zoom UI. Brightness remains. Four production surfaces are explicitly checked; gestures and keyboard alternatives remain.

The background preview upscaled 300×200 pixels to 359×239 CSS pixels on DPR 3. It now renders 1080×720 for that same example. Other preview paths use display/DPR-aware resolution; calendar pinch schedules a higher-resolution repaint while preserving its view and project. Buffers are capped at 8MP; monthly cached previews at eight.

First review: 33 unit tests; four DPR-3 browser checks, 17 touch checks, 30 flow checks, four shared-frame checks, continuous carousel and full real H264/backup/rollback output checks pass. Original photo bytes and exact export size/ratio remain.

Second review: directly inspected matching before/after background captures, 320×568/DPR 3 background and pinched high-resolution calendar. Removed controls are absent, title/dates are visibly sharper, headers/touch targets fit. [Evidence](docs/reviews/crisp-pinch.md).

Not verified: physical iPhone/Safari, sustained memory pressure and native OS picker/sharing. Maximum zoom is bounded by the stated raster budget. Deployment proof is the merged commit's Pages upload and anonymous HTTPS smoke for exact SW marker `sofar-shell-20261214-crisp-pinch-v1`.

---

# Current verification — direct photo gestures (2026-12-14)

Removed the marked photo edit zoom slider and position reset, their handlers and slider updates. Also removed redundant gesture/ratio/source explanations in that editor. The sheet sizes to its contents and emphasizes the photo. Pinch in/out and direct pan remain the primary controls; arrow keys and +/- offer a keyboard alternative without another visible control. Picker guidance before native multi-selection remains unchanged.

- First review: 31 unit checks, 17 real Chromium touch checks and 4 shared-frame checks pass. Touch pinch in/out changes actual crop pixels, Apply stores zoom, Cancel after a keyboard adjustment preserves the saved record, source bytes remain unchanged and actual PNG output retains 1080×1920. Removed controls/copy are asserted absent.
- Second review: directly inspected matching before/after landscape stamp editing and a 320×568 crop sheet. No zoom/reset row remains; labels are one line, touch targets at least 44px and editor contents fit all three tested phone sizes.
- Physical iPhone/Safari gestures and OS picker/sharing remain untested. No new video renderer changes were made.
- [Screenshots and review](docs/reviews/direct-photo-gestures.md). Deployment proof is the merged commit's successful Pages upload and anonymous HTTPS smoke with the exact new SW marker.

---

# Current verification — one photo frame per calendar (2026-12-14)

The previous enlargement allowed mixed aspect ratios and shapes, weakening the reference composition. Every photo now uses the calendar frame: square for portrait/square output, 4:3 for landscape, or one square/circular frame when a circular style is selected globally. Individual edit ratio/free-corner/shape switches are removed; editing adjusts source position and zoom without stretching. Legacy crop metadata and original files are preserved.

- First review: 31 unit tests; Chromium touch regression 17 checks; full flow 30 checks; 4 dedicated composition checks across five formats; continuous carousel check. Mixed legacy ratios render pixel-identically to a normalized shared grid; reading does not mutate old data. Global style selection previews/cancels/applies explicitly. Four output format targets fit 320px at 44px minimum.
- Actual H264 fully decoded at 1080×1920, 30fps, 210 frames/seven seconds. Appearance remains 1.5× faster and final grid is settled at 3.667s. PNG/source bytes/backups/rollback verified.
- Second review: real before/after screenshots from separate old/new local apps; directly inspected portrait/landscape/square, sparse 3 photos, dense 31 photos and six-week month. Column gaps and landscape top spacing were refined after initial visual review. Editor fits 320×568, 393×700, 430×800.
- [Design judgment, evidence and images](docs/reviews/unified-composition.md).
- Not verified: physical iPhone/Safari/native picker/OS share panel; real user comprehension, return usage or retention. Design review is not evidence of retention.
- Deployment proof is the merged commit's Actions Pages upload and anonymous HTTPS smoke, including the exact new service-worker marker.

---

# Current verification — larger photos, refined stamps, faster appearance (2026-12-14)

User requests covered: larger photos in both orientations; refined stamp editing; 1.5× faster video photo appearance.

- First review: 30 unit tests pass, including all months in 2024/2026/2027, five formats and exact 1.5× transition timing. Renderer pixel checks confirm both stamp paper rims and photo centers. At 3.667s the seven-second scene matches its final still exactly.
- Chromium touch regression: 18 checks pass for pinch/pan/crop, date drag, picker guide, background gestures, source preservation and PNG output. Actual H264 fully decodes at 1080×1920, 30fps, 210 frames, seven seconds; backup/rollback checks pass.
- Second review: directly inspected before/after filled portrait/landscape calendars and stamp editing. Initial 19px overflow at 320×568 was corrected; all controls and footnote now fit. Header labels retain one line and minimum 44px touch areas. See [review](docs/reviews/stamps-larger-photos.md).
- Not verified: physical iPhone/Safari, native Photos picker and OS share/save on an actual phone.
- Deployment proof: GitHub Actions for the merged commit verifies Pages upload and anonymous HTTPS HTML, bundle, exact new service-worker marker, manifest and all 12 backgrounds.

---

# Current verification — pinch-only photo viewing (2026-12-14)

Removed the photo viewer zoom button and its label/toggle wiring. The original entry is now named 원본 보기. First review: 18 integrated browser checks PASS, including no zoom button, real CDP pinch in/out, pan, unchanged project data and original bytes; Node 28 PASS. Second review: inspected real screenshots against an isolated build of the previous deployed revision f1d2a55, with the original image fully loaded. [Before/after and review record](docs/reviews/2026-12-14-viewer-pinch.md). Physical iPhone remains NOT RUN. Cache: `sofar-shell-20261214-pinch-only-v1`.

# Current verification — simple direct editing and gestures (2026-12-13)

[Request-by-request review and actual screenshots](docs/reviews/2026-12-13-simple-editor.md). Calendar zoom/pan is view-only; tapping a photo opens editing directly; dated and undated drag placement works; the monthly photo-picker guide is restored before each Apple multi-select; close/cancel/apply stay on one line; crop frames retain aspect; backgrounds support direct drag/pinch and previewed brightness. New 17 browser checks PASS, current redesign 30 PASS (updated to restored guide/four taps), actual MP4/backup/rollback 6 PASS, Node 28 PASS, continuous-carousel regression PASS. Original photo SHA-256 unchanged. Two separate reviews include direct visual comparison of before/after and three viewport sizes. Physical iPhone Safari, Photos picker internals, installed-mode gestures and device performance NOT RUN. Cache: `sofar-shell-20261213-simple-editor-v1`. Older sections below document historical UI, not current flows.

# Current verification — exact marked controls + two-review rule (2026-12-13)

See [the two-review record and before/after screenshot](docs/reviews/2026-12-13-marked-controls.md). Both highlighted controls are explicitly changed: filled color-tile library icon and filled photo icon in a compact dark 208×44px action. First review verified real navigation/picker actions and three viewport sizes; a squeezed library tile was corrected and rechecked. Second review directly inspected the actual before/after rendering. Existing redesign: 30 PASS, Node: 28 PASS, continuous-carousel regression PASS. Physical iPhone remains NOT RUN. The mandatory request checklist, first review, second visual review and user-visible artifact rule is now in AGENTS.md and CLAUDE.md. Cache: `sofar-shell-20261213-marked-v2`.

# Current verification — reference-based controls (2026-12-13)

Consistent 24px-grid rounded SVG icons; compact 48px save controls; a floating four-tool bar; grouped settings rows; restrained sheet/guide surfaces; dismissible toasts and a one-time nonmodal editor coachmark. Coachmark occupies its own row and never covers ratio/save controls. Closing it persists without mutating calendar data. Existing redesign suite: 30 PASS; reference controls: 7 PASS; Node: 28 PASS; continuous carousel DOM/mid-motion regression PASS. Screenshots inspected for home, settings and editor. New checks include settings/help/backup wiring, dismiss persistence, no errors and 320×640 / 393×852 / 430×932 editor fit. Physical iPhone Safari, actual OS share sheets and blur rendering on device remain NOT RUN. Cache: `sofar-shell-20261213-controls-v1`.

# Current verification — compact home typography (2026-12-13)

Reduced the home heading to 20px/500, made photo selection a centered 248×48px maximum button with 15px/500 text and 12px corners, reduced supporting copy and month label emphasis, and removed the background pill behind the calendar hint. Minimum 44px touch sizing retained. Existing UI suite: 30 PASS (including 320×640, 393×852, 430×932); Node: 28 PASS. Screenshot visually inspected. No new functionality or carousel changes; physical iPhone appearance NOT RUN. Cache: `sofar-shell-20261213-compact-v1`.

# Current verification — typography (2026-12-13)

Wordmark/month: Cormorant Garamond (local Latin variable WOFF subset, medium). Korean UI, weekdays and dates: Pretendard Variable (local WOFF2). Both SIL OFL license files included. CSS and calendar renderer use the same families, and PNG/video await font loading. Browser FontFaceSet checks for Korean and Latin return true; screenshot inspected at 393×852 with no overflow or runtime errors. Node 28 tests and existing redesign 30 checks PASS. Physical iPhone font rendering NOT RUN. Cache: `sofar-shell-20261213-type-v1`. Layout and carousel behavior retained.

# Current verification — continuous carousel (2026-12-13)

Month navigation retains the same stage, card and canvas nodes. Existing side cards travel to the center and enlarge over 440ms; outgoing cards stay connected until their exit finishes. New regression checks confirm DOM identity (no remove/reinsert), intermediate position/width growth, final enlargement, reverse reuse and no runtime errors. Monthly 7 checks, redesign 30 checks and Node 28 tests PASS. Physical iPhone remains NOT RUN. Cache: `sofar-shell-20261213-carousel-v2`.

# Current verification — monthly backgrounds (2026-12-13)

12 distinct seasonal WebP backgrounds (288KB total), persistent month preset for new calendars, legacy coast/custom/plain retained. Carousel preloads and reuses rendered cards with a 380ms position/scale/opacity transition; rapid navigation is queued and reduced motion is honored. Node: 28 PASS; current redesign UI: 30 PASS; monthly browser checks: 7 PASS (12 assets decode, actual card animation, rapid navigation, swipe, reduced motion, editor/PNG, no runtime errors). Physical iPhone smoothness remains NOT RUN. Cache: `sofar-shell-20261213-monthly-v1`.

# Current verification — supplied redesign v1 (2026-12-13)

See [the redesign report](docs/REDESIGN_V1_REPORT.md) for current behavior and evidence. Node: 26 PASS. Current UI browser suite: 30 PASS. Actual output/rollback/backup: 6 PASS (tests/redesign-output.cjs). Physical iPhone Safari and standalone are NOT RUN. Earlier sections below record historical UI behavior; old mandatory guide and settings-sheet export selectors no longer describe the current main flow.

# Current verification — save dock

- `tests/save-dock.cjs`: 16 checks PASS. Separate dock actions at 320/393/430px, correct settings by file type, cancel without calendar mutation, real square PNG, actual browser download, video controls and 320×640 layout, H.264 1080×1920/30fps/150 frames/5s and full ffmpeg decode, calendar settings preserved and back to studio.
- Photo viewer: 13 PASS. Touch-event drag: PASS. Flow/navigation: 24 PASS. Current editor regression adapted to settings-sheet exports.
- Build/syntax/whitespace checks PASS. Physical iPhone OS share/save remains NOT RUN. The app prepares files before the explicit final user share gesture.

# Current verification — photo viewing

- `tests/photo-viewer.cjs`: 13 PASS. Direct calendar tap, original photo loading, zoom without project mutation, keyboard and emulated pinch, 320/393/430px fit, cancel back to viewer, assigned and unplaced edit persistence, later placement keeping crop, reload and no runtime errors.
- Node: 26 PASS. Monthly import: 19 PASS. Editor: 20 PASS. Free placement: 11 PASS. Flow: 24 PASS, with regression entry points adapted to the new photo viewer.
- Photo-guide and touch-drag checks rerun; physical iPhone remains NOT RUN.
- The generic publication path preserves the user-requested public audience. No private publication API is used for this update.

# Current verification — polish v6

- `tests/polish-v6.cjs`: 17 browser checks PASS. Occupied/empty day previews, destination highlight, no hover mutation, companion and capture-date preservation, interrupted-drag cleanup without stray sheet, bounded preview, actual-edit recency vs mere opening, chronological grid, 320/393/430px fit and resume after reload.
- `tests/touch-drag.cjs`: Chromium touch-event drag PASS.
- `tests/flow-v5.cjs`: 24 flow checks PASS after adding previews/resume. Rendering/encoding algorithms are unchanged.
- Build, syntax and Git whitespace checks PASS. Physical iPhone/Safari gestures remain NOT RUN.

# Current verification — flow v5

- Build and syntax checks: PASS. Node: 26 tests PASS.
- `tests/flow-v5.cjs`: 24 checks PASS. Actual startup HTML before bundle, first-run/replay/skip/completion persistence, 320×640/393×852/430×932 fit, keyboard/swipe onboarding, browser/header back, edge swipe, sheet swipe, staged-photo and dirty-background protection, busy import back/escape cancellation without partial save, repeated Apply safety, reduced motion and exact 1.2× guide speed.
- Existing editor, manual placement, import, recurring guide and touch-drag coverage rerun with onboarding completion explicitly set for those regression contexts.
- Actual MP4: H.264/1080×1920/30fps/150 frames/5sec/full decode PASS through current entry flow.
- Home onboarding does not seed records. Illustration provenance is recorded in README and design-review asset notes.
- Actual iPhone/Safari/standalone/native-edge-swipe, physical touch and VoiceOver, Apple photo picker, OS sharing and encoding timing: NOT RUN. Deletion confirmation received code review; no user data was deleted.
- See UX-FLOW-REVIEW.md for future ideas, explicitly unimplemented.

# Current verification — editor v4

- Node: 26 tests PASS, including custom crop-ratio coverage.
- `tests/editor-v4.cjs`: 20 checks PASS. Actual pointer drag + undo, still-photo-only background entry, visible brightness preview before commit, background cancel and position/brightness apply, 13 unused-photo compact grid, controls at 320/393/430px, custom crop corner drag, calendar-thumbnail home, removed enlargement menu, immediate video animation canvas, month label and runtime errors.
- `tests/monthly-import.cjs`: 19 PASS. Original SHA-256, automatic/manual choice, atomic error rollback/retry, placement and persistence.
- `tests/free-placement.cjs`: 11 PASS, including date/crop preservation and direct day import.
- `tests/video.cjs`: actual H.264 1080×1920, 30fps, 150 frames, 5 seconds and full ffmpeg decode PASS after encoding changes.
- Current screenshots use synthetic test files. No user photos are seeded or uploaded.
- `tests/touch-drag.cjs`: Chromium emulated touch events move January 1 to January 9 PASS. This is not physical Safari.
- Physical iPhone Safari/standalone, real touch dragging, OS sharing and encode timing: NOT RUN. No quantitative performance improvement claimed. Many photos use scrolling within the compact thumbnail list; controls remain available.
- Historical simple-ux, browser and production-design suites below contain old home/copy selectors and were not rerun for v4. Their earlier PASS results do not certify the current UI.

# Verification ledger

Current photo-import flow (2026-12-11): immediately choose automatic or manual fill for one calendar month. No per-month checkbox review or multi-calendar result screen. Capture metadata and original blobs remain immutable. Default scenery and recurring iPhone pre-picker guide remain enabled.
- `npm run build`: PASS.
- `npm test`: PASS, 25 tests, including automatic/manual plans, validation and existing crop preservation.
- `node tests/monthly-import.cjs`: PASS, new fill-mode browser suite: two choices, sensible target month, staged cancel, transaction failure/rollback/retry, matching-date automatic placement, manual date selection from unused photos and calendar taps, undo/redo, persistence, original SHA-256 equality, missing dates and 320/393/430px fit.
- `node tests/bulk-dates.cjs`: historical batch-UI checks; no longer applicable after removing batch-date controls from the photo library.
- `node tests/browser.cjs`: PASS, 17 browser assertions.
- `node tests/simple-ux.cjs`: PASS, 16 assertions. Direct one-month flow, progressive controls, focus restoration, no empty menu undo, actual day-group crop, persistent save action at 320/393/430px, advanced export and record options.
- `node tests/video.cjs`: PASS, repeated through the simplified save flow; actual Chromium H.264/1080×1920/30fps/150 frames/5sec/full decode.
- `ENGINE=webkit node tests/browser.cjs`: NOT RUN; missing Linux shared libraries prevent engine launch.
- Actual HEIC pixels and iPhone picker metadata preservation: NOT RUN. HEIF date parsing used a synthetic metadata-only container, not a decodable HEIC photograph.
- Physical iPhone/Safari/standalone install/Photos sharing/encoder: NOT RUN.
- Production: deployment result is recorded after native Sites publish. Source commit and static archive must match.

Generated test evidence is local and gitignored. It contains only synthetic fixtures, not user photos. App has no remote photo write API. IndexedDB contains local photos; backups/downloads are explicit user actions.

No physical-device usability study has been conducted. Calendar artwork/rendering code is unchanged in this UI revision.

## Native-design review route
- `node tests/redesign-review.cjs`: PASS, 23 assertions. The route is `/design-review/`. This is a browser design prototype, not a native-app runtime.
- Sample image was downloaded and independently read: valid PNG, 1080×1920.
- Real PhotoKit permission, complete/limited-library asset fetch, native thumbnail caching, iCloud downloads, creationDate timezone handling, iPhone rendering/Dynamic Type/VoiceOver, and native video/share/save: NOT IMPLEMENTED OR NOT RUN for this revised flow. See design handoff for the planned checks.
- At the initial review publication the functional app and native source were unchanged. Free-placement changes and current verification are recorded below.
- Assets: generated illustrative photography plus original supplied mockup fallback assets, all identified in the route's assets/ASSETS.md.

## Free date placement
- `node tests/redesign-free-dates.cjs`: PASS, 14 assertions: cancel, occupied-date preservation, source companion, date reset, undo/redo, cross-month additions/cancel, 320/393/430px layout, no date reset on selection/export.
- `node tests/free-placement.cjs`: PASS, 11 assertions with actual files: move/cancel/undo, companion/crop/capture metadata, targeted other-month import without classification, SHA-256 equality of original, IndexedDB reload.
- Native: two new XCTest cases WRITTEN, NOT RUN. `ios/build.sh`: exit 2, no Xcode/SDK. 14 Swift project references and scheme/privacy XML checked. No native compile, simulator or physical-iPhone claim is made.

## Approved root-app design integration
- `node tests/production-design.cjs`: PASS, 18 assertions with actual imported file-picker fixtures. No seeded review records. Monthly album IDs match local projects, centered header, four tools, legacy/plain background compatibility, explicit migration/cancel, offline scene decode, all photo/record versions accessible, no review asset requests or photo uploads.
- `npm test`: PASS, 20. Existing main browser (17), simple UI (16), free placement (11), batch (14), monthly import (23) regressions: PASS after integration.
- `node tests/video.cjs`: PASS again with bundled scenery: real H.264, 1080×1920, 30fps, 150 frames, 5 seconds, full ffmpeg decode.
- Existing custom crop/background/date metadata and originals are preserved. Optional defaultBackground applies only to new projects or explicit background selection; legacy plain scene was verified via canvas pixels.
- This is a functional web/PWA deployment, not a native iPhone build or verified PhotoKit library.

## System-picker guidance
- `node tests/photo-guide.cjs`: PASS, 23 assertions (Chromium with iPhone-like UA and touch; not WebKit). First-click interception, synchronous user-click filechooser continuation, actual JPEG import, once-only preferences/reload, automatic dismissal without auto-opening a picker, reduced-motion static/no timeout, replay, Escape/focus trap/restore, desktop unchanged, blocked storage fallback, and day-specific picker preservation.
- `npm test`: 21 PASS, including iPhone/iPad vs desktop/Android detection.
- Existing `tests/browser.cjs` (17) and `tests/production-design.cjs` (18): PASS. Rendering/encoding code is unchanged by this guide update; prior MP4 evidence remains applicable.
- Actual iPhone Safari, installed PWA presentation, Apple's pinch gesture support and resulting monthly headers: NOT RUN. The popup describes an example and states iOS-version/view variability.

## Pre-library ordering correction
- Updated `tests/photo-guide.cjs`: PASS, 26 checks. Apple entry is a real button rather than a tappable native input, guide stays until explicit continuation, chooser count is zero beforehand, manual preview/cancel does not record completion, and actual file selection still reaches the correct day-import context. No timer-driven picker or preflight expiry.
- `npm test`: 21 PASS. `node tests/browser.cjs`: 17 PASS.
- Preference version v2 ensures the prior preview-only completion flag does not skip the corrected guide.
- Physical iPhone system picker presentation and month-zoom behavior: NOT RUN.

## Plain-language copy correction
- Existing monthly-import suite: 23 PASS after updating expected user-facing text. Existing main browser suite: 17 PASS.
- Read back a real confirmation flow with 16 dated and 3 undated fixture files plus an existing matching calendar: clear counts, separate undated instructions, unchanged 19-photo/two-calendar plan.
- 320px header check: 취소 is one line, 44px high, no horizontal overflow.
- Data model, date recognition, import assignment, originals and rendering are unchanged. Physical iPhone typography remains unverified.

2026-12-11 photo-library cleanup: removed both batch-date buttons and the dropdown-based manual-date disclosure. Individual photo/date selection remains the active flow. Rechecked with monthly-import and free-placement browser suites. Physical iPhone verification remains NOT RUN.
