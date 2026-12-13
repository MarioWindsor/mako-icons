# Mako icons: where things stand (13 Dec 2026)

## Status
Version 0.1.0. A working draft, not approved. 115 drawings, 12 with a simpler drawing for 16px.

## Decided by the owner
- The line is fixed and part of the drawing: 1px at 16, 1.25px at 20, 1.5px at 24 (1.5 on the 24 grid). The earlier rule (the line follows the text's stem, 1.19 to 1.36px) is withdrawn.
- Large icons stay thin: the line stops at 2px. So 1px at 16, 1.25px at 20, 1.5px at 24, 2px at 32, and 2px at 64 (not the 4px plain scaling would give). The hosted build does not do the 64px case yet.
- Follow the convention of the popular icon sets: one drawing per icon, the line written on the drawing and scaling with it, overridden only where a size needs it. No rule that derives the line from the text. Judge the result in a real app, then adjust.
- A simpler drawing may replace the detailed one at 16px.
- Brand marks follow their owner's shape (WhatsApp).
- qr-code: a small line square inside each finder at 20 and 24 (round 1's drawing); a dot inside each finder at 16 (round 1's option B). The clear-space test, still at the old 1.19 / 1.36 lines, does not pass these; qr-code is a written exception in check.mjs for that reason.
- Names: full words, single hyphens. One icon for leaving: sign-out, with sign-in.

## Open
- Add a 64px output to the build with the line at 0.75 on the 24 grid (2px at 64), dots scaled the same way, and a `mako-icon-32` / `mako-icon-64` size class.
- Several drawings were judged better in an earlier round than in round 3, especially at larger sizes: eye-off, wifi-off, sparkle. The earlier states are in history/. Pick the best drawing per icon; do not assume the latest is the best.
- The round 3 drawings were tuned to pass a clear-space test at 1.19 and 1.36px lines. With the fixed line the test's line values should become 1, 1.25 and 1.5 by size, and some round 3 compromises (bell's clapper, calendar-clock's badge, palette's wells) can be reconsidered.
- Only about 51 of the 115 icons are used by the first product. Decide which of the rest stay.
- Weak drawings as of round 3: palette, calendar-clock, bell, merge, thumbs-up, thumbs-down.
- Not checked: Safari on a phone, Windows, Android.

## Origin
Every drawing was made for this pack from geometry. No third-party icon file was opened, traced or copied. The WhatsApp mark is its owner's trademark, redrawn by eye from the public mark for use as a product button icon; marketing material should use the owner's official file.
