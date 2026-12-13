/* ==========================================================================
 * make-svg.mjs: writes svg/<name>.svg (one file an icon) from glyphs.js.
 * Each file carries the line (1.25) and the dot sizes as attributes (svg-file.mjs).
 * Small drawings (16px only) go to svg/small/<name>.svg.
 * Run: node make-svg.mjs
 * ========================================================================== */

import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import vm from 'node:vm';
import { svgFile } from './svg-file.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.ICON_GLYPHS = ICON_GLYPHS; this.ICON_GLYPHS_SMALL = ICON_GLYPHS_SMALL;', sandbox);
var glyphs = sandbox.ICON_GLYPHS;
var smallGlyphs = sandbox.ICON_GLYPHS_SMALL;

mkdirSync(HERE + 'svg', { recursive: true });
var old = readdirSync(HERE + 'svg');
for (var i = 0; i < old.length; i++) {
	if (old[i].endsWith('.svg')) {
		unlinkSync(HERE + 'svg/' + old[i]);
	}
}

var names = Object.keys(glyphs);
for (var j = 0; j < names.length; j++) {
	writeFileSync(HERE + 'svg/' + names[j] + '.svg', svgFile(glyphs[names[j]]));
}
mkdirSync(HERE + 'svg/small', { recursive: true });
var oldSmall = readdirSync(HERE + 'svg/small');
for (var k = 0; k < oldSmall.length; k++) {
	if (oldSmall[k].endsWith('.svg')) {
		unlinkSync(HERE + 'svg/small/' + oldSmall[k]);
	}
}
var smallNames = Object.keys(smallGlyphs);
for (var m = 0; m < smallNames.length; m++) {
	writeFileSync(HERE + 'svg/small/' + smallNames[m] + '.svg', svgFile(smallGlyphs[smallNames[m]]));
}
console.log('svg written:', names.length, '| small:', smallNames.length);
