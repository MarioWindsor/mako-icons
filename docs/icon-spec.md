# Mako SaaS icon pack: drawing spec (13 Dec 2026)

The owner asked for a custom-drawn icon pack: thin, rounded, made to sit with
the type. Usage references: ChatGPT, Claude, Gemini (which things get an
icon, and at what size). Design benchmarks: ChatGPT and Boxicons Pro (the
quality bar and the feel, not their drawings).

## Originality (binding)

- Every icon is drawn from this spec. **Do not open, fetch, trace or
  reproduce any icon file or drawing from any icon set or product**
  (Boxicons, Lucide, Feather, Material, ChatGPT, Claude, Gemini or any
  other). No network use at all.
- Common metaphors are free to use (a house for Home, a bin for Delete).
  The geometry is ours.
- Pomello's own glyphs in `_includes/parts/icon.liquid` may be read to see
  which metaphor the app already uses. A glyph there may be a starting
  point only where it is redrawn to meet every rule below.
- **Brand marks follow their owner's shape; they may use a solid part at
  every size** (round 3). The one brand mark is `whatsapp`: drawn by us
  from geometry, with proportions measured from the public mark (see
  WhatsApp below), not traced.

## Measured on ChatGPT's public page (13 Dec, usage reference)

- Icons are 20×20 beside 14px labels in the sidebar, 16×16 for small
  marks, 24×24 in the message box. Body text 16px, system type face.
- Ours: 16 beside small text, 20 beside body text, 24 standing alone.

## Canvas and wrapper

- **Grid:** 24 × 24 units. `viewBox="0 0 24 24"`.
- **Wrapper (the same for every icon):**
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">`
- **The line thickness is NOT in the drawing.** CSS sets it in screen
  pixels, the same at every size:
  `.icon * { vector-effect: non-scaling-stroke; stroke-width: var(--icon-stroke); }`
  Design for a line of 1 to 1.5 screen pixels at 16, 20 and 24. Since
  round 2 the app's line is `calc(var(--p) * 0.085)`: 1.36px on a phone,
  1.19px on a laptop; the contact sheet offers those two. The stand-alone
  `svg/` files keep 1.25 as a default; the app sets the line.
- **Elements allowed:** `path`, `circle`, `line`, `polyline`,
  `ellipse`. (No `rect`: see Corners.) No `fill` except in small
  drawings and brand marks (`fill="currentColor"` on a path, optionally
  `stroke="none"` so the solid's size is the drawing's), no `transform`, no
  groups, no gradients, no masks, no text, no per-element stroke-width. A
  `class` only on a dot path (below). `opacity` only on `loader`.

## Keylines (so every icon carries the same visual size)

- Nothing closer than **2 units** to the edge: all geometry sits in 2…22.
- **Circle:** diameter 20 (centre 12,12, r 10). A circle that holds a
  mark (help, info, clock): r 9.
- **Square:** 18 × 18 (3…21).
- **Tall rectangle:** 16 × 20 (4…20 by 2…22).
- **Wide rectangle:** 20 × 16 (2…22 by 4…20).
- An icon made of one thin stroke (chevron, check, plus, minus, x) does
  not fill the keyline: chevrons span 6 × 12, plus spans 14 and x has the
  same arm turned 45° (see Plus, minus and x), the check spans about 16 × 11. Keep them optically centred.

## Shape rules

