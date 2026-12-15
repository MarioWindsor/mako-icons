/* ==========================================================================
 * make-svg.mjs: the source copies from glyphs.js (0.3.0).
 *   svg/small/<name>.svg          small drawing, line 1.65 (12, 14px text): its own, or the medium
 *   svg/<name>.svg                medium drawing, line 1.63 (16px text)
 *   svg/medium-light/<name>.svg   medium drawing, line 1.32 (20, 24px text, set at weight 300)
 *   svg/large/<name>.svg          large drawing, line 1.32 (32 to 64px text): its own, or the medium
 * Every icon is in every folder, each with its set's line (svg-file.mjs); dist/svg/ is the same.
 * Run: node make-svg.mjs
 * ========================================================================== */

import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { writeTree } from './svg-file.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = ICON_GLYPHS_SMALL; this.L = ICON_GLYPHS_LARGE;', sandbox);

var count = writeTree(HERE + 'svg/', sandbox.G, sandbox.S, sandbox.L);
console.log('svg written:', count, 'x 4 sets (small: ' + Object.keys(sandbox.S).length + ' own, medium, medium-light, large: ' + Object.keys(sandbox.L).length + ' own)');
