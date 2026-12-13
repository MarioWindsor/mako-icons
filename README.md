# Mako icons

115 thin, rounded line icons on a 24 grid, made for Mako SaaS (first used by Pomello). Every path is
built in `draw.mjs` from the spec's keylines (`docs/icon-spec.md`); nothing is copied from another
icon set. `whatsapp` is a brand mark drawn in its owner's shape. Twelve icons also have a simpler
**small drawing** used at 16px (`ICON_GLYPHS_SMALL`, `ICON_SMALL_UP_TO`, `svg/small/`, `dist/svg/16/`).
Every drawing must pass the **clear-space test** (`clog.mjs`).

## Status

Version 0.2.0 (14 Dec 2026): the sizes of Mako SaaS. A working draft, not approved. What is decided and what is open:
`docs/DECISIONS.md`. Earlier rounds: `history/HISTORY.md`.

## Sizes

Five sizes: Mako SaaS's four icon roles plus the 24 grid. The line is fixed and part of the drawing,
written on the 24 grid, and stops at 2px (`sizes.mjs`).

| Size | Mako SaaS role | Drawing | Line on the grid | Line | Files, symbol, class |
|---|---|---|---|---|---|
| 16 | `--icon-small` | small where the icon has one | 1.5 | 1px | `svg/16/` (small) or `svg/`, `#<name>-16`, `mako-icon-16` |
| 20 | `--icon` (everyday, beside 14 and 16px text) | default | 1.5 | 1.25px | `svg/`, `#<name>`, `mako-icon-20` |
| 24 | none (the grid) | default | 1.5 | 1.5px | `svg/`, `#<name>`, `mako-icon-24` |
| 32 | `--icon-large` | default | 1.5 | 2px | `svg/`, `#<name>`, `mako-icon-32` |
| 64 | `--icon-xlarge` | default | 0.75 | 2px | `svg/64/`, `#<name>-64`, `mako-icon-64` |

Dots are 1.8 and 2.4 × the line at every size. 16 and 64 need their own files (a mask or an `<img>`
cannot change a line), so use the size class or the `-16` / `-64` file; 20, 24 and 32 share one
file. With no size class the stylesheet's icon is 1.25em: 20px beside 16px text.
`dist/mako-icons.json` lists the sizes with their roles, lines and files for a product's generator.

## Build

Needs Node 18+ and Google Chrome (the checks run it headless through `playwright-core`; set
`CHROME_PATH` for another Chrome or Chromium).

```
npm install
npm run draw            # draw.mjs → glyphs.js, candidates.js
npm run svg             # make-svg.mjs → svg/, svg/small/
npm run check           # check.mjs: PASS, clear-space failures 0 (at the fixed line)
npm run build           # build.mjs → dist/
npm run preview-check   # preview-check.mjs: dist/index.html headless at 390 wide, JS off and on
npm run all             # all of the above, in order
```

`dist/` is committed; the host serves it as it is (`netlify.toml`: publish `dist`, no build command).
Run `npm run build` and commit `dist/` after any change to a drawing.

## Use

`dist/` is a small static CDN. Three ways:

1. **Any site, the stylesheet.** The icon is a CSS mask in the text colour, 1.25em by default.

   ```html
   <link rel="stylesheet" href="https://<host>/mako-icons.css">
   <span class="mako-icon mako-icon-house"></span>
   <span class="mako-icon mako-icon-16 mako-icon-qr-code"></span>  <!-- 16px uses the small drawing -->
   <span class="mako-icon mako-icon-64 mako-icon-calendar"></span> <!-- 64px uses svg/64/, line 2px -->
   ```

   Sizes: `mako-icon-16`, `-20`, `-24`, `-32`, `-64`. The mask files are fetched across sites, so the host sends
   `Access-Control-Allow-Origin: *` (`dist/_headers`).

2. **Same site only, the sprite.** Browsers do not load `<use>` from another site, so host
   `mako-icons.svg` next to the page.

   ```html
   <svg width="24" height="24" aria-hidden="true"><use href="/mako-icons.svg#house"/></svg>
   <svg width="16" height="16" aria-hidden="true"><use href="/mako-icons.svg#qr-code-16"/></svg>
   <svg width="64" height="64" aria-hidden="true"><use href="/mako-icons.svg#calendar-64"/></svg>
   ```

3. **Copy a file** from `dist/svg/` (16: `dist/svg/16/` for the small drawings; 64: `dist/svg/64/`) and
   paste it inline, or use it as an `<img>`.