- **Corners are squircle corners, not circular arcs** (the owner, 13 Dec:
  "rounded like squaircle not just radius"). The curve eases out of the
  straight side instead of starting abruptly.
  - A box is a `path`, never a `rect` (`rect` with `rx` draws a circular
    arc, so `rect` is not allowed for boxes).
  - Each corner has a size `s` (how far along each side the curve runs)
    and is one cubic curve whose two control points sit `0.2 × s` from
    the corner point.
  - `s = 5` on a box 14 units or more on its shorter side; `s = 4` for
    10 to 13; `s = 3` below 10.
  - Template for a box from (x0, y0) to (x1, y1), with `c = 0.2 × s`:
    `M x0+s,y0 H x1-s C x1-c,y0 x1,y0+c x1,y0+s V y1-s C x1,y1-c x1-c,y1 x1-s,y1 H x0+s C x0+c,y1 x0,y1-c x0,y1-s V y0+s C x0,y0+c x0+c,y0 x0+s,y0 Z`
  - The same corner is used wherever two straight strokes of a shape turn
    90° (a speech bubble, a folder, a clipboard, a shield's shoulders).
  - True circles stay circles. Joins and ends are round.
- **Spacing:** parallel lines are never closer than 4 units, centre to
  centre (at 16px they would merge).
- **Coordinates:** whole units; half units only where balance needs it.
  At most 2 decimals in curves.
- **Dots (13 Dec): a dot is a zero-length round-capped stroke, so its size
  is set by the line, never by the drawing.** Each dot is a subpath
  `M x y h0.01`; all dots of one icon share ONE path. Two sizes, as CSS on
  the wrapper, both multiples of the line:
  - `<path class="icon-dot">`: a dot that sits with strokes (`!`, `i`, `?`,
    list bullets, tag hole, target centre, qr modules, wifi):
    `.icon .icon-dot { stroke-width: calc(var(--icon-stroke) * 1.8); }`
  - `<path class="icon-dot-large">`: a dot that IS the icon (`more-vertical`,
    `more-horizontal`, `grip`):
    `.icon .icon-dot-large { stroke-width: calc(var(--icon-stroke) * 2.4); }`
  - At line 1.25: 2.25px and 3px at every icon size (the old r 1 circle was
    2.6px at 16 and 3.25px at 24, and grew with the icon). 1.6 was tried and
    read as a stroke end at line 1; 2.6 for the large dot closed the gaps of
    `grip` at 16.
  - Stand-alone `svg/*.svg` files carry `stroke-width="1.25"` on the
    wrapper, `2.25` / `3` on the dot paths and `vector-effect` on every
    element, so they look the same without the CSS.
- **Punctuation:** stem and dot read as one character: the centre of the
  stem's end to the centre of the dot is 3.5 units, and the whole mark is
  centred in its container. Round 2, the triangle: the computed centre
  (stem 9.75–13.75) looked low to the owner; judged by eye at 16 / 20 / 24
  and enlarged, the mark sits 1 unit higher (stem 8.75–12.75, dot 16.25),
  so the space under the dot and the space between the stem's top and the
  sloping sides feel equal. No other mark sits in a non-round container
  (lock's keyhole is centred in its body and was left).
- **Plus, minus and x (13 Dec): `x` is `plus` turned 45°, same centre, same
  arm.** `minus` is plus's horizontal arm. Arms (centre to end): 7 for the
  stand-alone glyphs (plus and minus span 14; x spans 9.9 on each axis),
  4.5 inside a ring (`x-circle`), 5 for `x-small`, 3.5 beside a person
  (`user-plus`). So an animation minus → plus → x keeps every end on the
  same circle.
- **Simplicity:** at most 5 elements an icon; no detail that vanishes at
  16px. If a detail does not read at 16px, remove it.
- **Arrows:** head = two strokes of 5 units at 45°; shaft at least 12.
- **Round arrows (`refresh`, `history`, round 2; the round 1 corner head
  was rejected):** a normal head, the straight arrows' size (legs 4.95 at
  45°, height 3.5), oriented at its BASE: the arc (r 8.5, centre 12, 12)
  ends at B (48° on the clock face since round 3, so history's head clears
  its hands at 16; it was 40°); the head's axis is the tangent
  at B; the line runs on straight to the tip; the leg ends sit at B ± the
  normal × 3.5, so the head's base passes through B, square to the arc.
  The arc starts 62° past the head; the start is 6 units from the nearest
  leg end. The "balance" option (B and the tip both on the circle, axis =
  the chord) is kept in round 2's review. `history` is the mirror, with
  the clock's hands at 0.7 of the ring (round 3; 0.8 touched the head at 16).
- **phone (round 3):** round 1's receiver as an outline at the full
  keyline: an earpiece pad and a mouthpiece pad joined by a thinner curved
  neck, the hollow facing the upper right
  (`M3 6C3 4.2 4.2 3 6 3H8.5L10.5 8L8 9.5A11 11 0 0 0 14.5 16L16 13.5L21 15.5V18C21 19.8 19.8 21 18 21A15 15 0 0 1 3 6Z`).
- **WhatsApp (round 3, brand mark):** our line on a circle of centre-line
  r 9.4 (the ink about 2.6 to 21.4), opened between 8 o'clock and 6:30 for
  a short sharp tail whose tip is (2.3, 21.7), the keyline square's
  bottom-left corner. Inside, a SOLID receiver (`stroke="none"`) 10.3 x
  10.3 centred on (12, 12): a band bent round a centre at its upper right,
  outer radius 6.86, neck 2.1 thick, pads 3.1 thick and 42° long stepping in on
  the hollow side, earpiece steep at the upper left, mouthpiece shallow at
  the lower right, outer pad corners 1.25, steps 0.4. The same drawing at
  16, 20 and 24 (it passes the clear-space test at 16). An outline version
  is shown only for comparison in the review.
- **qr-code (round 3):** finders 7.5 wide (2.5 to 10, 14 to 21.5) with
  corner 1.5 and a line-sized centre dot; the module corner two Ls and a
  dot. At 16 (small drawing): the finders solid, the module corner two Ls.
  Hollow finders without centre were the other option.
- **palette (round 3):** wells moved in to an arc of r 4.25 about
  (10.75, 11.5), line-sized dots: four by default, three at 16 (small).
- **People and badges (round 3):** head to shoulders at least 3.75 units
  (`user`: shoulders 6.25 high; `users`: heads r 3 at (7, 7.5) and
  (17, 6.5)); the badge plus beside a person has arm 3 (it was 3.5).
- **Handset, round 2 (replaced in round 3):** one band bent a
  quarter turn round a centre at its upper right, with a pad at each end
  reaching further in; every turn has the squircle corner. `phone`: outer
  r 18, body inner r 12 (6 wide), pads to r 9, centre (21, 3). In
  `whatsapp`: outer r 11, body r 7 (4 wide), pads to r 5, centre
  (17.5, 6.5): at 16px with a 1.36px line the inside is 4 − 2.04 = 1.96
  units clear at its narrowest, at 20px 2.37.
- **The "-off" family (round 3; round 2's one-sided cut is withdrawn and
  its code deleted): nothing of the base icon is removed.** The whole base,
  plus one slash at 45° (top left to bottom right, the direction of
  `circle-slash`), fitted to the base's ink corner to corner rather than
  one fixed length. Plain crossing. Only if a crossing is muddy at true
  size may the base be nicked, symmetrically on BOTH sides of the slash by
  the same small clearance; never a half dropped, never one side cut.
  - `wifi-off` = the whole `wifi` + slash `M6.25 5.5L19.25 18.5` (it spans
    the wifi's height, 0.75 up-right of the centre line so it clears the
    dot at 16).
  - `eye-off` = the whole `eye` with its pupil + slash `M5 5L19 19`; the
    16px drawing drops the pupil.
- **wifi:** a dot and two arcs about it (r 6 and 12, ±45°, dot at 12, 17.5),
  its ink 5.5 to 18.7, centred; three arcs (4.5 / 9 / 13.5) clogged at 16.
- **Loader (round 2):** a faint full ring (r 9, `opacity="0.25"`, the
  track) and a quarter arc at full strength from 12 to 3 o'clock. It spins
  by a class on the svg:
  `.icon-spin { animation: icon-spin 0.9s linear infinite; }`
  `@keyframes icon-spin { to { transform: rotate(360deg); } }`
  `@media (prefers-reduced-motion: reduce) { .icon-spin { animation: none; } }`
  Still, the track and the quarter still read as "loading". The spokes
  (B) and comet (C) options are kept in the review.
- **Clock hands (13 Dec):** on the r 9 ring the minute hand is 5.5 to 12
  o'clock and the hour hand 3.5 to 4 o'clock (one path through the centre).
  `history` and `calendar-clock` use the same hands, scaled to their ring.
  Round 2: `calendar-clock`'s badge is r 4 at (18, 18), 4 units below the
  header line, the outline cut at x 10.5 and y 10.5. Round 3: inside that
  small badge both hands reach the rim (12 and 4 o'clock), because a hand
  that stops short of a r 4 rim can never be 1px clear of it.

## Clear space (round 3, binding)

The line is the text's stem (1.36px on a phone, 1.19px on a laptop), so
small enclosed parts were losing their clear space. Every icon is now
judged by a raster test (`clog.mjs`, run inside `check.mjs`) and by
pixel-true enlargements of true-size renders (a 3x screenshot enlarged
with `image-rendering: pixelated`), not by vector magnification alone.

- Per icon, per size (16, 20, 24), per line (1.19, 1.36), with the drawing
  actually used at that size: render at 8x with a hairline (0.3px) and
  with the real line (dots at 1.8 / 2.4 x).
- **Holes:** every enclosed background region of the hairline render must
  still exist at the real line, and its **inscribed width** (twice the
  largest distance from a hole pixel to ink, by a distance transform) must
  be at least **1 CSS px**.
- **Gaps:** ink parts that are separate in the hairline render (two lines,
  a dot beside an outline) must stay separate, with at least **1 CSS px**
  of clear space at their closest approach.
- Not measured: parts of one continuous stroke that run close to each
  other without enclosing anything; the loader's 0.25 track (below the
  ink threshold).
- The check fails on any failure not in its written list of exceptions
  (`CLOG_EXCEPTIONS`, empty today). Round 2 had 62 failures; round 3 has 0.
- Rule of thumb it implies at 16 with a 1.36 line: two strokes need 3.54
  units between their centre lines; a line-sized dot needs 4.35 units from
  a stroke's centre line; parallel lines 4 apart pass.

## Small drawings (round 2)

- The pack has three display sizes: 16, 20, 24. Every icon has its
  default drawing. An icon may have a SMALL drawing, used at 16, when its
  default cannot stay clear at 16 (the clear-space test decides). Round 3:
  the switch point is per icon, `ICON_SMALL_UP_TO = { name: 16 | 20 }`
  (default 16): 20 only where the default cannot pass at 20. Today every
  switch point is 16.
- The small drawing keeps the same silhouette, keylines and position, so
  a size swap never shifts the icon or changes what it is; only the inside
  is simplified: fewer parts, a dot for a tiny square, a solid shape for
  an outline too narrow to stay open.
- Test: the clear-space test above. Small drawings may use solid parts.
- Stored as `ICON_GLYPHS_SMALL` and `ICON_SMALL_UP_TO` in `glyphs.js`
  (same keys as `ICON_GLYPHS`; no `-small` names, `x-small` is a real
  icon) and `svg/small/<name>.svg`. The contact sheet, the preview page
  and the pictures use it at and below its switch point.
- The list (12, all up to 16): `qr-code` (solid finders), `palette`
  (three wells), `list` (solid tiny squares), `key` (bow without its
  hole), `building` (two windows), `eye-off` (no pupil), `alert-triangle`,
  `info`, `help-circle` (the dot 4.5 from the stem, not 3.5), `grip`
  (line-sized dots), `pencil` (no line across the tip), `image` (the sun a
  dot, clear of frame and hills). Round 3 removed `whatsapp`'s and
  `calendar-clock`'s (no longer needed).
- **People:** head = circle r 4 (r 3 when two or more); shoulders = one
  open arc. No faces.
- **Consistency by family:** every "circle + mark" icon uses the same
  circle; every calendar the same body and rings; every file the same
  sheet and folded corner; every arrow the same head.
- **Balance:** optically centred; an icon with a heavy side is shifted
  half a unit to compensate.

## The list: 115 icons, full-word names

### Navigation (18)
list · calendar · user · users · user-plus · bar-chart · file · house ·
**sign-out** · settings (three sliders) · briefcase · rupee (the ₹ sign
as lines) · menu · menu-two-lines · menu-two-lines-short · menu-staggered ·
book · help-circle

The three menu alternates keep `menu`'s left edge (x 4): two equal lines at
y 9 and 15; the same with the lower line 10 long; three lines 16, 12, 8.

`sign-out` replaces both `log-out` and the unused `sign-out` of today.
Draw it properly: a door frame open on its right side (a tall bracket),
with an arrow leaving through the opening to the right. The arrow is the
subject; it must read as "leave" at 16px.

### Actions (14)
pencil · check · plus · x · x-small (span 8) · download · trash · copy ·
undo · merge · archive · mail · whatsapp · search

### Chevrons and arrows (12)
chevron-right · chevron-down · chevron-left · chevron-up ·
more-vertical · more-horizontal · arrow-left · arrow-right · arrow-up ·
arrow-down · external-link · grip (the six-dot drag handle)

### Status (12)
clock · circle-slash · alert-triangle · info · lock · eye · eye-off ·
wifi · wifi-off · check-circle · x-circle · loader (a faint track and a
quarter arc)

### Scheduling and place (5)
calendar-clock · repeat · map-pin · video · phone

### Money (7)
receipt · printer · wallet · bank (a pediment on columns) · qr-code ·
credit-card · percent

### Messages and care (6)
send (a paper plane) · message (a speech bubble) · bell · target ·
clipboard · package

### Account and settings (13)
shield · key · globe · smartphone · palette · building · sidebar-left ·
sidebar-right · sidebar-left-close · sidebar-left-open ·
sidebar-right-close · sidebar-right-open · user-circle

The six sidebar icons share one box (the wide keyline, 2…22 by 4…20) and a
divider at x 9 (left) or x 15 (right). A toggle adds a small chevron (3.5
wide, 7 tall) centred in the main area, pointing the way the panel will
move: left-close ‹, left-open ›, right-close ›, right-open ‹.

### Files and things (9)
image · upload · folder · paperclip · share · tag · pin · star · camera

### Lists and editor (8)
list-bullet · list-numbered · checklist · minus · link · filter · sort ·
history

### Theme (3)
monitor · sun · moon

### From the usage references (8)
compose (a pencil over a square: "new") · sparkle · mic · thumbs-up ·
thumbs-down · expand · refresh · sign-in (the mirror of sign-out: the
arrow enters)

Count: 18 + 14 + 12 + 12 + 5 + 7 + 6 + 13 + 9 + 8 + 3 + 8 = 115.

## Deliverables (all at the repository root)

- `glyphs.js`: `var ICON_GLYPHS = { 'name': '<inner markup>', … };` in the
  group order above, one line an icon.
- `svg/<name>.svg`: one file an icon, with the wrapper.
- `index.html` (+ css, js): the contact sheet. Every icon at 16, 20, 24,
  its name under it, grouped as above. Controls: line 1 · 1.25 · 1.5,
  light · dark. A second view: every icon at 96px over the 24 grid with
  the keylines drawn, to judge the geometry.
- `check.mjs`: fails if an icon is missing or extra, uses a forbidden
  element or attribute, has a dot that is not a zero-length subpath on a
  dot-class path, has geometry outside 2…22 (no exemptions), has a fill
  outside whatsapp's small drawing or an opacity outside the loader; small
  drawings are checked by the same rules and each needs a default.
- `shots/`: one PNG per group at 1.25px (the three sizes), and one PNG
  per group of the 96px grid view.
- `README.md`: what the pack is, the rules in ten lines, how to run the
  check, and a list of the icons the builder is least sure about.
