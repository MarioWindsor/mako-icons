# Mako icons: drawing spec, 0.3.0 (15 Dec 2026)

Replaces the 0.2.0 spec (`history/0.2.0/icon-spec.md`). The owner's brief: "each font size has an
appropriately detailed icon, sized proportionally, while being mindful of line height; the line
thickness should be the line thickness of the font at that size in regular (400); the level of
detail can vary, smaller or larger, so don't hesitate to redraw; thin and rounded, squircle style;
don't mess with brand icons; small components within the icon can go from outline to fill as it
shrinks."

## 1. Size: one icon for each type size

The icon is **about 1.25 times the text** (Mako SaaS's `--lineheight-tight`), **rounded to an even
pixel** (the owner, 16 Dec 2026), so its box is a whole number of device pixels at 1x, 1.5x, 2x and 3x and
centres exactly in the framework's even containers (48 controls, 40 small controls, 24 chips, 72 tab bar).
At 24px the icon is the drawing grid itself, so every coordinate is a whole pixel.

| Text (role) | Weight | Icon | Centre | Line in the file (stem) | Drawing |
|---|---|---|---|---|---|
| 12 `--small` | 400 | 16 | 4 | 1.10 (1.07) | small |
| 14 `--label` | 400 | 18 | 5 | 1.24 (1.25) | small |
| 16 `--p` | 400 | 20 | 6 | 1.36 (1.36) | medium |
| 20 `--h6` | 300 | 24 | 7 | 1.32 (1.37) | medium, light line |
| 24 `--h5` | 300 | 30 | 9 | 1.65 (1.65) | medium, light line |
| 32 `--h4` | 300 | 40 | 12 | 2.20 (2.19) | large |
| 40 `--h3` | 300 | 50 | 15 | 2.75 (2.74) | large |
| 48 `--h2` | 300 | 60 | 18 | 3.30 (3.29) | large |
| 64 `--h1` | 300 | 80 | 24 | 4.40 (4.39) | large |

**The line follows the weight Mako SaaS gives that size** (the owner, 16 Dec 2026): 400 up to 16, 300 from
20 up, "the same pen" as `--fontweight-large-text`. Stems measured on San Francisco (lowercase l, Chrome at
16x): weight 400 is 0.0892em at 12 and 14 and 0.085em at 16; weight 300 is 0.0686em from 16 up. On the 24
grid: **1.65** small, **1.63** medium, **1.32** medium with the light line and large. The line is written once
per file and scales with the icon, so it is the stem, within 0.05px, at every size. Beside text of 20 or more
that is not weight 300, the icon is a little thin.

**Placement.** In running text the icon's centre sits 0.375em above the baseline, where flex centring in a
button or chip puts it, rounded to a whole px towards the capitals' middle (the Centre column): width and
height the icon size, `margin-block: -icon/2` (it never makes a line taller), `vertical-align: <centre>px`.
In a button, chip or label the container centres it (`align-items: center`, the text's line-height equal to
the icon size). The bare 1.25em icon, for a text size not in the table: `vertical-align: -0.125em;
margin-block: -0.125em` (centre 0.375em too).

## 2. Three drawings

Same silhouette, same keylines, same place: swapping drawings never shifts an icon or changes what
it is. Only the inside changes.

| | small (16, 18px) | medium (20px; 24, 30px with the light line) | large (40 to 80px) |
|---|---|---|---|
| Idea | one thing, instantly | the everyday icon | the same icon, crafted |
| Inside parts | 0 or 1 | 1 or 2 | 2 to 4 |
| A small part (under 7 units) | **solid** | outline, or solid if its hole would be under 1px | **outline**, with its own detail |
| Closest centre lines | 3.2 units | 2.9 | 2.6 |
| Dot centre to a line's centre | 3.8 | 3.5 | 3.2 |
| Clear space between ink | 1px at 16px (1.5 units) | 1px at 20px (1.2); 1px at 24px with the light line (1.0) | 1.5px at 40px (0.9) |

- Glyphs that are only strokes (chevrons, arrows, plus, check, x, menu) use one drawing for all
  three unless a size really gains from its own.
- Large must EARN its detail: it says more about the object (a date in the calendar, a fold, a
  hinge, a button). Never decoration, never noise. If in doubt leave it out.
- Small must not be a squashed medium: open the counters, drop parts, make a tiny part solid.

## 3. Grid and keylines

- 24 x 24; all centre lines inside 2…22.
- Circle r 10; r 9 when it holds a mark. Square 18 (3…21). Tall 16 x 20. Wide 20 x 16.
- Single strokes do not fill the keyline (chevron 6 x 12, plus 14).
- Optically centred, not just mathematically.
- Whole units, halves for balance, 2 decimals at most in curves.

## 4. Style: thin, rounded, squircle

- Round caps and joins everywhere. No sharp outer corner.
- Boxes have **squircle corners**: one cubic, controls 0.2 x s from the corner point; s 5 (shorter
  side 14 or more), 4 (10 to 13), 3 (below 10). Use the kit's `box` and `poly`.
- Slanted and pointed shapes (house, tag, shield, send, package, star, triangle) get the same soft
  corner at every vertex, s 1.5 to 4. None ends in a bare spike.
- True circles stay circles.
- One weight per icon. Never a thinner line for a detail.
- Solids: `fill="currentColor"` with the normal stroke when the shape needs its round join, or
  `stroke="none"` when exact. A mark cut out of a solid uses one path with `fill-rule="evenodd"`.
- Dots: zero-length round caps, `class="icon-dot"` (1.8 x the line) or `icon-dot-large` (2.4 x).
- Arrow heads: two strokes at 45 degrees, 5 units. All arrows share one head.
- "-off" icons: the whole base and one 45 degree slash. Cut the base clear on BOTH sides of the slash
  by the same small gap where the crossing would be muddy.
- Elements: `path circle line polyline ellipse`. No `rect`, transform, group, mask, style or
  stroke-width. At most 5 elements in small and medium, 7 in large.

## 5. Families match

Every calendar has one body; every file one sheet; every ring one circle; every person one head and
shoulders; every arrow one head; every badge sits in the same bottom-right place. Shared shapes live
in `draw/kit.mjs`.

## 6. Brand marks

`whatsapp` follows its owner's shape. It is not redrawn, simplified or restyled: its 0.2.0 geometry
is used for all three drawings, untouched.

## 7. Originality (binding)

Drawn from this spec. Never open, fetch, trace or copy an icon file or path from any set or product.
References were looked at for principles only: icon line equals text weight (Apple, Material), small
badges turn solid with the mark cut out (Material), soft squircle bodies with one accent (Hugeicons).

## 8. How a drawing is judged

The owner, 15 Dec 2026: "make sure to do a visual weight and prototype match not just technical
specification match." The numbers above are where a drawing starts, not the proof that it is right.
All four must pass; the first three are judged by eye and outrank the fourth.

1. **Visual weight.** Blur or squint: the icon is the same grey as the word beside it and as its
   neighbours in a row. The same line does not give the same weight: a dense icon (qr-code,
   printer, calendar with dots) looks darker, a sparse one (chevron, user) lighter; a solid looks
   heavier than its outline; a circle looks smaller than a square of the same width. Correct with
   size, spacing, the number of parts and the size of solids. The line itself stays the stem.
   The three drawings of one icon also carry the same grey.
2. **Prototype.** It is the picture people already have in their head for that thing: the most
   typical bell, bin, house, in its typical proportions and from its typical side. Name it cold, at
   16px, with no label: the first word that comes must be the right one, and no other meaning may
   come with it (the old sparkle said "add"). Being original or clever never costs recognition.
3. **In place.** Seen in real interface pieces (a button, a navigation row, a tab bar, a status
   chip, a heading, an empty state), not only on a sheet.
4. **The check.** `node check.mjs`: rules and clear space at 16, 20, 24 and 40px. Where the eye and a
   number disagree, the eye wins and the exception is written down with its reason.
