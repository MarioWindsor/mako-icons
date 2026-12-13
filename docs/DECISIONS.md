# Mako icons: where things stand (14 Dec 2026)

## Status
Version 0.2.0. A working draft, not approved. 115 drawings, 12 with a simpler drawing for 16px. Five sizes, 16 / 20 / 24 / 32 / 64, matching Mako SaaS's icon roles.

## Decided by the owner
- The line is fixed and part of the drawing: 1px at 16, 1.25px at 20, 1.5px at 24 (1.5 on the 24 grid). The earlier rule (the line follows the text's stem, 1.19 to 1.36px) is withdrawn.
- Large icons stay thin: the line stops at 2px. So 1px at 16, 1.25px at 20, 1.5px at 24, 2px at 32, and 2px at 64 (not the 4px plain scaling would give). Built in 0.2.0: `dist/svg/64/`, symbols `<name>-64`, `mako-icon-64`.
- Follow the convention of the popular icon sets: one drawing per icon, the line written on the drawing and scaling with it, overridden only where a size needs it. No rule that derives the line from the text. Judge the result in a real app, then adjust.
- A simpler drawing may replace the detailed one at 16px.
- Brand marks follow their owner's shape (WhatsApp).
- qr-code: a small line square inside each finder at 20 and 24 (round 1's drawing); a dot inside each finder at 16 (round 1's option B). The clear-space test does not pass these, at the old 1.19 / 1.36 lines nor at the fixed line; qr-code is a written exception in check.mjs for that reason.
- Names: full words, single hyphens. One icon for leaving: sign-out, with sign-in.
- 14 Dec 2026, through the migration session: "Fix mako-icons sizing and presentation so that it aligns with mako-saas."

## Decided in the build, on trial (14 Dec 2026, 0.2.0)
- Sizes 16, 20, 24, 32, 64: Mako SaaS's four roles (`--icon-small`, `--icon`, `--icon-large`, `--icon-xlarge`) plus the grid size, kept because the drawings are made on it.
- One list of sizes in `sizes.mjs`, read by the build, the preview, its check and the clear-space test, so a line value lives in one place.
- 64 has its own files, symbols and a mask class that switches file, mirroring 16: a mask or an `<img>` cannot change a line.
- `mako-icons.json` keeps `line: 1.5` and adds `sizes` (role, line on the grid and in px, dots, drawing, files, symbol, class), so an older reader still works.
- The clear-space test runs at the fixed line by size (1, 1.25, 1.5px at 16, 20, 24); 32 and 64 are not run, since their line on the grid is the same as 24's or half of it while every distance in px is larger.
- At the fixed line only qr-code fails (16 small: gap 0.75px; 20: hole 0.5px; 24: hole 0.5px), already a written exception; no drawing that passed before fails now, so no new exception was added.
- `svg/` and `svg/small/` (the source copies, 1.25 non-scaling line) stay as they are: products use `dist/`, and changing them was outside the brief.
- Both pages read one marked copy of Mako SaaS 0.2.0's tokens (`mako-saas-tokens.css`): the contact sheet links it, the preview inlines it so it stays self-contained.
- Preview: Size starts on 20, the everyday `--icon`; the segments carry the role (16 small, 20 icon, 24 grid, 32 large, 64 xlarge).
- Preview: the sticky bar holds only Size (65px on a phone); Theme sits in the header, since it is not changed while scrolling.
- Preview: the theme radios join the framework's `.theme-light` / `.theme-dark` selectors, so the switch works with JavaScript off and the framework's classes work too.
- Preview tiles: a divided grid, 4 apart (3 / 5 / 8 / 12 across at 0 / 500 / 1000 / 1500), because the pack is many small equal items compared at a glance; a card grid (tracks of 320) would give one tile a row on a phone. The 64 icon fits its 117px tile at 390.
- Preview "In use": each component shows its icon at its Mako SaaS size (rows, buttons, tab bar 20; chips 16; an empty state 64), not at the switch's size, to show how the pack reads in the framework.
- Preview panels: the five sizes with their lines, and a 6× magnifier of the 24 drawing (labelled as a magnifier, not a size).
- Contact sheet: the line switch (1.19 / 1.36) becomes the five sizes side by side, each with its fixed line, since a contact sheet is for comparing; the Grid view draws the line at the 2px cap.
- Buttons 48 high with 14px text (`--label`) and segments at `--label`, as the brief's 0.2.0 values say; Mako SaaS 0.1.0's button.css still writes `--p`.

## Open
- Several drawings were judged better in an earlier round than in round 3, especially at larger sizes: eye-off, wifi-off, sparkle. The earlier states are in history/. Pick the best drawing per icon; do not assume the latest is the best.
- The round 3 drawings were tuned to pass a clear-space test at 1.19 and 1.36px lines. The test now runs at the fixed line (1, 1.25, 1.5px); some round 3 compromises (bell's clapper, calendar-clock's badge, palette's wells) can be reconsidered.
- Only about 51 of the 115 icons are used by the first product. Decide which of the rest stay.
- Weak drawings as of round 3: palette, calendar-clock, bell, merge, thumbs-up, thumbs-down.
- Not checked: Safari on a phone, Windows, Android (0.2.0's pages were checked in headless Chrome only).

## Origin
Every drawing was made for this pack from geometry. No third-party icon file was opened, traced or copied. The WhatsApp mark is its owner's trademark, redrawn by eye from the public mark for use as a product button icon; marketing material should use the owner's official file.
