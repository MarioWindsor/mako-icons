/* ==========================================================================
 * build-preview.mjs: the public page, dist/index.html (0.3.0, 16 Dec 2026). One self-contained file:
 * no request leaves it (styles, script, icons and data are inlined; the favicon is a data URL).
 *
 * The source is the folder page/:
 *   page/page.html        the shell: head, the order of the parts, the data and the script
 *   page/parts/*.html     one part per section: top (name, theme, opening), scale, drawings, icons,
 *                         in-use, use, footer, detail (the dialog)
 *   page/page.css         the page's styles (Mako SaaS roles from mako-saas-tokens.css, inlined first)
 *   page/early.js         the theme before the first paint (no flash); runs in the head
 *   page/page.js          the rest: theme switch, picker, search, the icon dialog, copy buttons
 *   page/data.mjs         the picker icons, their words and captions, search synonyms
 *
 * Tokens in the html, filled here:
 *   {{value version}} {{value count}}          figures; {{value host}} the address the pack is served from
 *   {{inline NAME TEXT}}                        an icon beside words of TEXT px: its even px size, the drawing for TEXT
 *   {{alone NAME ICON [classes]}}               an icon on its own, ICON px, the drawing that serves ICON
 *   {{slot KEY}}                                a part generated from the data (scale, picker, grid …)
 *   {{part NAME}} {{styles}} {{script NAME}}    the shell's pieces
 *
 * The size controls are radio inputs read with :root:has(), so the scale, the grid at every size and
 * the theme work with JavaScript off.
 * build.mjs imports previewHtml(); run on its own it writes dist/index.html only.
 * Run: node build-preview.mjs            (node build-preview.mjs --fingerprints: the caption fingerprints)
 * ========================================================================== */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { SIZES, LINES, DOT, DOT_LARGE, DRAWINGS, SET_NAMES, FILE_SETS, linePx, sizeEntry, inlineVerticalAlign, inlineMargin } from './sizes.mjs';
import { units } from './svg-file.mjs';
import { HOST, PICKER, SYNONYMS } from './page/data.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var PAGE = HERE + 'page/';
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = ICON_GLYPHS_SMALL; this.L = ICON_GLYPHS_LARGE; this.R = ICON_GROUPS;', sandbox);
var GLYPHS = sandbox.G;
var SMALL = sandbox.S;
var LARGE = sandbox.L;
var GROUPS = sandbox.R;
var VERSION = JSON.parse(readFileSync(HERE + 'package.json', 'utf8')).version;
var DEFAULT_TEXT = 16;
var DRAWING_NAMES = { small: 'Small', medium: 'Medium', large: 'Large' };
/* how a file set is named on the page (the medium drawing with the light line, at 20 and 24) */
var SET_LABELS = { small: 'small', medium: 'medium', 'medium-light': 'medium, light', large: 'large' };
var warnings = [];

/* ---------- helpers ---------- */

