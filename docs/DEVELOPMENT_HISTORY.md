# Current save flow — bottom dock

The persistent bottom dock combines the four editing tools with two equal actions: 사진으로 저장 and 영상으로 저장. Choosing one opens a settings sheet over the current studio. Photo exposes aspect ratio; video adds duration and appearance style with a lightweight preview. Export settings are isolated from the saved calendar and cancel without a discard prompt. File generation opens a result sheet with native share/download actions; closing returns directly to the studio. Save actions were removed from the overflow menu. The public audience remains unchanged.

# Current update — photo viewer and editing

Tap a calendar photo, library thumbnail or day-sheet photo to open an original-resolution viewer. Button/double-tap/pinch zoom and pan affect only the viewer, never calendar placement or capture metadata. The viewer offers 편집, date selection and access to that date's photos. Crop controls are now labelled 사진 편집 / 편집. Unplaced or companion photos can be edited independently; their crop is carried into later calendar placement. Applying commits edits; cancelling returns to the prior viewer/sheet. Original blobs remain unchanged and temporary viewer URLs are revoked on close.

The Site remains public for friends; no shared photo database or photo upload was added. Chromium tests cover original viewing, mouse/keyboard/touch-emulated zoom, apply/cancel, unplaced crop retention and reload. Physical iPhone Safari pinch/pan remains NOT RUN.

# Current usability polish

Drag shows the incoming photo and any existing destination photo, outlines the target date and explains that companions remain stored. Hover never changes the project. Pointer cancellation, focus loss and page changes remove transient overlays. Home retains the chronological three-column grid and adds a small resume action and latest-edited badge; merely opening a calendar does not change edit recency. Status messages no longer intercept taps. No new photo classification or settings menu is added.

# Current flow update — onboarding and navigation

First launch explains the photo-calendar app in three screens, with swipe, previous/next, skip and settings replay. Completion uses `sofar.intro.v1`; the recurring pre-picker tip remains independent and still appears on every Apple photo entry. The pinch illustration now takes 4.333333 seconds instead of 5.2 seconds (1.2× speed). Intro artwork is explicitly illustrative and never creates personal records. `intro-photos.png` reuses the generated contact sheet documented in the design-review asset provenance.

Startup shows branded, accessible loading state only during real initialization, with no minimum delay. App-owned History connects header back, browser back and edge gestures. Sheet headers can be swiped down; photo/crop/input controls are excluded from route swipes. Pending photos and unapplied edits have a custom leave confirmation. Nested sheet cancellation returns to its parent. Applying closes the sheet layer; import completion avoids returning to a duplicate studio. Busy states isolate focus and allow Escape cancellation. Standard deletion confirmation now uses the same dialog styling.

See [UX-FLOW-REVIEW.md](UX-FLOW-REVIEW.md) for the Korean review, implemented changes, unimplemented ideas and verification boundaries. Current v5 browser coverage includes onboarding/history/gesture/dirty-edit/import-cancel behavior, plus the existing editor, photo guide and file export suites. Actual iPhone Safari gestures, VoiceOver and OS sharing remain NOT RUN.

# Current editor update — 2026-12-11

Home displays saved calendar thumbnails in a three-column grid. The photo sheet uses compact five-column thumbnails without repeated action captions. Calendar photos can be moved between days with pointer drag (mouse/touch handlers), retaining capture metadata and undo. No app enlargement menu remains; image framing within crop editing is still available. Crop corner dragging supports custom aspect ratios.

Backgrounds accept still photos only. A full calendar preview stays visible above brightness and horizontal/vertical framing controls. Changes apply together or cancel together. The toolbar says 월 표시 and saving choices say 사진으로 저장 / 영상으로 저장. Video selection starts a lightweight animated canvas without waiting for MP4 encoding. New calendars default to five-second video; existing chosen durations are retained. Encoding skips repeated drawing during the final still hold and batches encoder flushing. No measured iPhone speedup is claimed.

Current verification: Node 26, editor-v4 browser 20, monthly-import browser 19, free-placement browser 11, actual H.264/1080×1920/30fps/150-frame/5-second encode and full decode PASS. Physical iPhone touch/Photos sharing/performance NOT RUN. Earlier design and test notes below describe historical revisions where superseded.

# So Far · monthly PWA
A private, browser-local photo calendar. Static application hosted with Sites on Cloudflare Workers. No photo upload endpoint, remote application database, analytics, or third-party image requests.

## Run
`npm ci` then `npm run build`. Serve dist over localhost/HTTPS. `npm test` checks pure calendar/crop/timeline behavior. Browser checks require Playwright and Chromium; `node tests/browser.cjs` expects localhost:3001. `node tests/video.cjs` generates and validates an actual H.264 file with ffprobe/ffmpeg. Test photos are synthetic JPEGs with EXIF fixtures.

