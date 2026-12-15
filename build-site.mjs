/* ==========================================================================
 * build-site.mjs: the public site in dist/ (0.3.0, 16 Dec 2026). Each page is one self-contained file:
 * no request leaves the site (styles and scripts are inlined; icons are inline svg; the favicon, the
 * Open Graph image and the download are files beside the pages).
 *
 * The source is the folder page/:
 *   page/layout.html      the frame of every page: head (title, description, canonical, Open Graph and
 *                         Twitter tags, favicons), the header, the page, the footer, the scripts
 *   page/pages/*.html     one file per page (index, why, use, licence, changelog, privacy, terms)
 *   page/parts/*.html     shared and home parts: header, footer, scale, drawings, icons, in-use, detail
 *   page/page.css         the site's styles (Mako SaaS roles from mako-saas-tokens.css, inlined first)
 *   page/early.js         the theme before the first paint (no flash); runs in the head
 *   page/site.js          every page: the theme switch remembered, Copy buttons
 *   page/home.js          the Icons page: picker, search, the icon dialog
 *   page/data.mjs         the pages, the maker, the picker icons and captions, synonyms, display names
 *   page/images/          og.png (1200 x 630), favicon-32.png, apple-touch-icon.png: written by
 *                         tools/images.mjs (npm run images), copied here
 * Also written: favicon.svg, LICENSE, mako-icons-<version>.zip (the svg folders, the stylesheet, the
 * sprite, LICENSE, README.txt), sitemap.xml, robots.txt.
 *
 * Tokens in the html, filled here:
 *   {{value NAME}}                              version, count, host, maker, contact … and the page's title
 *   {{inline NAME TEXT}}                        an icon beside words of TEXT px: its even px size, the drawing for TEXT
 *   {{alone NAME ICON [classes]}}               an icon on its own, ICON px, the drawing that serves ICON
 *   {{slot KEY}}                                a part generated from the data (scale, picker, grid, compare …)
 *   {{current NAV}}                             aria-current="page" on the navigation item of this page
 *   {{part NAME}} {{content}} {{styles}} {{scripts}} {{script NAME}}
 *
 * The size control and the theme switch are radio inputs read with :root:has(), so they work with
 * JavaScript off.
 * build.mjs calls buildSite(dist). Run on its own it writes the site into dist/ (the icon files come
 * from build.mjs). node build-site.mjs --fingerprints prints the caption fingerprints.
 * ========================================================================== */
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { SIZES, LINES, DOT, DOT_LARGE, DRAWINGS, SET_NAMES, FILE_SETS, linePx, sizeEntry, inlineVerticalAlign, inlineMargin } from './sizes.mjs';
import { units } from './svg-file.mjs';
import { HOST, PICKER, SYNONYMS, PAGES, MAKER, MAKER_URL, CONTACT, REPOSITORY, YEAR, POLICY_DATE, DISPLAY_NAMES } from './page/data.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var PAGE = HERE + 'page/';
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = ICON_GLYPHS_SMALL; this.L = ICON_GLYPHS_LARGE; this.R = ICON_GROUPS;', sandbox);
var GLYPHS = sandbox.G;
var SMALL = sandbox.S;
var LARGE = sandbox.L;
var GROUPS = sandbox.R;
var VERSION = JSON.parse(readFileSync(HERE + 'package.json', 'utf8')).version;
/* the version as people see it: without the leading zero, 0.3.0 → 3.0 (owner, 16 Dec 2026). Files, the zip's name and
   mako-icons.json keep VERSION */
var SHOWN_VERSION = VERSION.replace(/^0\./, '');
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
		throw new Error('build-site: no icon "' + name + '" (' + where + ')');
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
	throw new Error('build-site: no picker icon has more than one drawing');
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

/* the theme switch: three icon buttons in a small pill (Pomello's switch: 24 px buttons, a 16 px icon,
   4 px apart and inside a hairline), the chosen one ringed in ink. Radio inputs, so it works without JavaScript */
