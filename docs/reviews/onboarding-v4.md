# Onboarding v4 — Pick · Stamp · Play (2026-12-14)

## What changed
- Three stories now follow the real flow: **Just pick.** (photos fill their capture dates) → **Stamp it.** (square/round stamp calendar, share as one image) → **Play it.** (9:16 reel).
- Display title in SoFarSerif, two-line Korean subtitle, full-bleed artwork, one pill CTA. The repeated "So Far" wordmark and the previous button are gone. Dots, swipe, keyboard and skip still work.
- Story 1 draws dotted arrows from four example photos (12.08, 12.03, 12.12, 12.06) to the day numbers. Positions come from `geometry()` of the rendered calendar, so they follow the real layout at every size.
- Story 2 renders the large stamps with the app's own `photoTile()` (paper, 3.5% inset, perforations), over a stamp-shape calendar.
- Story 3 is the only animated story: the real `sceneCanvas` reel with the current 15% appearance pace, on the default coast background. With reduced motion it shows the finished calendar.
- Final CTA: "내 첫 달력 만들기". Every calendar is marked "예시".
- Intro completion key is still `sofar.intro.v3`: people who already finished onboarding are not shown it again.
- Design rationale and side-by-side canvas: Claude design canvas "So Far 온보딩 v2 — 현재 vs 제안".

## Verification
- `npm test` (unit) and `npm run build` pass.
- `tests/swipe-intro.cjs` passes all 9 checks in Chromium: copy above artwork, CTA 44–56px and full width, no page scroll at 320×568 / 393×700 / 430×800, swipe/keyboard/next/final CTA, completion persists, replay from Settings, reduced motion is static, no runtime errors. Test updated for the new CTA label and 52px button.
- Visual captures at 320×568, 375×667, 390×844, 430×932 with no console errors.
- Not verified: physical iPhone Safari.

![current vs v4](onboarding-v4-comparison.jpg)
![320×568](onboarding-v4-small.jpg)