## Connected behavior
Real multi-file photo selection; JPEG/PNG/HEIF EXIF DateTimeOriginal parsing with exifr 7.1.3 (MIT), preserving the camera-local date; monthly import review with selectable year/month groups; automatic date placement across monthly calendars in one atomic transaction; manual dates for unavailable capture metadata; batch same-day/consecutive dates with preview, atomic month-boundary checks and representative/crop preservation; all same-day photos preserved with representative selection; normalized pan/zoom crop and 5 alpha masks; portrait/landscape layouts; still-photo backgrounds with position/brightness preview; month display and photo animation; undo/redo; IndexedDB atomic storage; actual PNG file rendering; H.264 MP4 via WebCodecs when supported; user-gesture sharing/download; per-record/all-record backups and atomic restore to independent copies; standalone manifest and offline service worker.

Photos/records remain in IndexedDB on the device. iOS browser/standalone containers may differ; install first, then add photos. Clearing website data, storage eviction, or switching origin can remove records. Keep original photos and export backups. Backups are limited to 64MB of photo data per operation, with per-record export available. Very large backups and iPhone memory behavior are not verified. Photo import is limited to 100 files and 200MB total per selection, and 50MB per image. Background video is limited to 200MB. Original blobs are kept; drawing uses normalized preview copies. HEIC decoding depends on the browser; unsupported files show an error. Only selected files are accessible, not the whole iPhone library.

The app always prepares a file before showing share actions, so Safari's share gesture stays synchronous. Photo-library saving is an OS share-menu action, not direct PhotoKit. Video encoding checks capability; unsupported encoders provide an explicit error and image fallback. Moving background selection is removed. Legacy video backgrounds render as a still frame.

## Simple interface
The home screen groups real saved-project photos into month mosaics, with a prominent photo-selection action and centered brand. Manual month creation remains a text link. Studio keeps the two orientation choices, four direct photo/shape/background/text tools, and a persistent save/share action. Undo/redo, playback and further decoration live under the editor-options menu. Decoration options are opened on demand; size/duration options on export start collapsed. Closing decoration does not create an undo entry, and focus returns to the invoking control after nested edits.

The photo library shows every assigned photo in a tappable three-column grid and highlights only undated photos. Manual per-photo date controls remain under a disclosure. Record backup/delete actions are tucked into an explicit options menu. Monthly calendar artwork, fonts, crop shapes, renderer, motion and local storage are preserved.

`node tests/simple-ux.cjs`: 16 Chromium checks PASS, including direct one-month navigation, nested decoration, focus restoration, 320/393/430px save-action visibility, photo-group crop, advanced export access and record actions. This verifies behavior and layout, not real-user usability; physical iPhone testing remains outstanding.

## Monthly import
Home → 사진 선택하기 → review/select month groups → 캘린더 만들기. A single selected month opens its calendar immediately; multiple months show a compact month chooser. The same review follows 사진 추가 in an existing calendar. Nothing is saved before the final action; cancelling releases temporary previews. Unselected groups are explicitly excluded. A storage error aborts the entire multi-calendar transaction and retains the review for retry.

The active matching calendar is reused, otherwise the most recently edited matching calendar, otherwise a new monthly calendar. Existing representatives/crops remain; other same-day photos are retained. Missing capture dates go into the chosen month as unassigned, with a direct batch-date action after saving. File modified times are never treated as capture dates. The source library cannot be scanned automatically in this PWA; only files selected in the system picker are read. iOS may omit metadata when sharing/exporting a photo; those files remain unknown. HEIC metadata was verified with a synthetic metadata container only; actual HEIC decoding and iPhone picker behavior remain unverified.

## Verification, 2026-12-11
17 Node tests PASS, including JPEG/PNG and synthetic HEIF metadata parsing. 23 monthly-import Chromium checks PASS: year/month grouping, exclusions, preview/cancel, same-day preservation, existing-calendar reuse, atomic storage-failure rollback/retry, original SHA-256, PNG import, unreadable-file reporting and reload. 14 additional batch-date browser checks PASS (selection, overflow prevention, preview, cancel, representative preservation, undo/redo, original-blob SHA-256, persistence and narrow viewports). 17 existing Chromium browser checks PASS: real EXIF files/date assignment/crop/undo/PNG dimensions/IndexedDB reload/backup independent restore/manifest/offline/320–1024px overflow/no application errors. Chromium WebCodecs output rechecked through the simplified export UI PASS: H.264 1080×1920, 30fps, 150 frames, 5sec, complete FFmpeg decode. Browser request capture found no photo-upload POSTs.

WebKit 26.5 was downloaded but could not launch: host lacks GTK4, Graphene, HarfBuzz ICU, Manette, Hyphen and GLES libraries; the environment's system-package helper is absent. WebKit, physical iPhone Safari, home-screen installation, production sign-in, iOS share/photo saving and iPhone MP4 capability are NOT VERIFIED. Headless Chromium checks are not iOS tests.

