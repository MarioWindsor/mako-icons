# History

- `glyphs-before.js`: the first 106 icons, before any review round.
- `glyphs-round1.js`: the pack after the fix and redraw rounds (round 1).
- `glyphs-round2.js`: the pack after round 2 (the owner's review of round 1).
- `../glyphs.js` at the root is round 3 (clear space), the current state.
- To see one: `node clog-table.mjs history/<file>` prints its clear-space results; `review.mjs` and `review-phone.mjs` draw earlier states beside the current one. The contact sheet reads only the root `glyphs.js` (it expects the small-drawing tables, which these files lack in part), so it cannot show them as it is.
