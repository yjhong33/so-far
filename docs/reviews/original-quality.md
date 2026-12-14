# Original-source exports and constant photo cadence — 2026-12-14

## Request mapping — first code and behavior review

1. Another 1.2× faster, regardless of photo count: the previous 31-photo, 7-second sequence establishes the reference pace. Previous spacing was 5.2/30/1.5 seconds; new spacing divides that by 1.2 (0.096296s), with a 0.166667s transition. There is no count-dependent stretching. Shared appearance timing drives both previews and encoding; the final 1.5s hold remains. Simultaneous mode stays simultaneous. Timing counts visible date placements, not unassigned or alternate photos.
2. No fixed seven-second output: frame count is calculated from the last transition plus the hold, rounded up to 30fps frames. Actual H264 files: one photo 50 frames / 1.666667s; 12 photos 82 / 2.733333s; 31 photos 137 / 4.566667s. Removed fixed-duration controls and updated preview/onboarding timing and labels. Old project.duration values remain in records/backups but do not control this new cadence.
3. Photo/video quality: found that the export renderer decoded the 768px JPEG preview at quality .88, including user background thumbnails. Export sessions now decode the saved original blob, render each photo into its output-sized tile, release that original, and keep only scoped tiles plus the background. Preview and export caches are separate. PNG dimensions double on each axis: landscape 3240×2160, portrait 2160×3840. The video encoder prefers those dimensions with High-profile H264 and a pixel-scaled 12–60Mbps variable bitrate; supported HD is the fallback. Both one-tap and alternate save routes use the original-source renderer.

Validation: 38 unit tests, including constant timing across counts/legacy durations and codec/resolution fallback. Actual browser tests compare a 4096×3072 detail chart, its compressed preview and the original-source render. Saved PNG decode and original-source reference both have zero different channels from the export canvas; original file bytes remain unchanged. Three actual multi-count MP4s fully decode, with expected dimensions/frames/durations. Decoded 31-photo video luminance PSNR is 47.76dB; RGB PSNR 34.89dB, reflecting lossy YUV 4:2:0 encoding. Shared background/photo use, repeated frames and cancellation pass.

Regression checks: 30 full app flow, 17 touch editing, 11 compact flow, four shared-composition and six real portrait video/backup/rollback checks pass. Portrait MP4 is now 2160×3840, 30fps, 50 frames for the one-photo fixture. The compact test now waits for the asynchronously painted canvas to bind before keyboard interaction; its prior timeout happened before that binding, not from a changed keyboard handler.

## Second visual review

After behavior checks, directly inspected the actual before/after export-detail comparison and decoded MP4 frame contact sheet. The baseline renderer was captured from main 49a7c93. Same source and crop on both sides: original-source export retains fine lines that were blurred in thumbnail-based export. The decoded video fills successive dates, keeps one common photo frame and settles on all 31 photos. No personal photographs are used in these QA artifacts.

![Actual export detail before and after](original-quality-comparison.png)

![Decoded video at half-second intervals](original-quality-video-frames.png)

## Limits and deployment

PNG has no added compression loss; composing/cropping/resizing is not a byte-identical copy of the full camera photo. H264 is lossy and does not claim lossless preservation. Low-resolution source photos or bundled monthly backgrounds cannot acquire missing detail through a larger output. Physical iPhone/Safari, hardware 4K encoder availability and Photos/social-app recompression are not verified by Chromium. High-resolution encoding costs more processing than HD; originals are decoded sequentially and encoder queue is capped at six frames.

Deployment proof: preview and merged production Actions upload and anonymous public HTTPS checks must pass for exact marker `sofar-shell-20261214-original-quality-v1`.
