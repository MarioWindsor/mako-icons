# Mako icons

115 thin, rounded line icons drawn for text: each text size gets its own icon, about 1.25 times the text
size, rounded to an even number of pixels, with lines as thick as the letters beside it. Drawn from
geometry on a 24 grid for Mako SaaS. Nothing is copied from another icon set. `whatsapp` is a brand mark
in its owner's shape.

- Site: https://mako-icons.netlify.app/ (the icons, why they are different, how to use them)
- Download: https://mako-icons.netlify.app/mako-icons-0.3.0.zip
- Licence: MIT (`LICENSE`). The WhatsApp mark and the name "Mako" are not covered.
- Made by [Mario Windsor & Co](https://mariowindsor.com) · hello@mariowindsor.com

## Status

Version 0.3.0 (16 Dec 2026). All 115 icons reviewed or redrawn for nine text sizes; 29 have their own
small drawing, 32 their own large one. Spec: `docs/icon-spec.md` (binding). What each icon shows:
`docs/drawing-brief.md`. Decisions: `docs/DECISIONS.md`.

## The idea

An icon is **about 1.25 times the text** beside it, **rounded to an even pixel** (so its box is whole
device pixels at 1x, 1.5x, 2x, 3x and centres in Mako SaaS's even containers), and its line is that text's
stem at the weight Mako SaaS sets it in: 400 up to 16px, 300 from 20px. Nine text sizes, three drawings,
four file sets (a file set is a drawing with a line):

| Text | Role | Weight | Icon | Centre | Line (px) | Drawing | File set |
|---|---|---|---|---|---|---|---|
| 12 | `--small` | 400 | 16 | 4 | 1.10 | small | `svg/small/` |
| 14 | `--label` | 400 | 18 | 5 | 1.24 | small | `svg/small/` |
| 16 | `--p` | 400 | 20 | 6 | 1.36 | medium | `svg/` |
| 20 | `--h6` | 300 | 24 | 7 | 1.32 | medium, light line | `svg/medium-light/` |
| 24 | `--h5` | 300 | 30 | 9 | 1.65 | medium, light line | `svg/medium-light/` |
| 32 | `--h4` | 300 | 40 | 12 | 2.20 | large | `svg/large/` |
| 40 | `--h3` | 300 | 50 | 15 | 2.75 | large | `svg/large/` |
| 48 | `--h2` | 300 | 60 | 18 | 3.30 | large | `svg/large/` |
| 64 | `--h1` | 300 | 80 | 24 | 4.40 | large | `svg/large/` |

The line is written into each file on the 24 grid (small 1.65, medium 1.63, medium-light and large
1.32) and scales with the icon. Dots are 1.8 and 2.4 × the line. One source: `sizes.mjs`. (The px
figures are what the files give; the measured stems differ by 0.05px at most, e.g. 1.37 at 20.)
Centre: px above the baseline, 0.375em rounded to a whole px.

## Use

`dist/` is a small static CDN (`netlify.toml` publishes it as it is; commit it after a build).

1. **Any site, the stylesheet** (mask, text colour):

   ```html
   <link rel="stylesheet" href="https://mako-icons.netlify.app/mako-icons.css">
   <span class="mako-icon mako-icon-house"></span>                <!-- 1.25em, medium drawing (fallback) -->
   <span class="mako-icon mako-icon-12 mako-icon-house"></span>   <!-- beside 12px text: 16px, small -->
   <span class="mako-icon mako-icon-24 mako-icon-house"></span>   <!-- beside 24px text: 30px, medium, light line -->
   <span class="mako-icon mako-icon-large mako-icon-house"></span><!-- 1.25em, large drawing -->
   ```

   `mako-icon-12` … `mako-icon-64` are named after the **text** size: they set the icon's even size
   (16 … 80), its file set and its place on the line. The bare `mako-icon` is 1.25em, for a text size
   not in the list (not an even pixel).
   - **In running text** use the size class: the icon's centre sits 0.375em above the baseline and it
     never makes the line taller.
   - **In a button, chip or label** use flex with `align-items: center` and give the text a
     `line-height` equal to the icon size: the container centres them on whole pixels.

   `mako-icon-small`, `mako-icon-medium-light`, `mako-icon-large` switch the file set only.

2. **Same site only, the sprite** `mako-icons.svg`: symbols `house-small`, `house`,
   `house-medium-light`, `house-large`.

3. **Copy a file**: `dist/svg/small/`, `dist/svg/<name>.svg` (medium), `dist/svg/medium-light/`,
   `dist/svg/large/`. Every icon
   is in every folder, so a product never needs to know which icons have their own drawing.

`dist/mako-icons.json`: version, lines, the nine sizes (role, weight, icon px, drawing, file set,
line, files, symbol, class), the file sets with the icons that have their own drawing, the groups.
`glyphs.js` gives the same to a generator: `ICON_LINES` (per file set) and `ICON_SIZES` (per text
size: weight, icon, drawing, set, line); text 20 and 24 take `ICON_GLYPHS` with `ICON_LINES["medium-light"]`.

### Breaking changes from 0.2.0

- `mako-icon-16`, `-20`, `-24`, `-32`, `-64` now name the **text** size, not the icon: `-16` is a 20px
  icon (was 16px), `-64` an 80px icon (was 64px). `-12`, `-14`, `-40`, `-48` are new.
- `dist/svg/16/` and `dist/svg/64/` are gone: use `dist/svg/small/` and `dist/svg/large/`.
  Sprite symbols `<name>-16` / `<name>-64` are now `<name>-small` / `<name>-large`.
- Icons are even px (16, 18, 20, 24, 30, 40 … 80), about 1.25 × the text.
- The line is the text's stem at its weight (1.65 / 1.63 on the grid to 16px, 1.32 from 20px; was
  1.5) and no longer capped at 2px. 20 and 24px text use the new `medium-light` set.
- `.mako-icon` sits with `vertical-align: -0.125em; margin-block: -0.125em` (was `-0.25em`).
- `glyphs.js`: `ICON_SMALL_UP_TO` keeps its name and shape but now gives the largest **text** size a
  small drawing serves (14; was an icon size, 16). New: `ICON_GLYPHS_LARGE`, `ICON_LINES`, `ICON_DOT`,
  `ICON_DOT_LARGE`.

## Drawing (for artists)

- `draw/kit.mjs`: the shared helpers (numbers, squircle corners, boxes, rings, dots, solids and
  cut-outs, arrow heads, plus / x) and family shapes (calendar, person, file sheet, tray, door frames).
- `draw/a.mjs` … `draw/d.mjs`: the four sections of the brief, one artist each. Each exports `ICONS`:
  `name → { medium, small?, large? }`; a missing small or large means the medium serves there.
- Check your own work, no build needed: `node check.mjs --file a` or `node check.mjs --only bell,house`.
- Look at it: `node tools/sheet.mjs --file a --out shots/a.png`, then open the picture.
  `--weight` (grey beside words, sharp and blurred; prints ink coverage), `--cold` (15 and 20px,
  shuffled, no names; key in the console), `--ui` (button, navigation row, tab bar, chip, paragraph,
  heading, empty state). At most 6 icons a review picture; more split into `-1`, `-2` …
  Safe to run in parallel.

## Build

Needs Node 18+ and Google Chrome (headless through `playwright-core`; `CHROME_PATH` for another).

```
npm install
npm run all   # draw.mjs → make-svg.mjs → check.mjs → tools/images.mjs → build.mjs → preview-check.mjs
```

- `draw.mjs`: checks every name of `ICON_GROUPS` is drawn in exactly one section file; writes `glyphs.js`.
- `make-svg.mjs`: `svg/small/`, `svg/`, `svg/medium-light/`, `svg/large/` (the same files as `dist/svg/`).
- `check.mjs`: the rules of the spec (elements 5 / 5 / 7, solids, evenodd, dots, decimals, geometry
  2…22, the brand mark untouched) and clear space per file set at its real line (`clog.mjs`): small at
  16px (1px), medium at 20px (1px), medium-light at 24px (1px), large at 40px (1.5px). Written
  exceptions in `check.mjs` (qr-code small).
- `tools/images.mjs`: the site's pictures into `page/images/` (the 1200 × 630 Open Graph image, the 32 px
  favicon, the apple-touch-icon), drawn in headless Chrome.