function slotTheme() {
	var options = [
		{ value: 'auto', icon: 'monitor', label: 'Auto', title: 'Auto: follow the system' },
		{ value: 'light', icon: 'sun', label: 'Light', title: 'Light' },
		{ value: 'dark', icon: 'moon', label: 'Dark', title: 'Dark' }
	];
	var out = '<fieldset class="theme-switch"><legend class="visually-hidden">Theme</legend>';
	for (var i = 0; i < options.length; i++) {
		var id = 'theme-' + options[i].value;
		out += '<input class="control" type="radio" name="theme" id="' + id + '" value="' + options[i].value + '" aria-label="' + options[i].title + '"' + (i === 0 ? ' checked' : '') + '>';
		out += '<label for="' + id + '" title="' + options[i].title + '">' + aloneIcon(options[i].icon, 16) + '</label>';
	}
	return out + '</fieldset>';
}

/* the text size: a dropdown beside the search, so the sticky bar is one row on a phone (owner, 16 Dec 2026).
   Each option keeps the id the CSS reads (#size-16 …): :root:has(#size-16:checked) matches the chosen option,
   so it still works without JavaScript */
function slotSizes() {
	var out = '<div class="size-select"><label class="visually-hidden" for="size-select">Text size</label>';
	out += '<span class="size-select-prefix" aria-hidden="true">Size</span>';
	out += '<select class="field size-select-field" id="size-select" name="size">';
	for (var i = 0; i < SIZES.length; i++) {
		var text = String(SIZES[i].text);
		out += '<option id="size-' + text + '" value="' + text + '"' + (text === String(DEFAULT_TEXT) ? ' selected' : '') + ' title="' + SIZES[i].text + 'px text: ' + units(SIZES[i].icon) + 'px icon, ' + SET_LABELS[SIZES[i].set] + '">' + text + '</option>';
	}
	return out + '</select>' + aloneIcon('chevron-down', 20, 'size-select-icon') + '</div>';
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

/* the text sizes each drawing is shown at, at its real size (the large drawing: 32 and 48, as 64 needs a whole row) */
var REAL_SIZES = [
	{ drawing: 'small', title: 'Small', texts: [12, 14] },
	{ drawing: 'medium', title: 'Medium', texts: [16, 20, 24] },
	{ drawing: 'large', title: 'Large', texts: [32, 48] }
];

function realSample(markup, text, word, extra) {
	var entry = entryForText(text);
	return '<span class="real-sample text-' + text + '" data-drawing="' + entry.drawing + '"' + (extra || '') + '>' + svg(markup, 'icon-inline icon-text-' + text + ' drawing-' + entry.drawing + ' line-' + entry.set) + '<span class="real-word">' + escapeHtml(word) + '</span></span>';
}

function slotDrawings() {
	var out = '<div class="drawings-body" id="drawings-body">';
	out += '<h3 class="drawings-label">At their real sizes, beside a word</h3><div class="drawings-real" id="drawings-real">';
	for (var g = 0; g < REAL_SIZES.length; g++) {
		var group = REAL_SIZES[g];
		var samples = '';
		for (var t = 0; t < group.texts.length; t++) {
			samples += realSample(DEFAULT_PICK.drawings[group.drawing].markup, group.texts[t], DEFAULT_PICK.word);
		}
		out += '<div class="real-group" data-drawing="' + group.drawing + '"><p class="real-label"><span class="real-name">' + group.title + '</span> <span class="real-serves">' + servesText(group.drawing) + '</span></p><p class="real-samples">' + samples + '</p></div>';
	}
	out += '</div><h3 class="drawings-label">Enlarged to the same size, to compare the detail</h3>';
	out += '<div class="drawings" id="drawings" data-pick="' + DEFAULT_PICK.name + '">';
	for (var d = 0; d < DRAWINGS.length; d++) {
		var drawing = DRAWINGS[d];
		var shown = DEFAULT_PICK.drawings[drawing];
		out += '<figure class="drawing" data-drawing="' + drawing + '">' +
			svg(shown.markup, 'drawing-icon drawing-' + drawing) +
			'<figcaption class="drawing-caption">' +
				'<span class="drawing-name">' + DRAWING_NAMES[drawing] + '</span>' +
				'<span class="drawing-change' + (shown.own ? '' : ' is-same') + '">' + escapeHtml(shown.caption) + '</span>' +
			'</figcaption></figure>';
	}
	return out + '</div></div>';
}

/* the Why page: the same words and icon box, one 0.2.0 drawing scaled with its 1.5 line, against 0.3.0 */
var OLD_LINE = 1.5;
/* San Francisco's stem (docs/icon-spec.md, measured 16 Dec 2026): 0.0892em at 12 and 14, 0.085em at 16 (400), 0.0686em at 300 */
function stemPx(entry) {
	var ratio = entry.weight === 300 ? 0.0686 : (entry.text <= 14 ? 0.0892 : 0.085);
	return entry.text * ratio;
}

function slotCompare() {
	var old = {};
	var oldSandbox = {};
	vm.runInNewContext(readFileSync(HERE + 'history/0.2.0/glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS;', oldSandbox);
	old = oldSandbox.G;
	var texts = [12, 16, 32, 64];
	var icons = [['house', 'Home'], ['calendar', 'Today']];
	var out = '<div class="compare"><div class="compare-head" aria-hidden="true"><span></span><span>One drawing, scaled (2.0)</span><span>Mako Icons ' + SHOWN_VERSION + '</span></div>';
	for (var t = 0; t < texts.length; t++) {
		var entry = entryForText(texts[t]);
		var oldLine = Math.round(entry.icon * OLD_LINE / 24 * 100) / 100;
		var stem = Math.round(stemPx(entry) * 100) / 100;
		var oldWords = '';
		var newWords = '';
		var count = texts[t] >= 32 ? 1 : icons.length;
		for (var i = 0; i < count; i++) {
			oldWords += '<span class="compare-pair">' + '<svg class="icon icon-inline icon-text-' + entry.text + ' compare-old" ' + WRAP + ' stroke-width="' + OLD_LINE + '">' + old[icons[i][0]] + '</svg>' + icons[i][1] + '</span>';
			newWords += '<span class="compare-pair">' + svg(markupOf(icons[i][0], entry.drawing), 'icon-inline icon-text-' + entry.text + ' drawing-' + entry.drawing + ' line-' + entry.set) + icons[i][1] + '</span>';
		}
		out += '<div class="compare-row">' +
			'<p class="compare-size">' + entry.text + ' px text</p>' +
			'<div class="compare-cell"><p class="compare-label">One drawing, scaled (2.0)</p><p class="compare-sample text-' + entry.text + '">' + oldWords + '</p><p class="compare-figures">line ' + oldLine.toFixed(2) + ' px · letters ' + stem.toFixed(2) + ' px · same drawing at every size</p></div>' +
			'<div class="compare-cell"><p class="compare-label">Mako Icons ' + SHOWN_VERSION + '</p><p class="compare-sample text-' + entry.text + '">' + newWords + '</p><p class="compare-figures">line ' + linePx(entry).toFixed(2) + ' px · letters ' + stem.toFixed(2) + ' px · ' + entry.drawing + ' drawing</p></div>' +
			'</div>';
	}
	return out + '</div>';
}

/* the Use page: the nine size classes */
function slotSizeTable() {
	var out = '<div class="table-wrap"><table class="size-table"><caption class="visually-hidden">The size classes: for each text size, the icon, its line, its file set and its centre above the baseline</caption><thead><tr><th scope="col">Text</th><th scope="col">Class</th><th scope="col">Icon</th><th scope="col">Line</th><th scope="col">File set</th><th scope="col">Centre</th></tr></thead><tbody>';
	for (var i = 0; i < SIZES.length; i++) {
		var entry = SIZES[i];
		var set = null;
		for (var f = 0; f < FILE_SETS.length; f++) {
			if (FILE_SETS[f].name === entry.set) { set = FILE_SETS[f]; }
		}
		out += '<tr><td>' + entry.text + ' px</td><td><code>mako-icon-' + entry.text + '</code></td><td>' + entry.icon + ' px</td><td>' + linePx(entry).toFixed(2) + ' px</td><td>' + entry.set + ' <code>svg/' + set.folder + '</code></td><td>' + entry.center + ' px</td></tr>';
	}
	return out + '</tbody></table></div>';
}

/* the licence as paragraphs: LICENSE is wrapped at 80 characters for plain-text readers; here it reflows */
function slotLicence() {
	var blocks = readFileSync(HERE + 'LICENSE', 'utf8').trim().split(/\n\s*\n/);
	var out = '';
	for (var i = 0; i < blocks.length; i++) {
		out += '<p>' + escapeHtml(blocks[i].replace(/\s*\n\s*/g, ' ')) + '</p>';
	}
	return out;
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
	var data = { host: HOST, version: VERSION, total: total, lines: LINES, folders: folders, dot: DOT, dotLarge: DOT_LARGE, sizes: sizes, picks: pickData, realSizes: REAL_SIZES, drawingNames: DRAWING_NAMES, displayNames: DISPLAY_NAMES, serves: { small: servesText('small'), medium: servesText('medium'), large: servesText('large') } };
	return JSON.stringify(data).replace(/</g, '\\u003c');
}

/* the favicon: the house, medium drawing, ink on a white rounded square, so it reads on any tab */
export function faviconSvg() {
	return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#fefefe"/><g transform="translate(4 4)" fill="none" stroke="#1f1f1f" stroke-width="' + units(LINES.medium) + '" stroke-linecap="round" stroke-linejoin="round">' + svgInnerFor(GLYPHS.house, 'medium') + '</g></svg>';
}

function svgInnerFor(markup, set) {
	return markup.replace(/class="icon-dot"/g, 'class="icon-dot" stroke-width="' + units(LINES[set] * DOT) + '"').replace(/class="icon-dot-large"/g, 'class="icon-dot-large" stroke-width="' + units(LINES[set] * DOT_LARGE) + '"');
}

var SLOTS = { theme: slotTheme, sizes: slotSizes, picker: slotPicker, scale: slotScale, drawings: slotDrawings, grid: slotGrid, data: slotData, compare: slotCompare, 'size-table': slotSizeTable, licence: slotLicence };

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
	css.push('/* generated by build-site.mjs from sizes.mjs */');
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
			light.push('.text-' + SIZES[w].text);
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

/* ---------- the pages ---------- */

var ZIP_NAME = 'mako-icons-' + VERSION + '.zip';
var zipSize = '';

function read(path) {
	return readFileSync(PAGE + path, 'utf8');
}

function fill(text, page) {
	return text.replace(/\{\{\s*([a-z-]+)((?:\s+[^\s}]+)*)\s*\}\}/g, function (all, kind, rest) {
		var args = rest.trim() ? rest.trim().split(/\s+/) : [];
		if (kind === 'value') {
			var values = {
				version: SHOWN_VERSION,
				count: String(total),
				host: HOST,
				maker: escapeHtml(MAKER),
				'maker-url': MAKER_URL,
				contact: CONTACT,
				repository: REPOSITORY,
				year: YEAR,
				'policy-date': POLICY_DATE,
				zip: ZIP_NAME,
				'zip-size': zipSize,
				title: escapeHtml(page.title),
				description: escapeHtml(page.description),
				canonical: HOST + (page.file === 'index.html' ? '' : page.file)
			};
			if (values[args[0]] !== undefined) { return values[args[0]]; }
		}
		if (kind === 'current') { return page.nav === args[0] ? ' aria-current="page"' : ''; }
		if (kind === 'inline') { return inlineIcon(args[0], Number(args[1])); }
		if (kind === 'alone') { return aloneIcon(args[0], Number(args[1]), args.slice(2).join(' ')); }
		if (kind === 'slot' && SLOTS[args[0]]) { return SLOTS[args[0]](); }
		if (kind === 'part') { return fill(read('parts/' + args[0] + '.html'), page).trim(); }
		if (kind === 'content') { return fill(read('pages/' + page.source + '.html'), page).trim(); }
		if (kind === 'styles') {
			return themeSelectors(readFileSync(HERE + 'mako-saas-tokens.css', 'utf8')) + '\n' + themeSelectors(read('page.css')) + '\n' + generatedCss();
		}
		if (kind === 'script') { return read(args[0] + '.js').trim(); }
		if (kind === 'scripts') {
			var out = '<p class="visually-hidden" id="copy-status" aria-live="polite"></p>\n<script>' + read('site.js').trim() + '</script>';
			if (page.source === 'index') {
				out += '\n<script type="application/json" id="page-data">' + slotData() + '</script>\n<script>' + read('home.js').trim() + '</script>';
			}
			return out;
		}
		throw new Error('build-site: unknown token ' + all);
	});
}

/* ---------- the download: a zip written with node:zlib (deflate) and a CRC-32 table ---------- */

var CRC_TABLE = [];
for (var cn = 0; cn < 256; cn++) {
	var cv = cn;
	for (var ck = 0; ck < 8; ck++) {
		cv = cv & 1 ? 0xedb88320 ^ (cv >>> 1) : cv >>> 1;
	}
	CRC_TABLE.push(cv >>> 0);
}

export function crc32(buffer) {
	var crc = 0xffffffff;
	for (var i = 0; i < buffer.length; i++) {
		crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
	}
	return (crc ^ 0xffffffff) >>> 0;
}

/* entries: [{ name, data }]; a fixed date (the version's) so the same files give the same zip */
function zipFiles(entries) {
	var date = ((2026 - 1980) << 9) | (12 << 5) | 16;
	var locals = [];
	var central = [];
	var offset = 0;
	for (var i = 0; i < entries.length; i++) {
		var name = Buffer.from(entries[i].name, 'utf8');
		var data = entries[i].data;
		var packed = zlib.deflateRawSync(data, { level: 9 });
		var crc = crc32(data);
		var local = Buffer.alloc(30);
		local.writeUInt32LE(0x04034b50, 0);
		local.writeUInt16LE(20, 4);
		local.writeUInt16LE(0x0800, 6);
		local.writeUInt16LE(8, 8);
		local.writeUInt16LE(0, 10);
		local.writeUInt16LE(date, 12);
		local.writeUInt32LE(crc, 14);
		local.writeUInt32LE(packed.length, 18);
		local.writeUInt32LE(data.length, 22);
		local.writeUInt16LE(name.length, 26);
		local.writeUInt16LE(0, 28);
		locals.push(local, name, packed);
		var head = Buffer.alloc(46);
		head.writeUInt32LE(0x02014b50, 0);
		head.writeUInt16LE(20, 4);
		head.writeUInt16LE(20, 6);
		head.writeUInt16LE(0x0800, 8);
		head.writeUInt16LE(8, 10);
		head.writeUInt16LE(0, 12);
		head.writeUInt16LE(date, 14);
		head.writeUInt32LE(crc, 16);
		head.writeUInt32LE(packed.length, 20);
		head.writeUInt32LE(data.length, 24);
		head.writeUInt16LE(name.length, 28);
		head.writeUInt32LE(offset, 42);
		central.push(head, name);
		offset += local.length + name.length + packed.length;
	}
	var centralBuffer = Buffer.concat(central);
	var end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054b50, 0);
	end.writeUInt16LE(entries.length, 8);
	end.writeUInt16LE(entries.length, 10);
	end.writeUInt32LE(centralBuffer.length, 12);
	end.writeUInt32LE(offset, 16);
	return Buffer.concat(locals.concat([centralBuffer, end]));
}

