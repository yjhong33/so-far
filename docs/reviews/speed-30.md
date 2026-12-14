# Photo appearance at 30% reference speed — 2026-12-14

Request: slow the appearance further to 30%. Use the original 100% comparison reference, as stated to the user; replace 70% with 30%, rather than compounding 0.7 × 0.3.

First review: shared rate is 1.5 × 1.2 × 0.3. Spacing is ~0.32099s; transition ~0.55556s, fixed across photo counts and legacy duration values. Preview, onboarding and encoding share this timing. Final hold remains 1.5s; frame rate, output quality and original data are unchanged. Calculated 12/31-photo sequence lengths are 5.6s/11.7s.

38 unit tests pass, including exact 30%-reference interval and transition checks across counts/effects/legacy durations. Six real browser output checks pass. The one-photo portrait MP4 fully decodes at 2160×3840, 30fps, 62 frames / 2.066667s. Original bytes, backup compatibility, import rollback/retry and legacy reload pass.

Second review: generated a same-time comparison using the actual prior (70%) renderer and updated (30%) renderer with identical bundled QA photos. Directly inspected frames at 1.2s, 2.4s and 3.6s. The new side fills more gradually and completes the same calendar. No personal photos are included.

![Previous 70% versus new 30%](speed-30-comparison.gif)

Physical iPhone/Safari remains unverified. Deployment requires successful preview and production upload plus anonymous public HTTPS smoke matching `sofar-shell-20261214-video-speed-30-v1`.
