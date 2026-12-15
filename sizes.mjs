/* ==========================================================================
 * sizes.mjs: the sizes the pack serves (version 0.3.0, 16 Dec 2026). One source, read by draw.mjs,
 * svg-file.mjs, build.mjs, build-preview.mjs, preview-check.mjs, clog.mjs, check.mjs and tools/sheet.mjs.
 *
 * An icon is about 1.25 times the text beside it (Mako SaaS's --lineheight-tight), rounded to an EVEN
 * number of px (16 Dec 2026), so its box is whole device pixels at 1x, 1.5x, 2x and 3x and centres in the
 * framework's even containers. Nine text sizes, one per Mako SaaS type role. Three drawings: small (12, 14), medium (16, 20, 24), large (32 to 64).
 * The line is the stem of the text at the weight Mako SaaS gives it (docs/icon-spec.md, section 1;
 * San Francisco, measured 16 Dec 2026): 400 up to 16 (0.0892em at 12 and 14, 0.085em at 16), 300 from
 * 20 up (0.0686em). Written once per file set on the 24 grid and scaling with the icon:
 *   small 1.65 · medium 1.63 · medium-light 1.32 (the medium drawing, 20 and 24) · large 1.32.
 * (small: 1.10px at 16 against the stem's 1.07, 1.24px at 18 against 1.25.)
 * So there are four FILE SETS (a drawing with a line), each a folder: svg/small/, svg/,
 * svg/medium-light/, svg/large/. Dots are 1.8 and 2.4 x the line.
 * ========================================================================== */

/* the line on the 24 grid per file set (keyed like the drawings, plus medium-light) */
export var LINES = { small: 1.65, medium: 1.63, 'medium-light': 1.32, large: 1.32 };
export var DOT = 1.8;
export var DOT_LARGE = 2.4;
export var DRAWINGS = ['small', 'medium', 'large'];

/* the file sets: which drawing, which folder (under svg/), which sprite suffix and class */
export var FILE_SETS = [
	{ name: 'small', drawing: 'small', folder: 'small/', suffix: '-small', weight: 400 },
	{ name: 'medium', drawing: 'medium', folder: '', suffix: '', weight: 400 },
	{ name: 'medium-light', drawing: 'medium', folder: 'medium-light/', suffix: '-medium-light', weight: 300 },
	{ name: 'large', drawing: 'large', folder: 'large/', suffix: '-large', weight: 300 }
];
export var SET_NAMES = ['small', 'medium', 'medium-light', 'large'];

/* the largest TEXT size the small drawing serves (glyphs.js ICON_SMALL_UP_TO) */
export var SMALL_UP_TO_TEXT = 14;

/*
 * text: the text size in px; role: the Mako SaaS type token; weight: the weight Mako SaaS sets it in;
 * icon: the icon in px (about 1.25 x text, an even number); center: the icon's centre above the baseline
 * in whole px (0.375em, where flex centring in a button or chip puts it, rounded towards the capitals' middle); drawing: the drawing; set: the file set (drawing + line)
 */
export var SIZES = [
	{ text: 12, role: '--small', weight: 400, icon: 16, center: 4, drawing: 'small', set: 'small' },
	{ text: 14, role: '--label', weight: 400, icon: 18, center: 5, drawing: 'small', set: 'small' },
	{ text: 16, role: '--p', weight: 400, icon: 20, center: 6, drawing: 'medium', set: 'medium' },
	{ text: 20, role: '--h6', weight: 300, icon: 24, center: 7, drawing: 'medium', set: 'medium-light' },
	{ text: 24, role: '--h5', weight: 300, icon: 30, center: 9, drawing: 'medium', set: 'medium-light' },
	{ text: 32, role: '--h4', weight: 300, icon: 40, center: 12, drawing: 'large', set: 'large' },
	{ text: 40, role: '--h3', weight: 300, icon: 50, center: 15, drawing: 'large', set: 'large' },
	{ text: 48, role: '--h2', weight: 300, icon: 60, center: 18, drawing: 'large', set: 'large' },
	{ text: 64, role: '--h1', weight: 300, icon: 80, center: 24, drawing: 'large', set: 'large' }
];

/* the clear-space test: each file set at the smallest icon it serves, at its line, and the space it needs */
export var CLEAR_SPACE = [
	{ set: 'small', drawing: 'small', icon: 16, min: 1 },
	{ set: 'medium', drawing: 'medium', icon: 20, min: 1 },
	{ set: 'medium-light', drawing: 'medium', icon: 24, min: 1 },
	{ set: 'large', drawing: 'large', icon: 40, min: 1.5 }
];

/* the file set entry by name */
export function fileSet(name) {
	for (var i = 0; i < FILE_SETS.length; i++) {
		if (FILE_SETS[i].name === name) {
			return FILE_SETS[i];
		}
	}
	return null;
}

/* the line in CSS px at a size entry */
export function linePx(entry) {
	return Math.round(entry.icon * LINES[entry.set] / 24 * 100) / 100;
}

/* the entry for a text size in px */
export function sizeEntry(text) {
	for (var i = 0; i < SIZES.length; i++) {
		if (SIZES[i].text === text) {
			return SIZES[i];
		}
	}
	return null;
}

/* the drawing used at a text size */
export function drawingFor(text) {
	var entry = sizeEntry(text);
	return entry ? entry.drawing : 'medium';
}

/* the file set used at a text size */
export function setFor(text) {
	var entry = sizeEntry(text);
	return entry ? entry.set : 'medium';
}

/* the text sizes a file set serves, e.g. [20, 24] */
export function textsOf(setName) {
	var list = [];
	for (var i = 0; i < SIZES.length; i++) {
		if (SIZES[i].set === setName) {
			list.push(SIZES[i].text);
		}
	}
	return list;
}

/*
 * Inline placement beside running text (the stylesheet's size classes, the page, the sheet), 16 Dec 2026:
 *   width and height S; margin-block -S/2, so the margin box has no height and the icon never makes a line
 *   taller; vertical-align C px, which (with that margin) puts the icon's centre C above the baseline.
 * S/2 and C are whole px, so the box edges land on whole pixels when the baseline does.
 * The bare 1.25em icon keeps vertical-align -0.125em and margin-block -0.125em: its centre is 0.375em too.
 * In a flex row (button, chip, label) the container centres the icon instead (align-items: center, the
 * text's line-height equal to S); the stylesheet gives the icon flex: none.
 */
export function inlineVerticalAlign(entry) {
	return entry.center + 'px';
}
export function inlineMargin(iconPx) {
	return '-' + (iconPx / 2) + 'px';
}