function filesUnder(root, prefix) {
	var out = [];
	var names = readdirSync(root).sort();
	for (var i = 0; i < names.length; i++) {
		var path = root + names[i];
		if (statSync(path).isDirectory()) {
			out = out.concat(filesUnder(path + '/', prefix + names[i] + '/'));
		} else {
			out.push({ name: prefix + names[i], path: path });
		}
	}
	return out;
}

var ZIP_README = [
	'Mako Icons ' + SHOWN_VERSION + ' (files ' + VERSION + ')',
	'',
	total + ' line icons drawn for text. Each text size gets its own icon: about 1.25 times the text size,',
	'rounded to an even number of pixels, with lines as thick as the letters beside it.',
	'',
	'svg/               medium drawing, for 16 px text',
	'svg/small/         small drawing, for 12 and 14 px text',
	'svg/medium-light/  medium drawing with the light line, for 20 and 24 px text',
	'svg/large/         large drawing, for 32 to 64 px text',
	'mako-icons.css     the stylesheet: <span class="mako-icon mako-icon-16 mako-icon-house"></span>',
	'mako-icons.svg     the sprite: <svg><use href="mako-icons.svg#house"/></svg> (same site only)',
	'mako-icons.json    the sizes and file sets, for tools',
	'',
	'Every folder holds every icon. Host these files beside your pages to use the stylesheet offline.',
	'How to use them: ' + HOST + 'use.html',
	'',
	'MIT licence (LICENSE). Copyright (c) ' + YEAR + ' ' + MAKER + ', ' + MAKER_URL,
	'The WhatsApp mark belongs to its owner and is not covered by the MIT licence.',
	''
].join('\n');

