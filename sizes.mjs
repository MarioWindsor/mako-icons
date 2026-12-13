/* ==========================================================================
 * sizes.mjs: the sizes the pack serves (version 0.2.0, 14 Dec 2026). One list, read by build.mjs,
 * build-preview.mjs, preview-check.mjs and clog.mjs.
 * The line is fixed and part of the drawing, written on the 24 grid, and stops at 2px:
 *   16, 20, 24, 32: 1.5 on the grid (1px, 1.25px, 1.5px, 2px)
 *   64:             0.75 on the grid (2px), its own files (svg/64/), as 16 has svg/16/
 * Dots are 1.8 and 2.4 x the line, at every size.
 * role: the Mako SaaS root token for that size (24 is the grid size, not a role).
 * ========================================================================== */

export var LINE = 1.5;
export var DOT = 1.8;
export var DOT_LARGE = 2.4;

export var SIZES = [
	{ size: 16, role: '--icon-small', label: 'small', line: 1.5, drawing: 'small', folder: 'svg/16/', suffix: '-16' },
	{ size: 20, role: '--icon', label: 'icon', line: 1.5, drawing: 'default', folder: 'svg/', suffix: '' },
	{ size: 24, role: null, label: 'grid', line: 1.5, drawing: 'default', folder: 'svg/', suffix: '' },
	{ size: 32, role: '--icon-large', label: 'large', line: 1.5, drawing: 'default', folder: 'svg/', suffix: '' },
	{ size: 64, role: '--icon-xlarge', label: 'xlarge', line: 0.75, drawing: 'default', folder: 'svg/64/', suffix: '-64' }
];

/* the line in CSS px at a size */
export function linePx(entry) {
	return Math.round(entry.size * entry.line / 24 * 1000) / 1000;
}

/* the entry for a size in px */
export function sizeEntry(size) {
	for (var i = 0; i < SIZES.length; i++) {
		if (SIZES[i].size === size) {
			return SIZES[i];
		}
	}
	return null;
}