function escapeHtml(text) {
	return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* a short fingerprint of a drawing (FNV-1a), so a caption knows which drawing it was written for */
export function fingerprint(text) {
	var hash = 0x811c9dc5;
	for (var i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return ('0000000' + hash.toString(16)).slice(-8);
}

/* the markup of a drawing (its own, or the medium) */
function markupOf(name, drawing) {
	if (drawing === 'small' && SMALL[name]) { return SMALL[name]; }
	if (drawing === 'large' && LARGE[name]) { return LARGE[name]; }
	return GLYPHS[name];
}

/* true when the icon has its own drawing there (medium always has) */
function hasOwn(name, drawing) {
	if (drawing === 'small') { return Boolean(SMALL[name]) && SMALL[name] !== GLYPHS[name]; }
	if (drawing === 'large') { return Boolean(LARGE[name]) && LARGE[name] !== GLYPHS[name]; }
	return true;
}

/* the size entry for a text size, and for an icon size (an icon on its own serves as beside its text) */
function entryForText(text) {
	for (var i = 0; i < SIZES.length; i++) {
		if (SIZES[i].text === text) { return SIZES[i]; }
	}
	return SIZES[2];
}
function entryForIcon(icon) {
	for (var i = 0; i < SIZES.length; i++) {
		if (SIZES[i].icon === icon) { return SIZES[i]; }
	}
	var best = SIZES[0];
	for (var j = 0; j < SIZES.length; j++) {
		if (SIZES[j].icon <= icon) { best = SIZES[j]; }
	}
	return best;
}
function sizeClass(icon) {
	return 'icon-size-' + String(icon).replace('.', '-');
}

/* an svg whose line comes from CSS: --line, set by its drawing class */
var WRAP = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
function svg(inner, classes, attributes) {
	return '<svg class="icon ' + classes + '" ' + WRAP + (attributes ? ' ' + attributes : '') + '>' + inner + '</svg>';
}

function requireIcon(name, where) {
	if (!GLYPHS[name]) {
		throw new Error('build-preview: no icon "' + name + '" (' + where + ')');
	}
}

function inlineIcon(name, text) {
	requireIcon(name, 'inline');
	var entry = entryForText(text);
	return svg(markupOf(name, entry.drawing), 'icon-inline icon-text-' + entry.text + ' drawing-' + entry.drawing + ' line-' + entry.set, 'data-name="' + name + '" data-drawing="' + entry.drawing + '" data-set="' + entry.set + '"');
}

function aloneIcon(name, icon, extra) {
	requireIcon(name, 'alone');
	var entry = entryForIcon(icon);
	return svg(markupOf(name, entry.drawing), sizeClass(icon) + ' drawing-' + entry.drawing + ' line-' + entry.set + (extra ? ' ' + extra : ''), 'data-name="' + name + '" data-drawing="' + entry.drawing + '" data-set="' + entry.set + '"');
}

/* an icon that follows the size control: one svg per distinct drawing, marked with the drawings it serves */
function switchingIcon(name) {
	var parts = [];
	var seen = {};
	for (var d = 0; d < DRAWINGS.length; d++) {
		var markup = markupOf(name, DRAWINGS[d]);
		if (seen[markup] === undefined) {
			seen[markup] = parts.length;
			parts.push({ markup: markup, serves: [] });
		}
		parts[seen[markup]].serves.push(DRAWINGS[d]);
	}
	var out = '';
	for (var p = 0; p < parts.length; p++) {
		var serves = parts[p].serves;
		var classes = 'icon-switching';
		for (var s = 0; s < serves.length; s++) {
			classes += ' serves-' + serves[s];
		}
		out += svg(parts[p].markup, classes, 'data-serves="' + serves.join(' ') + '"');
	}
	return out;
}

/* ---------- the picker icons, checked against the drawings ---------- */

var picks = [];
for (var pk = 0; pk < PICKER.length; pk++) {
	var pick = PICKER[pk];
	if (!GLYPHS[pick.name]) {
		warnings.push('picker: no icon "' + pick.name + '", left out');
		continue;
	}
	var drawings = {};
	var distinct = {};
	for (var dd = 0; dd < DRAWINGS.length; dd++) {
		var drawing = DRAWINGS[dd];
		var markup = markupOf(pick.name, drawing);
		var own = hasOwn(pick.name, drawing);
		var caption = pick[drawing];
		var words = '';
		if (!own) {
			words = 'Same as medium';
		} else if (caption) {
			words = caption[0];
			if (caption[1] !== fingerprint(markup)) {
				warnings.push('caption "' + caption[0] + '" (' + pick.name + ', ' + drawing + ') was written for another drawing: look at it again and update page/data.mjs (now ' + fingerprint(markup) + ')');
			}
		} else {
			warnings.push(pick.name + ' now has its own ' + drawing + ' drawing: write its caption in page/data.mjs (' + fingerprint(markup) + ')');
		}
		distinct[markup] = true;
		drawings[drawing] = { markup: markup, caption: words, own: own };
	}
	if (Object.keys(distinct).length < 2) {
		warnings.push('picker: ' + pick.name + ' has one drawing for all sizes, left out');
		continue;
	}
	if (pick.phrase.indexOf(pick.word) !== 0) {
		warnings.push('picker: the phrase of ' + pick.name + ' does not start with its word');
	}
	picks.push({ name: pick.name, word: pick.word, rest: pick.phrase.slice(pick.word.length), drawings: drawings });
}
if (!picks.length) {
	throw new Error('build-preview: no picker icon has more than one drawing');
}
var DEFAULT_PICK = picks[0];

/* search: synonyms of icons that exist */
var keywords = {};
var synonymNames = Object.keys(SYNONYMS);
for (var sy = 0; sy < synonymNames.length; sy++) {
	if (!GLYPHS[synonymNames[sy]]) {
		warnings.push('synonyms: no icon "' + synonymNames[sy] + '", skipped');
		continue;
	}
	keywords[synonymNames[sy]] = SYNONYMS[synonymNames[sy]];
}

var total = Object.keys(GLYPHS).length;

/* ---------- slots ---------- */

function segmentedRadios(name, legend, options, checked, extraClass) {
	var out = '<fieldset class="segmented ' + extraClass + '"><legend class="visually-hidden">' + legend + '</legend>';
	for (var i = 0; i < options.length; i++) {
		var id = name + '-' + options[i].value;
		out += '<input class="control" type="radio" name="' + name + '" id="' + id + '" value="' + options[i].value + '"' + (options[i].value === checked ? ' checked' : '') + '>';
		out += '<label for="' + id + '"' + (options[i].title ? ' title="' + options[i].title + '"' : '') + '>' + options[i].label + '</label>';
	}
	return out + '</fieldset>';
}

function slotTheme() {
	return segmentedRadios('theme', 'Theme', [
		{ value: 'auto', label: 'Auto', title: 'Follow the system' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' }
	], 'auto', 'theme-switch');
}

function slotSizes() {
	var options = [];
	for (var i = 0; i < SIZES.length; i++) {
		options.push({ value: String(SIZES[i].text), label: String(SIZES[i].text), title: SIZES[i].text + 'px text: ' + units(SIZES[i].icon) + 'px icon, ' + SET_LABELS[SIZES[i].set] });
	}
	return segmentedRadios('size', 'Text size', options, String(DEFAULT_TEXT), 'sizes');
}

function slotPicker() {
	var out = '<div class="picker" id="picker" role="group" aria-label="Icon shown in the scale and the drawings" hidden>';
	for (var i = 0; i < picks.length; i++) {
		out += '<button class="picker-button" type="button" data-pick="' + picks[i].name + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '" title="' + picks[i].name + '">' +
			svg(picks[i].drawings.medium.markup, 'icon-size-20 drawing-medium') + '<span class="visually-hidden">' + picks[i].name + '</span></button>';
	}
	return out + '</div>';
}

function slotScale() {
	var out = '<div class="scale" id="scale">';
	for (var i = 0; i < SIZES.length; i++) {
		var entry = SIZES[i];
		out += '<div class="scale-row" data-text="' + entry.text + '" data-drawing="' + entry.drawing + '" data-set="' + entry.set + '">' +
			'<p class="scale-sample text-' + entry.text + '">' + svg(DEFAULT_PICK.drawings[entry.drawing].markup, 'icon-inline icon-text-' + entry.text + ' drawing-' + entry.drawing + ' line-' + entry.set, 'data-drawing="' + entry.drawing + '" data-set="' + entry.set + '"') + '<span class="scale-word">' + escapeHtml(DEFAULT_PICK.word) + '</span><span class="scale-rest">' + escapeHtml(DEFAULT_PICK.rest) + '</span></p>' +
			'<p class="scale-figures">' +
				'<span class="figure"><span class="figure-number">' + entry.text + '</span> text</span>' +
				'<span class="figure"><span class="figure-number">' + units(entry.icon) + '</span> icon</span>' +
				'<span class="figure"><span class="figure-number">' + linePx(entry).toFixed(2) + '</span> line</span>' +
				'<span class="figure figure-drawing">' + SET_LABELS[entry.set] + '</span>' +
			'</p></div>';
	}
	return out + '</div>';
}

function servesText(drawing) {
	var texts = [];
	for (var i = 0; i < SIZES.length; i++) {
		if (SIZES[i].drawing === drawing) { texts.push(SIZES[i].text); }
	}
	if (texts.length === 2) { return texts[0] + ' and ' + texts[1] + ' px text'; }
	/* the medium drawing takes the light line from 20 (medium-light) */
	var lighter = '';
	for (var l = 0; l < SIZES.length; l++) {
		if (SIZES[l].drawing === drawing && SIZES[l].set !== drawing && !lighter) { lighter = ', lighter line from ' + SIZES[l].text; }
	}
	return texts[0] + ' to ' + texts[texts.length - 1] + ' px text' + lighter;
}

function slotDrawings() {
	var out = '<div class="drawings" id="drawings" data-pick="' + DEFAULT_PICK.name + '">';
	for (var d = 0; d < DRAWINGS.length; d++) {
		var drawing = DRAWINGS[d];
		var shown = DEFAULT_PICK.drawings[drawing];
		out += '<figure class="drawing" data-drawing="' + drawing + '">' +
			svg(shown.markup, 'drawing-icon drawing-' + drawing) +
			'<figcaption class="drawing-caption">' +
				'<span class="drawing-name">' + DRAWING_NAMES[drawing] + '</span>' +
				'<span class="drawing-serves">' + servesText(drawing) + '</span>' +
				'<span class="drawing-change' + (shown.own ? '' : ' is-same') + '">' + escapeHtml(shown.caption) + '</span>' +
			'</figcaption></figure>';
	}
	return out + '</div>';
}

function slotGrid() {
	/* one continuous table, in the order of ICON_GROUPS (related icons stay neighbours) */
	var out = '<ul class="icon-grid" id="icon-grid">';
	var index = 0;
	for (var g = 0; g < GROUPS.length; g++) {
		var group = GROUPS[g];
		for (var n = 0; n < group.names.length; n++) {
			var name = group.names[n];
			var words = keywords[name] ? keywords[name].join(',') : '';
			out += '<li><a class="icon-cell" href="svg/' + name + '.svg" data-name="' + name + '" data-index="' + index + '"' + (words ? ' data-keywords="' + escapeHtml(words) + '"' : '') + '>' +
				'<span class="icon-cell-icon">' + switchingIcon(name) + '</span>' +
				'<span class="icon-cell-name">' + name + '</span></a></li>';
			index++;
		}
	}
	return out + '</ul>';
}

function slotData() {
	var sizes = [];
	for (var i = 0; i < SIZES.length; i++) {
		sizes.push({ text: SIZES[i].text, weight: SIZES[i].weight, icon: SIZES[i].icon, drawing: SIZES[i].drawing, set: SIZES[i].set, label: SET_LABELS[SIZES[i].set], line: linePx(SIZES[i]).toFixed(2) });
	}
	var pickData = [];
	for (var p = 0; p < picks.length; p++) {
		pickData.push({ name: picks[p].name, word: picks[p].word, rest: picks[p].rest, drawings: picks[p].drawings });
	}
	var folders = {};
	for (var f = 0; f < FILE_SETS.length; f++) {
		folders[FILE_SETS[f].name] = 'svg/' + FILE_SETS[f].folder;
	}
	var data = { host: HOST, version: VERSION, total: total, lines: LINES, folders: folders, dot: DOT, dotLarge: DOT_LARGE, sizes: sizes, picks: pickData, serves: { small: servesText('small'), medium: servesText('medium'), large: servesText('large') } };
	return JSON.stringify(data).replace(/</g, '\\u003c');
}

function slotFavicon() {
	var file = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#141414" stroke-width="' + units(LINES.medium) + '" stroke-linecap="round" stroke-linejoin="round">' + GLYPHS.house + '</svg>';
	return 'data:image/svg+xml,' + encodeURIComponent(file);
}

var SLOTS = { theme: slotTheme, sizes: slotSizes, picker: slotPicker, scale: slotScale, drawings: slotDrawings, grid: slotGrid, data: slotData, favicon: slotFavicon };

/* ---------- styles ---------- */

/* the forced themes also follow the page's radio inputs (they work with JavaScript off) */
function themeSelectors(css) {
	return css
		.replace(/:root:not\(\.theme-light\) \{/g, ':root:not(.theme-light, :has(#theme-light:checked)) {')
		.replace(/:root\.theme-dark \{/g, ':root.theme-dark, :root:has(#theme-dark:checked) {')
		.replace(/:root\.theme-light \{/g, ':root.theme-light, :root:has(#theme-light:checked) {');
}

function generatedCss() {
	var css = [];
	css.push('/* generated by build-preview.mjs from sizes.mjs */');
	css.push(':root { --text: ' + DEFAULT_TEXT + 'px; --icon: ' + sizeEntry(DEFAULT_TEXT).icon + 'px; --drawing-line: ' + units(LINES.medium) + '; }');
	/* beside words: each text size's even icon, its centre a whole px 0.375em above the baseline, no height in the line */
	for (var t = 0; t < SIZES.length; t++) {
		css.push('.icon-inline.icon-text-' + SIZES[t].text + ' { width: ' + SIZES[t].icon + 'px; height: ' + SIZES[t].icon + 'px; }');
		/* the margin at the base's weight, so a component that zeroes it (a button, a chip) still does */
		css.push('.icon-inline:where(.icon-text-' + SIZES[t].text + ') { vertical-align: ' + inlineVerticalAlign(SIZES[t]) + '; margin-block: ' + inlineMargin(SIZES[t].icon) + '; }');
	}
	/* the opening sentence changes size with the screen (h3, h2, h1): its icons follow */
	var opening = [[0, 40], [500, 48], [1000, 64]];
	for (var o = 0; o < opening.length; o++) {
		var openingEntry = sizeEntry(opening[o][1]);
		var px = openingEntry.icon;
		var rule = '.opening-title .icon-inline.icon-inline { width: ' + px + 'px; height: ' + px + 'px; vertical-align: ' + inlineVerticalAlign(openingEntry) + '; margin-block: ' + inlineMargin(px) + '; }';
		css.push(opening[o][0] ? '@media (min-width: ' + opening[o][0] + 'px) { ' + rule + ' }' : rule);
	}
	/* the line of a drawing's own file set, then of the set a size uses (medium-light: the medium drawing, light line) */
	for (var d = 0; d < DRAWINGS.length; d++) {
		css.push('.icon.drawing-' + DRAWINGS[d] + ' { --line: ' + units(LINES[DRAWINGS[d]]) + '; }');
	}
	for (var ls = 0; ls < SET_NAMES.length; ls++) {
		css.push('.icon.line-' + SET_NAMES[ls] + ' { --line: ' + units(LINES[SET_NAMES[ls]]) + '; }');
	}
	/* words beside an icon take the weight Mako SaaS sets that size in, the weight its line equals */
	var light = [];
	for (var w = 0; w < SIZES.length; w++) {
		if (SIZES[w].weight === 300) {
			light.push('.scale-sample.text-' + SIZES[w].text + ', .detail-sample.text-' + SIZES[w].text);
		}
	}
	css.push(light.join(', ') + ' { font-weight: var(--fontweight-large-text); }');
	css.push('.icon .icon-dot { stroke-width: calc(var(--line) * ' + DOT + '); }');
	css.push('.icon .icon-dot-large { stroke-width: calc(var(--line) * ' + DOT_LARGE + '); }');
	for (var z = 0; z < SIZES.length; z++) {
		var entry = SIZES[z];
		css.push('.' + sizeClass(entry.icon) + ' { width: ' + entry.icon + 'px; height: ' + entry.icon + 'px; }');
		css.push(':root:has(#size-' + entry.text + ':checked) { --text: ' + entry.text + 'px; --icon: ' + entry.icon + 'px; --drawing-line: ' + units(LINES[entry.set]) + '; }');
		css.push(':root:has(#size-' + entry.text + ':checked) .icon-switching.serves-' + entry.drawing + ' { display: block; }');
	}
	return css.join('\n');
}

/* ---------- the page ---------- */

function read(path) {
	return readFileSync(PAGE + path, 'utf8');
}

function fill(text) {
	return text.replace(/\{\{\s*([a-z-]+)((?:\s+[^\s}]+)*)\s*\}\}/g, function (all, kind, rest) {
		var args = rest.trim() ? rest.trim().split(/\s+/) : [];
		if (kind === 'value') {
			if (args[0] === 'version') { return VERSION; }
			if (args[0] === 'count') { return String(total); }
			if (args[0] === 'host') { return HOST; }
		}
		if (kind === 'inline') { return inlineIcon(args[0], Number(args[1])); }
		if (kind === 'alone') { return aloneIcon(args[0], Number(args[1]), args.slice(2).join(' ')); }
		if (kind === 'slot' && SLOTS[args[0]]) { return SLOTS[args[0]](); }
		if (kind === 'part') { return fill(read('parts/' + args[0] + '.html')).trim(); }
		if (kind === 'styles') {
			return themeSelectors(readFileSync(HERE + 'mako-saas-tokens.css', 'utf8')) + '\n' + themeSelectors(read('page.css')) + '\n' + generatedCss();
		}
		if (kind === 'script') { return read(args[0] + '.js').trim(); }
		throw new Error('build-preview: unknown token ' + all);
	});
}

var html = fill(read('page.html'));

export function previewHtml() {
	return html;
}

export function previewWarnings() {
	return warnings;
}

for (var w = 0; w < warnings.length; w++) {
	console.log('page: ' + warnings[w]);
}

/* Run on its own: write dist/index.html only (build.mjs writes the rest) */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	if (process.argv.indexOf('--fingerprints') !== -1) {
		for (var f = 0; f < PICKER.length; f++) {
			if (!GLYPHS[PICKER[f].name]) { continue; }
			console.log(PICKER[f].name + '  small ' + fingerprint(markupOf(PICKER[f].name, 'small')) + '  medium ' + fingerprint(markupOf(PICKER[f].name, 'medium')) + '  large ' + fingerprint(markupOf(PICKER[f].name, 'large')));
		}
	} else {
		mkdirSync(HERE + 'dist', { recursive: true });
		writeFileSync(HERE + 'dist/index.html', previewHtml());
		console.log('page built: ' + total + ' icons, ' + picks.length + ' in the picker, ' + Math.round(html.length / 1024) + ' kB');
	}
}