Every hosted file carries its own attributes (`stroke="currentColor"`, `fill="none"`, round caps and
joins, `stroke-width="1.5"` with dots 2.7 and 3.6; in `svg/64/` 0.75 with dots 1.35 and 1.8), so
nothing else is needed. `dist/mako-icons.json` lists the version, the count, the line, the sizes
(role, line on the grid and in px, drawing, files, class), the groups and the small drawings' switch points.
`dist/index.html` is the preview page; `dist/test-cdn.html` checks the stylesheet route.

## Files

- `draw.mjs`: the source. Shared shapes (circle keylines, the squircle corner, calendar body, file
  sheet, arrow head, person, tray, door frame) and every glyph. Writes `glyphs.js` and `candidates.js`.
- `glyphs.js`: `ICON_GLYPHS` (one line an icon, spec group order), `ICON_GLYPHS_SMALL`,
  `ICON_SMALL_UP_TO`, `ICON_GROUPS`. Generated; do not edit by hand.
- `candidates.js`: the candidate drawings compared in the reviews (written by `draw.mjs`).
- `make-svg.mjs` + `svg-file.mjs`: `svg/<name>.svg` (115) and `svg/small/<name>.svg` (12), the
  source copies, with a 1.25 non-scaling line as a default (not the hosted line; products use `dist/`).
  `check.mjs` checks these files against `glyphs.js`.
- `sizes.mjs`: the five sizes, their Mako SaaS roles and lines. Read by the build, the preview, its
  check and the clear-space test.
- `build.mjs`: `dist/` (the hosted files, with the fixed line).
- `build-preview.mjs`: the preview page `dist/index.html` (self-contained, works with JavaScript off,
  on Mako SaaS's tokens; Size 16 · 20 · 24 · 32 · 64, 20 by default; Theme Auto · Light · Dark).
  `build.mjs` calls it.
- `mako-saas-tokens.css`: a marked copy of Mako SaaS 0.2.0's root sizes and theme roles, for this
  repository's own pages (linked by the contact sheet, inlined into the preview).
- `preview-check.mjs`: checks `dist/index.html` headless (JS off and on, 0 requests, 0 errors, no
  sideways scroll at 390, bar height, each size's px and line, small drawings at 16, buttons and
  fields 48 high, Close).
- `clog.mjs`: the clear-space test (holes and gaps at 16 / 20 / 24, at the fixed line 1 / 1.25 / 1.5px, 1 CSS px).
  `node clog-table.mjs [glyphs file] [out.json]` prints it for any glyph file, e.g. one in `history/`.
- `check.mjs`: the mechanical check (below).
- `index.html`, `pack.css`, `pack.js`: the contact sheet, on Mako SaaS's tokens. Sizes view (16, 20, 24,
  32, 64 side by side, each with its fixed line) and Grid view (96 over the 24 grid with the keylines,
  line 2px); theme Auto · Light · Dark.
- `shoot.mjs`: `shots/` (per group: sizes and grid), 2x. `review.mjs`, `review-phone.mjs`: the review
  pictures of rounds 1 and 3 (`review-phone.mjs` needs `shots/clog-round2.json` and
  `shots/clog-round3.json`: run `node clog-table.mjs history/glyphs-round2.js shots/clog-round2.json`
  and `node clog-table.mjs glyphs.js shots/clog-round3.json` first). `shots/` is not committed.
- `tools/browser.mjs`: `launch()`, headless Chrome for the checks and pictures.
- `history/`: the pack before rounds 1, 2 and 3 (`history/HISTORY.md`).
- `docs/icon-spec.md`: the drawing spec. `docs/DECISIONS.md`: where things stand.

After editing a glyph: `node draw.mjs && node make-svg.mjs && node check.mjs && node build.mjs && node preview-check.mjs`.

## The rules in ten lines

1. 24 × 24 grid; all geometry inside 2…22.
2. The source drawings carry no line width. The hosted files (`dist/`) add a fixed line that is part of the drawing, capped at 2px: 1.5 on the 24 grid at 16, 20, 24 and 32 (1, 1.25, 1.5, 2px), 0.75 at 64 (2px). The contact sheet, the preview and the clear-space test use the same line.
3. Elements: `path`, `circle`, `line`, `polyline`, `ellipse`. No `rect`, transform, group or stroke-width; fills only in small drawings and the brand mark, the one opacity the loader's track.
4. Keylines: circle r 10 (r 9 when it holds a mark); square 18; tall 16 × 20; wide 20 × 16.
5. Corners are squircles: one cubic, controls 0.2 × s from the corner; s = 5 (shorter side ≥ 14), 4 (10–13), 3 (below 10).
6. Parallel lines at least 4 units apart, centre to centre.
7. Whole units, half units for balance, at most 2 decimals.
8. Dots are zero-length round caps (`M x y h0.01`), all in one `path class="icon-dot"` (1.8 × the line) or `icon-dot-large` (2.4 ×).
9. At most 5 elements an icon.
10. Arrow head: two 5-unit strokes at 45°, shaft at least 12. x = plus turned 45° (arm 7; ring 4.5; x-small 5; badge 3.5). People: head r 4 (r 3 in a group), one shoulder arc.

