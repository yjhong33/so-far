# Calendar as the home photo entry — 2026-12-14

## Request mapping and first review

- Circled Resume row and monthly photo button: removed from home markup and styles. Existing records remain reachable through the top-left library icon. Real record navigation preserves all saved values.
- Tiny fill instruction over the calendar: removed from the artwork; one readable 15px line is below the date, outside the image. The redundant swipe subtitle and auto-placement/privacy footer were removed.
- Calendar tap: a full-card semantic action opens selected-month photo selection. The Apple guide, opt-out and native input user activation remain. A dated January JPEG imported into January 7 while the previous December record remained byte-for-byte unchanged.
- Swipe versus tap: movement threshold, cancellation and post-swipe click suppression preserve continuous month movement without opening the picker. A subsequent tap and keyboard Enter still open it. The year/month label remains a separate selector.

Validation: eight dedicated calendar-home browser checks; 11 compact-flow checks; 17 touch editor checks; 30 full-flow checks; four high-density checks; four shared-frame checks; marked controls at three sizes and continuous carousel pass. Six real output/backup/rollback checks pass, including fully decoded 1080×1920 H264 at 30fps, 210 frames, seven seconds. All 37 unit tests and build pass.

## Second review — actual rendered screens

After the behavior review, directly inspected matching January 2027 before/after captures with the same bundled QA record and a separate 320×568 capture. The repeated controls are visibly absent; the single helper is below the card, readable on plain background; library and arrows retain touch targets. The date and helper remain grouped with the card without page scroll at 320×568, 393×700 and 430×800.

![Before and after](calendar-first-comparison.png)

![Small screen](calendar-first-small.png)

No personal photos are included. Physical iPhone/PWA/Safari and the actual Apple picker are not verified by Chromium emulation. Deployment is checked through successful preview and production upload plus anonymous HTTPS checks against the exact service-worker marker `sofar-shell-20261214-calendar-first-v1`.