function writeZip(dist) {
	var prefix = 'mako-icons-' + VERSION + '/';
	var entries = [
		{ name: prefix + 'LICENSE', data: readFileSync(HERE + 'LICENSE') },
		{ name: prefix + 'README.txt', data: Buffer.from(ZIP_README, 'utf8') },
		{ name: prefix + 'mako-icons.css', data: readFileSync(dist + 'mako-icons.css') },
		{ name: prefix + 'mako-icons.svg', data: readFileSync(dist + 'mako-icons.svg') },
		{ name: prefix + 'mako-icons.json', data: readFileSync(dist + 'mako-icons.json') }
	];
	var svgFiles = filesUnder(dist + 'svg/', prefix + 'svg/');
	for (var i = 0; i < svgFiles.length; i++) {
		entries.push({ name: svgFiles[i].name, data: readFileSync(svgFiles[i].path) });
	}
	var zip = zipFiles(entries);
	writeFileSync(dist + ZIP_NAME, zip);
	zipSize = Math.round(zip.length / 1024) + ' kB';
	return entries.length;
}

/* ---------- the whole site ---------- */

export function buildSite(dist) {
	mkdirSync(dist, { recursive: true });
	copyFileSync(HERE + 'LICENSE', dist + 'LICENSE');
	var zipped = existsSync(dist + 'mako-icons.css') ? writeZip(dist) : 0;
	if (!zipped) {
		warnings.push('no icon files in ' + dist + ' (run node build.mjs): the zip is not written');
		zipSize = '';
	}
	writeFileSync(dist + 'favicon.svg', faviconSvg() + '\n');
	var images = ['og.png', 'favicon-32.png', 'apple-touch-icon.png'];
	for (var im = 0; im < images.length; im++) {
		if (existsSync(PAGE + 'images/' + images[im])) {
			copyFileSync(PAGE + 'images/' + images[im], dist + images[im]);
		} else {
			warnings.push('page/images/' + images[im] + ' is missing: run npm run images');
		}
	}
	var sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
	var sizes = [];
	for (var p = 0; p < PAGES.length; p++) {
		var html = fill(read('layout.html'), PAGES[p]);
		writeFileSync(dist + PAGES[p].file, html);
		sizes.push(PAGES[p].file + ' ' + Math.round(html.length / 1024) + ' kB');
		sitemap.push('<url><loc>' + HOST + (PAGES[p].file === 'index.html' ? '' : PAGES[p].file) + '</loc></url>');
	}
	sitemap.push('</urlset>');
	writeFileSync(dist + 'sitemap.xml', sitemap.join('\n') + '\n');
	writeFileSync(dist + 'robots.txt', 'User-agent: *\nDisallow: /test-cdn.html\n\nSitemap: ' + HOST + 'sitemap.xml\n');
	for (var w = 0; w < warnings.length; w++) {
		console.log('site: ' + warnings[w]);
	}
	console.log('site written: ' + sizes.join(', ') + ' | ' + ZIP_NAME + ' ' + zipped + ' files, ' + zipSize + ' | ' + picks.length + ' icons in the picker');
	return warnings;
}

/* Run on its own: write the site into dist/ (build.mjs writes the icon files first) */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	if (process.argv.indexOf('--fingerprints') !== -1) {
		for (var f = 0; f < PICKER.length; f++) {
			if (!GLYPHS[PICKER[f].name]) { continue; }
			console.log(PICKER[f].name + '  small ' + fingerprint(markupOf(PICKER[f].name, 'small')) + '  medium ' + fingerprint(markupOf(PICKER[f].name, 'medium')) + '  large ' + fingerprint(markupOf(PICKER[f].name, 'large')));
		}
	} else {
		buildSite(HERE + 'dist/');
	}
}
