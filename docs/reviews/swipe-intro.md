# Swipe photo rail and full-screen introduction — 2026-12-14

## Request mapping and first behavior review

- Marked auto-placement text: replaced the text-only appearance with a compact filled, bordered button, 12px label and 44px touch target. The library version uses the same class. Capture-date logic remains unchanged; manual placement and unknown dates stay intact; undo/redo pass.
- Marked photo row: all unplaced photos render in a horizontally moving rail rather than five thumbnails plus a shortcut. A partial next photo cues continuation; the full-library shortcut stays at the end. Direction locking separates horizontal sliding from vertical calendar dragging. Touch and mouse use captured pointer movement, with a short smooth finish; keyboard arrows/Home/End and trackpad horizontal scrolling remain available. Viewing/sliding never mutates the calendar, and the position survives edit/Cancel.
- Additional onboarding reference: three full-screen stories use short centered Korean copy above real calendar artwork, distinct restrained backgrounds, bottom page dots and one Next/Start action. The first shows the landscape photo calendar, second actual two stamp shapes, third the real portrait reveal. The third backdrop uses the existing scenery asset. No Burger King assets or brand were copied. CTA height is 44–48px, width follows the new reference; the prior compact introduction CTA constraint is superseded only here.
- Startup behavior: new intro version v3 shows once to new and existing v2 installs, without touching records. Complete or Skip persists; Settings can replay it. Swipe both directions, dots, arrows and Next/Start work. Reduced motion shows a complete static third illustration. Photo-picker monthly guidance remains separate and unchanged.

38 unit tests pass. Nine new browser/CDP checks cover all marked controls, 12-photo reachability, actual touch slide with no unintended editing/drag/date changes, pixel verification that the last photo opens, position retention, upward drag, auto placement/undo/redo, three screen sizes, existing-user intro migration/data preservation, all navigation and reduced motion. Existing 30 full-flow, 17 touch editing, 11 compact-flow and eight calendar-home checks pass. The persistence test explicitly waits for the record list to reflect the saved redo before closing its page; closing during an in-flight test write does not count as intro data preservation.

## Second review — actual rendered output

After behavior verification, directly inspected the matching photo-rail comparison, all three new story captures, the before/after introduction comparison and the 320×568 reduced-motion screen. Auto placement now reads as a button; the visible next photo indicates more content; no page scroll is added. Copy precedes artwork, the bottom CTA is separate from dots, labels remain one line and all pages fit. Fixed an inherited footer row layout during review so the new full-width CTA is below, rather than beside, the dots.

![Photo rail before and after](swipe-tray-comparison.png)

![Three actual new introduction screens](swipe-intro-pages.png)

![Introduction before and after](swipe-intro-comparison.png)

![Small screen](swipe-intro-small.png)

Only bundled QA imagery is used, not personal photographs. Physical iPhone/Safari touch and native Photos remain unverified. Export cadence, original-source high-resolution save, existing photos/crops and backup schema are unchanged. Deployment is complete only after preview and merged production uploads and anonymous HTTPS checks pass for marker `sofar-shell-20261214-swipe-intro-v1`.
