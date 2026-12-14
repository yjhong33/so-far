# Photo appearance at half of the 30% setting — 2026-12-14

Request: "저장하는 영상 속도를 50%로 줄여줘". Interpreted as half of the current pace (a reduction), so 30% of the original reference becomes 15%. Using 50% of the reference instead would make photos appear faster than the current setting, which contradicts "줄여".

Shared rate is 1.5 × 1.2 × 0.15. Spacing ~0.642s (was ~0.321s); transition ~1.111s (was ~0.556s). Final hold stays 1.5s; frame rate, output quality, saved data and backup format are unchanged. Preview, onboarding and export share this timing.

| Photos | Previous (30%) | New (15%) |
| --- | --- | --- |
| 1 | 2.07s | 2.63s |
| 12 | 5.59s | 9.70s |
| 31 | 11.69s | 21.90s |

38 unit tests pass. Real browser output test (`tests/redesign-output.cjs`, Chromium + ffprobe) passes: the one-photo portrait MP4 decodes fully at 2160×3840, 30fps, 79 frames / 2.633s, plus import rollback, retry, and v1 backup checks.

Physical iPhone/Safari remains unverified. Deployment marker: `sofar-shell-20261214-video-speed-15-v1`.
