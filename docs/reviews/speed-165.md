# Photo appearance 16.5% of reference — 10% faster than 15% (2026-12-14)

Request: "영상 사진 뜨는 속도는 10%만 더 빠르게". Rate multiplied by 1.1: `PHOTO_APPEARANCE_RATE=1.5*1.2*.165` (was `.15`).

| | 15% (previous) | 16.5% (now) |
|---|---|---|
| Interval between photos | 0.642s | 0.584s |
| Appearance transition | 1.111s | 1.010s |
| 1 photo video | 2.63s (79 frames) | 2.51s (76 frames at 30fps → 2.533s file) |
| 12 photos | 9.70s | 8.93s |
| 31 photos | 21.90s | 20.02s |

Final hold stays 1.5s. Preview, onboarding example and export share the same timing.

Same change also restores the previous onboarding (`src/onboarding.js`, `src/showcase.js`, intro CSS, `tests/swipe-intro.cjs` as of 3aa8d3e), per request. Onboarding v4 notes remain in `onboarding-v4.md` for history.