## Check

`node check.mjs` fails on a missing, extra or forbidden name (`log-in`, `log-out`, `sidebar`), a forbidden
element or attribute, any fill but whatsapp's handset, a dot that is not zero-length subpaths on a
dot-class path, transform / stroke-width / style, more than 5 elements, more than 2 decimals, any `rect`,
geometry outside 2…22 measured with `getBBox` (no exemptions), an `svg/` file out of step with
`glyphs.js`, the sheet's dot widths not being 1.8 / 2.4 × the line, and any console error on the sheet.

## Where the pack bends a rule

- `user-circle`: the head is r 3.5, not r 4; an r 4 head left no room between head and shoulders inside the r 10 circle.
- `clipboard`: the clip is a 6 × 6 box with s 3 corners (fully round); a lower clip cannot take s 3.
- `video`: the lens corners use s 2.5 (they are not 90° box corners).
- `expand`: one continuous diagonal with a head at each end, so the shaft rule holds.

## Least sure about

- `loader`: the 0.25 track is faint at 16 on a light ground.
- `wifi-off` at 16: the slash crossing the small arc is dense but reads; no nick was needed by the test.
- `calendar-clock`: with both hands to the rim the badge reads a little like a pie chart.
- `bell`: the clapper had to move back to 3.75 below the rim to stay clear at 16.
- `merge`: entries now straight with squircle turns; at 16 px it is still a Y with an arrow.
- Dots at 48 and 96 look small: by the rule they keep the line's size, like the line itself.
- `palette`: the open-ring wells are near blobs at 16 px.
- `star`: softened points; still the sharpest shape in the pack.
- `thumbs-up` / `thumbs-down`: blocky hand.

## Fix round (13 Dec)

pencil sharpened tip on a slanted bar · mail flap from the top corners to the centre ·
merge two curves joining into one stem and a head · list-numbered two rows with large 1 and 2 ·
key larger bow, longer shaft, two teeth · wifi-off two arcs, dot, slash · eye-off no pupil ·
qr-code three cells in one path plus a 2 × 2 of dots · calendar-clock smaller clock clear of the
header, outline cut around it · palette three dots · history / refresh head on the arc's end, legs
either side of the tangent · star inner radius 5.2 and the corner curve on every point.

## Redraw round (13 Dec, owner's review)

Dots → zero-length round caps (1.8 / 2.4 × line) · punctuation re-spaced (3.5 stem-to-dot, centred) ·
smartphone home bar · refresh / history corner head at the arc's end (r 8.5, legs 4.5) ·
key B horizontal · qr-code square finders (corner 1.5) with square centres · palette B rings, side scoop ·
whatsapp B solid handset · mail flap from the corner curves, squircle vertex · x = plus turned 45° (arm 7) ·
clock A (minute 5.5 to 12, hour 3.5 to 4) shared by history and calendar-clock · merge straight entries ·
wifi-off B · new: three menus, sidebar-left / -right and four toggles. Candidates in `candidates.js`.

## Round 2 (13 Dec, owner's review of round 1)

whatsapp outline handset (band, 4 wide; solid at 16) · phone = the same band · refresh / history normal head
oriented at its base · wifi (new, 2 arcs) · the "-off" family = base + one slash `M4 4L20 20`, base cleared
2.5 on the slash's upper-right side · eye-off keeps its pupil · loader = faint track + quarter (spins, still
under reduced motion) · alert-triangle mark 1 unit up · book soft corners · key larger bow with a hole ·
calendar-clock smaller badge · thumbs calmer · list square marks · bell clapper closer · small drawings for
qr-code, whatsapp, palette, calendar-clock, list, key, building, eye-off. Merge left as it is (no clearer
"two become one" found that reads at 16).

## Round 3 (13 Dec): clear space

New clear-space test (round 2: 62 failures; now 0). whatsapp in its owner's shape (solid receiver, every size) ·
phone back to round 1's receiver · qr-code finders with a line dot, solid at 16 · palette wells moved in, 3 at 16 ·
the "-off" family keeps the whole base (no cuts), slash fitted to the shape · wifi centred · people spaced, badge arm 3 ·
file fold 7 · bank columns · bell clapper 3.75 clear · sun r 3.5, rays 7.25–9.75 · sparkle's small star a plus ·
calendar-clock badge hands to the rim · history hands 0.7, round-arrow head at 48° · merge branches meet cleanly ·
small drawings for punctuation, grip, pencil, image, list. Switch points per icon (`ICON_SMALL_UP_TO`, all 16).
