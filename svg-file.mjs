/* ==========================================================================
 * svg-file.mjs: the stand-alone file for one glyph, shared by make-svg.mjs and check.mjs.
 * A file carries the line as attributes (1.25 at every size, non-scaling), and the dots
 * at the same multiples as pack.css: icon-dot 1.8 x 1.25 = 2.25, icon-dot-large 2.4 x 1.25 = 3.
 * CSS that sets stroke-width (the contact sheet, the app) overrides these attributes.
 * ========================================================================== */

export var LINE = 1.25;
export var DOT = 1.8;
export var DOT_LARGE = 2.4;

function times(value) {
	return String(Math.round(LINE * value * 100) / 100);
}

export function svgFile(markup) {
	var inner = markup.replace(/<(path|circle|line|polyline|ellipse) /g, '<$1 vector-effect="non-scaling-stroke" ')
		.replace(/class="icon-dot"/g, 'class="icon-dot" stroke-width="' + times(DOT) + '"')
		.replace(/class="icon-dot-large"/g, 'class="icon-dot-large" stroke-width="' + times(DOT_LARGE) + '"');
	return '<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + LINE + '" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>\n';
}