## Publication
`.openai/hosting.json` selects the new private So Far Site. Existing 30 Days Worker is untouched. The direct Cloudflare account token returned HTTP 401/error 10000, so authorized Sites publication uses its Cloudflare backend. Photos are not included in deployment archives. Native iOS source remains separately in /workspace/so-far/ios.

Sites helper scripts are not mounted on this executor. Source sync uses ordinary Git with the tool-issued repo-scoped credential passed only on hidden stdin and scoped process environment headers. Deployment packaging is a Git archive of the committed manifest + dist, so output matches the pushed SHA. No credentials are written to source or configuration.

## Native photo-library redesign review (2026-12-11)
`/design-review/` is a separate high-fidelity iOS design prototype with generated example photography and a persistent sample-data notice. It starts with month albums BEFORE selection, uses a compact three-column selection grid with date captions, and goes straight to the calendar. There is no post-selection month-classification step in this proposed native flow. `/design-review/overview.html` compares four actual interactive screens.

This route does not connect to the iPhone library or request PhotoKit permissions. Native authorization examples are simulated states, not verified iOS behavior. The initial review preserved the functional PWA; the approved look is now integrated into the root app as recorded below. Design and PhotoKit implementation/verification plan: `/design-review/DESIGN.md`. The initial design review did not change native source; subsequent free-placement source changes are recorded below and still need Xcode/device validation. This follows the user's original design-review → prototype → approval → technical-validation order for the revised direction.

`node tests/redesign-review.cjs`: 23 assertions PASS, including month-first navigation, symmetric header, selection, portrait/landscape, mask/crop apply/cancel, text/background editing, actual sample PNG, motion preview, 320/393/430px layout, simulated permission states, no unexpected JS errors and no photo-upload POSTs. `npm test` (17) and existing functional-PWA browser checks (17) also PASS. Photos are design examples; they are not actual personal records or App Store screenshots.

## Free date placement (2026-12-11)
The user approved the redesigned native flow. In the review, tap any calendar day → 날짜 바꾸기 → choose a target day → 적용. Capture dates remain separate from calendar assignments. Other-month example photos can be added to the current calendar; occupied targets retain all photos and show the moved one as representative. Source companions and the moving representative's crop are preserved. Cancel, undo/redo and capture-day reset are supported. Revisiting selection/export preserves manual assignments.

The functional PWA also has 날짜 바꾸기 in day details and 이 날짜에 사진 추가, accepting actual selected files from other months directly into that day without reclassification. New original blobs and the updated project save atomically. Local storage, SHA-256 unchanged originals and reload preservation were checked.

Native source changes are in /workspace/so-far/ios: DatePlacementEditor.swift, MonthlyProject.placePhoto, targeted PhotosPicker import, and two added XCTest cases. Project references/XML pass. `build.sh` exits 2: Xcode/iOS SDK unavailable. These source changes are not a verified native build or completed PhotoKit month-library implementation. Design approval is recorded; no repeated design approval is needed.

## Approved design integrated into the functional app (2026-12-11)
The root `/` application now uses the approved centered header, actual month-photo mosaics, compact three-column photo grid and four equal editor tools. No review/example photo records are seeded. Month mosaics use only existing local project assets; they group by the calendar month, preserving deliberately placed other-month photos. Multiple calendar versions remain individually accessible through their month and the full records list. The web app does not scan the phone's photo library; the system picker supplies explicitly selected files.

New projects set optional `defaultBackground: "coast"`, using the approved bundled scenic backdrop in the same renderer for preview/PNG/MP4. Projects and backups without an explicit background choice now also use the coastal backdrop by default. An explicit plain choice or a user-selected background remains unchanged. The background sheet offers explicit scenic/plain choices and keeps user-file backgrounds. This is a bundled generated design asset, not an invented user photograph. Service worker v6 also caches it for offline rendering.

`node tests/production-design.cjs`: 18 assertions PASS: empty first run, centered header, actual asset IDs in month mosaics, four tools, 320/393/430px layouts, all photos retained, legacy backdrop preservation, background cancel/apply, offline reload and backdrop decode, multiple versions and full record access, no review-photo requests, no errors or uploads. Test-only photo-picker inputs use generated fixtures; deployed app code contains no example-library seeding. Existing PWA/browser/date/batch/month regressions and actual H.264 encode/decode also passed after integration. Native iPhone PhotoKit month-library implementation/validation remains separate.

## iPhone system-picker pinch tip (2026-12-11)
The user chose to keep the iPhone system picker and teach its pinch-to-zoom behavior rather than attempting to force an initial monthly view. The web app cannot set the OS picker's zoom/month state or overlay UI above that system window.

