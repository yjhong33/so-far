# Photo appearance at 70% speed — 2026-12-14

Request: the current photo appearance is too fast; reduce it to 70%.

First review: multiply the shared appearance rate by 0.7, from 1.8 to 1.26. Both spacing and transition duration increase by 1/0.7: about 0.13757s spacing and 0.23810s transition, independent of photo count or old duration fields. Preview, onboarding and MP4 share this timing. The final 1.5s hold, 30fps, original-source rendering, resolution, bitrate and all saved records remain unchanged. Calculated 12/31-photo durations are now 3.27s/5.87s.

38 unit tests pass, including exact 70% interval/transition checks across counts, effects and old durations. Six real browser output checks pass: actual H264 portrait export is 2160×3840, 30fps, 53 frames / 1.766667s for one photo; it fully decodes. Source bytes, backup compatibility, import rollback/retry and legacy reload pass.

Second review: generated a same-time comparison using the actual prior main renderer and changed renderer with identical bundled example photos. Directly inspected frames at 0.67s, 1.2s and 1.67s: fewer photos have appeared on the 70% side at the first two times, and both settle to the same completed calendar. The GIF below presents that sequence. No personal photos are used.

![Previous 100% versus new 70% at the same elapsed time](speed-70-comparison.gif)

Physical iPhone/Safari encoder playback remains unverified. Deployment requires successful preview/production upload and anonymous public HTTPS smoke matching `sofar-shell-20261214-video-speed-70-v1`.