- `build.mjs`: `dist/` (files, sprite, stylesheet, manifest, `test-cdn.html`, `_headers`), then the site
  (`build-site.mjs`).
- `build-site.mjs`: the pages of the site, each one self-contained (no request leaves the site), plus
  `favicon.svg`, `LICENSE`, `mako-icons-<version>.zip` (the svg folders, stylesheet, sprite, manifest,
  LICENSE, README.txt; written with node:zlib), `sitemap.xml`, `robots.txt`.
- The site's source is `page/`: `layout.html` (the frame and head of every page), `pages/*.html` (Icons,
  Why, Use, Licence, Changelog, Privacy, Terms), `parts/*.html` (header, footer, the home page's
  sections, the icon dialog), `page.css`, `early.js` (the saved theme before the first paint), `site.js`
  (every page), `home.js` (picker, search, dialog), `data.mjs` (pages, maker, contact, picker icons,
  captions, synonyms, display names), `images/`. The site works with JavaScript off.
- Captions in `page/data.mjs` carry the fingerprint of the drawing they describe; after a redraw the build
  names the caption to look at again (`node build-site.mjs --fingerprints` prints the current ones).
- `preview-check.mjs`: every page at 360, 390, 768, 1366 and 1920 (and at 390 with JavaScript off): no
  outside request, no error, no sideways scroll, text of 20 px or more at weight 300, the head's tags,
  links that resolve; the home page in depth (scale rows, the grid at each size, theme, picker, search,
  the dialog); LICENSE, the pictures' sizes, the zip (opened, every CRC checked); the stylesheet's classes.
- `mako-saas-tokens.css`: a marked copy of Mako SaaS 0.2.0's tokens, inlined into every page.
- `history/`: earlier states (`history/0.2.0/` holds the 0.2.0 glyphs, draw.mjs and spec).

## Licence

MIT © 2026 Mario Windsor & Co. Made by [Mario Windsor & Co](https://mariowindsor.com).