Every photo-input click on iPhone/iPad shows a small app-owned dialog with a silent 5.2-second SVG/CSS pinch illustration. It stays before the system picker until the user taps 사진첩 열기 or cancels. The explicit 사진첩 열기 button opens the original file input synchronously within that same user gesture; it never tries to open a native picker on a timer. Real app-owned buttons gate hidden native inputs on Apple touch devices, so tapping the entry cannot open the system picker before the guide. Close/replay are available. The guide repeats on every photo entry. Prior completion preferences are ignored and no completion flags are read or written. Other devices keep their normal picker path.

The guide can be reopened from Settings → 아이폰 사진 선택 안내 다시 보기, or directly with `/#photo-guide`. The guide and manual review do not expire. Reduce Motion displays a static result and keeps the dialog until dismissed. Focus is trapped/restored, background app/sheets are inert only while needed, and existing day-targeted picker contexts are preserved. No photos are read/uploaded by the illustration.

`node tests/photo-guide.cjs`: 23 Chromium checks PASS using an iPhone-like user agent/touch configuration. Verified actual Chromium filechooser events and JPEG import, repeated entry, explicit continuation, replay, unavailable preference storage, focus, reduced motion, 320/393/430px fit, desktop passthrough and original day-import target. `npm test`: 21 PASS. Existing browser checks (17) and production design checks (18) also PASS. These are not physical iPhone/Safari tests; the gesture and resulting monthly headers inside Apple's picker remain unverified and may vary by OS/view. The UI states that caveat. No native iOS build or Apple picker control is claimed.

## Pre-library guide ordering fix
The required flow is first photo-entry button → app guide → explicit 사진첩 열기 → native system picker. Photo input labels are upgraded to app-owned buttons on Apple touch devices while keeping their original hidden file inputs, selection attributes and target-day context. The input opens synchronously only from the explicit continuation click. No timer opens the picker and no automatic guide dismissal interrupts the flow. Preview/close/Escape do not mark completion. Actual native-input change/cancel confirms completion.

`node tests/photo-guide.cjs`: updated 26 checks PASS, including a guide remaining visible before the chooser after a timed wait, real button/hidden-input entry, preview-vs-entry preference separation, cancelling/retrying, native chooser continuation, capture-date preserving day import and restricted preference storage. Existing browser regression (17) and Node tests (21) PASS. This remains Chromium validation, not physical iPhone Safari validation.

## Plain-language photo confirmation (2026-12-11)
The photo confirmation screen now says 사진 확인 and 이 사진으로 달력을 만들까요? Technical copy such as 자동 배치, 대표 사진/자르기 유지, 날짜를 추측하지 않아요 and N개 월에 저장 was replaced with direct photo counts and what the user should do. Undated photos say 날짜를 모르는 사진; the 넣을 달 field appears before thumbnails, followed by a short explanation to choose dates after opening the calendar. Counts, source-date recognition, selected groups, destination-month defaults and storage behavior are unchanged.

Examples: 사진 16장; 이외에 사진 13장이 더 있어요; 사진 19장을 달력 2개에 넣어요. Existing-calendar text is split into two readable sentences. Header 취소 has a 44px unbroken label at 320px. Existing monthly-import checks (23) and main browser checks (17) pass with the new copy; an actual 16 dated + 3 undated fixture readback also confirmed the 19-photo summary and input placement. This is browser copy/layout verification, not an iPhone-device run.

## Current defaults and repeated guidance (2026-12-11)
Per the latest request, the scenic background is the default even for existing records that never chose a background. Runtime fallback is coast unless a user explicitly selected plain, or a custom image/video is present. No original photos, custom backgrounds or placement metadata are rewritten.

On Apple touch devices the guide is now unconditional for each photo-entry action. A previous seen/completed flag, reload, or cancelled picker cannot suppress it. The same-click continuation bypasses the guide only for the original hidden input so it opens once without recursion. Embedded iPhone browsers are also recognized through navigator.platform.

Updated guide checks: 27 PASS. Production design checks: 20 PASS, including undefined-background fallback, explicit plain preservation after reload and own-background priority. Node tests: 21 PASS; main browser checks: 17 PASS; actual H.264 1080×1920/30fps/5sec full decode: PASS. These are browser checks; physical iPhone behavior remains unverified.

## Current photo entry
After choosing photos, select a calendar month and tap **자동으로 채우기** or **직접 채우기**. Automatic fill uses matching capture dates; other-month/undated photos stay available in the chosen calendar. Manual fill keeps all incoming photos unassigned: tap a calendar date and choose an already imported photo, or tap an unused photo to choose its date. Existing records retain their photos and crops. Home imports create a new calendar; imports from an existing calendar append to that selected record when the month matches. Original capture dates never change. The recurring pre-picker guide and default coastal background remain.
