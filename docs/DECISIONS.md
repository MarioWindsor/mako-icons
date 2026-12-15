# Mako icons: where things stand (16 Dec 2026)

## Status
Version 0.3.0. 115 icons, all reviewed or redrawn for nine text sizes: 29 have their own small drawing,
31 their own large one. Not yet used in a product. Spec: `docs/icon-spec.md` (binding); direction for each
icon: `docs/drawing-brief.md`.

## Decided by the owner
- 15 Dec 2026, the brief at the top of the spec: "each font size has an appropriately detailed icon,
  sized proportionally, while being mindful of line height; the line thickness should be the line
  thickness of the font at that size in regular (400); the level of detail can vary, smaller or larger,
  so don't hesitate to redraw; thin and rounded, squircle style; don't mess with brand icons; small
  components within the icon can go from outline to fill as it shrinks."
- 16 Dec 2026, on the line beside headings: "so should we make our bigger icons thinner? it would fix
  the issue with qr code as well i think", then "i approve". The line equals the stem of the text at the
  weight Mako SaaS sets it in: 400 up to 16px, 300 from 20px (1.32 on the 24 grid). 20 and 24 keep the
  medium drawing with the light line (the medium-light file set); 32 to 64 the large drawing at 1.32.
  This replaces "the line equals the text's stem at weight 400" (15 Dec 2026), which itself replaced the
  0.2.0 decisions "the line is fixed: 1px at 16 … 1.5px at 24", "large icons stay thin: the line stops at
  2px" and "no rule that derives the line from the text". The line is still not capped.
- 15 Dec 2026: "make sure to do a visual weight and prototype match not just technical specification
  match" (spec, section 8): weight, prototype and in-place judgement outrank the check.
- 15 Dec 2026, on the phone: "losing its meaning for the sake of stylisation". Meaning before style: name the
  two or three features that make an object itself, and protect them. Soften corners, never features.
- 15 Dec 2026, on sparkle: it "looks like add sparkle or sparkle plus". No plus and no crossed strokes at any size.
- 15 Dec 2026, on the bell: its "dangling part" was too large at some sizes. A secondary part keeps one
  proportion to its parent at every size and never grows with it.
