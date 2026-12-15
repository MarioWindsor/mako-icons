/* ==========================================================================
 * svg-file.mjs: the stand-alone svg for one file set (0.3.0), shared by make-svg.mjs, build.mjs,
 * check.mjs and tools/sheet.mjs, so every copy of an icon is the same file.
 * A file set is a drawing with a line (sizes.mjs FILE_SETS): small 1.65, medium 1.63, medium-light 1.32
 * (the medium drawing), large 1.32, on the 24 grid, scaling with the icon, so at 1.25em it equals the
 * stem of the text at the weight it is set in. The functions take the set's name (small, medium,
 * medium-light, large). Dots are written on their path: icon-dot 1.8 x the line, icon-dot-large 2.4 x.
 * No vector-effect.
 * ========================================================================== */

import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { LINES, DOT, DOT_LARGE, FILE_SETS } from './sizes.mjs';

export function units(value) {
	return String(Math.round(value * 1000) / 1000);
}

/* the svg attributes of a file set (without the tag) */
export function svgAttributes(set) {
	return 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + units(LINES[set]) + '" stroke-linecap="round" stroke-linejoin="round"';
}

/* the inner markup with the dots' widths written on them */
export function svgInner(markup, set) {
	var line = LINES[set];
	return markup
		.replace(/class="icon-dot"/g, 'class="icon-dot" stroke-width="' + units(line * DOT) + '"')
		.replace(/class="icon-dot-large"/g, 'class="icon-dot-large" stroke-width="' + units(line * DOT_LARGE) + '"');
}

/* the whole file; extra: more attributes for the svg tag (e.g. class, aria-hidden) */
export function svgFile(markup, set, extra) {
	return '<svg xmlns="http://www.w3.org/2000/svg" ' + (extra ? extra + ' ' : '') + svgAttributes(set) + '>' + svgInner(markup, set) + '</svg>';
}

/* the markup of an icon for a file set: the set's drawing, its own or the medium */
export function markupFor(set, medium, small, large) {
	var drawing = set === 'small' ? 'small' : set === 'large' ? 'large' : 'medium';
	if (drawing === 'small' && small) { return small; }
	if (drawing === 'large' && large) { return large; }
	return medium;
}

/* the four folders of one tree (svg/ here, dist/svg/ in build.mjs): every icon in each */
export function writeTree(root, glyphs, small, large) {
	rmSync(root, { recursive: true, force: true });
	for (var f = 0; f < FILE_SETS.length; f++) {
		mkdirSync(root + FILE_SETS[f].folder, { recursive: true });
	}
	var names = Object.keys(glyphs);
	for (var i = 0; i < names.length; i++) {
		var name = names[i];
		for (var s = 0; s < FILE_SETS.length; s++) {
			var set = FILE_SETS[s];
			writeFileSync(root + set.folder + name + '.svg', svgFile(markupFor(set.name, glyphs[name], small[name], large[name]), set.name) + '\n');
		}
	}
	return names.length;
}