- 16 Dec 2026, on icon sizes: "since all the text sizes use even numbers, do you think an even number icon
  size or bounding box container would be required to avoid excessive sub pixel antialiasing issues? as
  well as spacing and alignment issues?" Every icon size is an even number of px, about 1.25 times the
  text: 12 → 16, 14 → 18, 16 → 20, 20 → 24, 24 → 30, 32 → 40, 40 → 50, 48 → 60, 64 → 80. The small file set's
  line becomes 1.65 on the grid (1.10px at 16 against the stem's 1.07; 1.24px at 18 against 1.25).
- 16 Dec 2026, placement: in running text an icon's centre sits 0.375em above the baseline (where flex
  centring in a button or chip puts it), rounded to a whole px: 4, 5, 6, 7, 9, 12, 15, 18, 24. Its margin box
  has no height, so it never makes a line taller. In a button, chip or label the container centres it
  (align-items center, the text's line-height equal to the icon size).
- The icon is about 1.25 times its text (Mako SaaS's `--lineheight-tight`), an even px; nine text sizes, three drawings:
  small (12, 14), medium (16, 20, 24), large (32 to 64); four file sets: small, medium, medium-light
  (20, 24), large.
- Brand marks follow their owner's shape: whatsapp's 0.2.0 markup serves all three drawings, untouched;
  only its line follows the file set like every icon's.
- qr-code (16 Dec 2026): the centre of each finder is a dot at small, a SOLID small squircle at medium
  (16 to 24, no pinhole), an outlined square 2.4 on the centre line at large (its hole open at 40px).
  Only the small dot stays a written exception to the clear-space test.
- Names: full words, single hyphens. One icon for leaving: sign-out, with sign-in.

## Decided in the build, on trial (15 Dec 2026, 0.3.0)
- One list of sizes in `sizes.mjs` (text, role, weight, icon px, drawing, file set; lines per file set),
  read by every script.
- Lines on the 24 grid: small 1.65, medium 1.63, medium-light and large 1.32 (San Francisco's stem:
  0.0892em at 12 and 14 and 0.085em at 16 at weight 400; 0.0686em at 300). The files are within 0.05px of
  the measured stem (1.32 against 1.37 at 20, 4.40 against 4.39 at 64); the page shows the files' figures.
- `glyphs.js`: `ICON_LINES` is keyed by file set (small, medium, medium-light, large); `ICON_SIZES` says,
  per text size, the weight, icon, drawing, set and line, so a generator knows 20 and 24 take the
  medium drawing at 1.32.
- Drawing is split into `draw/kit.mjs` and four section files (`draw/a.mjs` … `d.mjs`, the brief's
  sections), so artists work in parallel; whatsapp is in c.mjs (communication).
- `ICON_SMALL_UP_TO` is kept for products' generators with a new meaning: the largest text size a small
  drawing serves (14). `candidates.js` is dropped (only the retired review scripts read it).
- Every folder and every sprite symbol set holds every icon (own drawing or the medium), so a product
  never needs to know which icons have their own.
- `.mako-icon-12` … `-64` set `font-size` to the text size, so the icon is 1.25em of it and its
  inline placement (−0.125em) matches that text.
- Clear-space test: once per file set at the smallest icon it serves (16px small 1px, 20px medium 1px,
  24px medium-light 1px, 40px large 1.5px), with the drawing that actually serves there. At the even sizes
  two drawings needed a touch (16 Dec 2026): user-circle small's shoulders now end on the ring, as in
  medium; building got a small drawing without the wing window (1px clear does not fit in the wing at 16).
- The bare `.mako-icon` keeps vertical-align -0.125em and margin-block -0.125em: measured, that already puts
  its centre 0.375em above the baseline.
- The page sets the opening sentence, the scale rows from 20 up and the clinic app's page heading at
  weight 300, the weight the icon's line matches there.
- `tools/sheet.mjs` replaces the contact sheet (index.html, pack.css, pack.js), review.mjs,
  review-phone.mjs, shoot.mjs and clog-table.mjs (all in git history).
- The page (`page/`, built into `dist/index.html`) is a type specimen: one icon at nine text sizes, its three
  drawings, the full set, the icons in use. Copied addresses carry the full host (`page/data.mjs`).
- An icon on its own line (a tab bar, an empty state) takes its own size, not the size of the word under it.
- The sidebar toggles need a label or tooltip: two blind readers could not tell them apart.

## The public site (16 Dec 2026, for the launch)
- Owner: MIT licence, "Mario Windsor & Co" as copyright holder, github.com/MarioWindsor/mako-icons public,
  contact hello@mariowindsor.com, a maker's link to https://mariowindsor.com on every page (no nofollow).
- Owner: the theme switch is Pomello's compact pill (monitor, sun, moon; 24 px buttons, 16 px icon), the
  chosen one ringed in ink. The icon dialog and "Three drawings" show each drawing at its real sizes first,
  then enlarged "to compare the detail". Text of 20 px and up is weight 300 everywhere (checked per page).
- In the build: seven pages from `page/` by `build-site.mjs`, each self-contained (inlined styles and
  scripts, inline svg); flat `*.html` files so links work from disk and on Netlify; the navigation takes its
  own row below 1000 px, so the phone needs no menu button; the zip is written with node:zlib, no
  dependency; the Why page compares against our own 0.2.0 drawing and names no other icon set.

## How the set was judged (15 and 16 Dec 2026)
Two readers with no names and no knowledge of the pack named the shuffled set at 15px, then at 50px: 115 of
115 both times, no guesses. What they found weak was redrawn after the first reading (wifi-off, palette,
users, key, mail, wallet, list, pin) or after the second (calendar large). Reasons for single drawings are
comments beside each icon in `draw/a.mjs` … `d.mjs`.

## Open
- Not used in Pomello yet. Mako SaaS still sizes icons 16 / 20 / 32 / 64 (`--icon-*`), not 1.25em of the text.
- Beside text of 20px or more that is not weight 300 (a bold heading), the icon is a little thin.
- whatsapp's receiver is a solid with stroke="none": it keeps its size while the ring thins from 20px up,
  so the mark looks slightly heavier inside than at 16. Left untouched (brand rule).
- Not checked in Safari, on a phone, or beside Segoe UI and Roboto (the stem was measured on San Francisco).
