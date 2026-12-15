/* ==========================================================================
 * tools/sheet.mjs: the review pictures (0.3.0, 15 Dec 2026). Reads draw/*.mjs fresh, so there is no
 * need to run draw.mjs first. Safe to run in parallel: each run has its own browser and writes only
 * its own --out files (no temp files).
 *
 *   node tools/sheet.mjs --only calendar,house --out x.png    the review sheet of some icons
 *   node tools/sheet.mjs --file a --out a.png                 a whole section file
 *   ... --weight    visual weight: one row per text size (12, 16, 24, 40, or --text 20,24,32,48), icons
 *                   between words at the weight of that size (400 to 16, 300 from 20),
 *                   sharp and blurred (0.2em); prints each drawing's ink coverage (a hint, not a rule)
 *   ... --cold      recognition: the icons at 16 and 20px, no names, shuffled; the key goes to the console
 *   ... --ui        in place: a button, a navigation row, a tab bar, a status chip, a paragraph,
 *                   a heading and an empty state, on mako-saas-tokens.css
 *   ... --per 3     icons per review picture (at most 6, the default)
 *   ... --scale 1   render at 1x (the default is 2x)
 * With no mode flag the review sheet is drawn. With several, each picture gets a suffix (-review,
 * -weight, -cold, -ui). More icons than --per split the review into x-1.png, x-2.png ...
 *
 * The review sheet, one row an icon, light ground, 2x, at most 1000 CSS px (2000 real px) wide:
 *   (a) true size beside words in system-ui at 12, 14, 16, 20, 24, 32, 48, 64 (400 to 16, 300 from 20,
 *       as Mako SaaS sets them), each size with the drawing and line it gets (sizes.mjs)
 *   (b) the four file sets (small, medium, medium-light, large) at 160px over a faint 24 grid with
 *       the keylines; the centre lines drawn thin in colour over the ink
 *   (c) the 0.2.0 medium drawing at 160px (line 1.5), for comparison
 * ========================================================================== */

import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';
import { launch } from './browser.mjs';
import { loadSections, pickNames, drawingOf } from '../draw/sections.mjs';
import { SIZES, LINES, DOT, DOT_LARGE, SET_NAMES, drawingFor, setFor, sizeEntry, fileSet, inlineVerticalAlign, inlineMargin } from '../sizes.mjs';
import { svgFile, svgInner } from '../svg-file.mjs';

var ROOT = new URL('..', import.meta.url).pathname;
var WIDTH = 1000; /* CSS px; 2000 real px at 2x */
var PANEL = 160;
var SPECIMEN_SIZES = [12, 14, 16, 20, 24, 32, 48, 64];
var WEIGHT_SIZES = [12, 16, 24, 40]; /* --text 20,24,32,48 to choose others */
var WORDS = ['Home', 'and', 'Today', 'notes', 'Plan', 'with', 'Clients', 'from', 'Week', 'ahead'];

/* --- Arguments --- */
var argv = process.argv.slice(2);
function argument(flag, fallback) {
	var at = argv.indexOf(flag);
	return at !== -1 && argv[at + 1] ? argv[at + 1] : fallback;
}
var out = resolve(argument('--out', ROOT + 'shots/sheet.png'));
var textArgument = argument('--text', '');
if (textArgument) {
	WEIGHT_SIZES = textArgument.split(',').map(function (value) { return Number(value); }).filter(function (value) { return value > 0; });
}
var scale = Number(argument('--scale', 2)) || 2; /* deviceScaleFactor: 2 by default, --scale 1 for 1x */
var per = Math.max(1, Math.min(6, Number(argument('--per', 6)) || 6));
var modes = [];
if (argv.indexOf('--weight') !== -1) { modes.push('weight'); }
if (argv.indexOf('--cold') !== -1) { modes.push('cold'); }
if (argv.indexOf('--ui') !== -1) { modes.push('ui'); }
if (argv.indexOf('--review') !== -1 || !modes.length) { modes.unshift('review'); }

var loaded = await loadSections();
if (loaded.problems.length) {
	console.log('draw/ has problems (node draw.mjs lists them); drawing what there is');
}
var icons = loaded.icons;
var names = pickNames(argv, icons);
if (!names || !names.length) {
	console.log('Name some icons: --only calendar,house or --file a');
	process.exit(1);
}
var oldSandbox = {};
vm.runInNewContext(readFileSync(ROOT + 'history/0.2.0/glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS;', oldSandbox);
var OLD = oldSandbox.G;
var TOKENS = readFileSync(ROOT + 'mako-saas-tokens.css', 'utf8');

/* --- Pieces --- */
function words(name) {
	var text = name.replace(/-/g, ' ');
	return text.charAt(0).toUpperCase() + text.slice(1);
}
/* an inline icon for a text size: its even px size, the drawing and the line (file set) of that size, placed as the stylesheet does */
function inlineIcon(name, text) {
	var entry = sizeEntry(text);
	var px = entry ? entry.icon : Math.round(text * 1.25 / 2) * 2;
	var center = entry ? inlineVerticalAlign(entry) : Math.round(text * 0.375) + 'px';
	var place = 'width:' + px + 'px;height:' + px + 'px;vertical-align:' + center + ';margin-block:' + inlineMargin(px);
	return svgFile(drawingOf(icons[name], drawingFor(text)), setFor(text), 'class="inline-icon" style="' + place + '" aria-hidden="true"');
}
/* an icon on its own, px wide, as it is served beside text of the given size */
function blockIcon(name, text, px) {
	return svgFile(drawingOf(icons[name], drawingFor(text)), setFor(text), 'width="' + px + '" height="' + px + '" aria-hidden="true"');
}
/* the weight Mako SaaS sets a text size in (400 up to 16, 300 from 20) */
function weightOf(text) {
	var entry = sizeEntry(text);
	return entry ? entry.weight : (text >= 20 ? 300 : 400);
}

/* the 24 grid and the keylines (spec, section 3), as one svg under a panel */
function gridSvg() {
	var d = '';
	for (var i = 1; i < 24; i++) {
		d += 'M' + i + ' 0V24M0 ' + i + 'H24';
	}
	return '<svg class="grid" viewBox="0 0 24 24" width="' + PANEL + '" height="' + PANEL + '">' +
		'<path d="' + d + '" stroke="#e8e8e8" stroke-width="0.05" fill="none"/>' +
		'<path d="M12 0V24M0 12H24" stroke="#e0e0e0" stroke-width="0.05" fill="none"/>' +
		'<g fill="none" stroke="#bcd3f5" stroke-width="0.06">' +
		'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="9" stroke-dasharray="0.3 0.3"/>' +
		'<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="4" y="2" width="16" height="20" rx="2"/><rect x="2" y="4" width="20" height="16" rx="2"/>' +
		'</g><rect x="2" y="2" width="20" height="20" fill="none" stroke="#f2b8b8" stroke-width="0.05" stroke-dasharray="0.4 0.25"/></svg>';
}
/* the centre lines of a drawing over its ink: thin, in colour; solids show their outline */
function centreLines(markup) {
	var inner = markup.replace(/ fill="currentColor"/g, '').replace(/ stroke="none"/g, '').replace(/ opacity="[^"]*"/g, '');
	return '<svg class="centre" viewBox="0 0 24 24" width="' + PANEL + '" height="' + PANEL + '" fill="none" stroke="#e0338a" stroke-width="0.07" stroke-linecap="round" stroke-linejoin="round">' +
		inner.replace(/class="icon-dot(-large)?"/g, 'stroke-width="0.35"') + '</svg>';
}
function panel(markup, set, caption, lineOverride) {
	var file = lineOverride ?
		'<svg viewBox="0 0 24 24" width="' + PANEL + '" height="' + PANEL + '" fill="none" stroke="currentColor" stroke-width="' + lineOverride + '" stroke-linecap="round" stroke-linejoin="round">' +
			markup.replace(/class="icon-dot"/g, 'class="icon-dot" stroke-width="' + lineOverride * DOT + '"').replace(/class="icon-dot-large"/g, 'class="icon-dot-large" stroke-width="' + lineOverride * DOT_LARGE + '"') + '</svg>' :
		svgFile(markup, set, 'width="' + PANEL + '" height="' + PANEL + '"');
	return '<figure class="panel"><div class="stack">' + gridSvg() + '<div class="ink">' + file + '</div>' + centreLines(markup) + '</div><figcaption>' + caption + '</figcaption></figure>';
}

var BASE_CSS = [
	'*{box-sizing:border-box}',
	'body{margin:0;padding:20px 24px;width:' + WIDTH + 'px;background:#fff;color:#1c1c1c;font-family:system-ui,-apple-system,sans-serif;font-weight:400}',
	'.inline-icon{display:inline-block}',
	'.note{font-size:12px;color:#777;margin:0 0 14px;line-height:1.4}'
].join('\n');

function page(title, body, css) {
	return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + BASE_CSS + '\n' + (css || '') + '</style></head><body>' +
		'<p class="note"><b>' + title + '</b> · Mako icons 0.3.0 · lines on the 24 grid: small ' + LINES.small + ', medium ' + LINES.medium + ', medium-light ' + LINES['medium-light'] + ', large ' + LINES.large + ' · words at 400 to 16px, 300 from 20px · ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + '</p>' + body + '</body></html>';
}

/* --- The review sheet --- */
var REVIEW_CSS = [
	'.row{padding:14px 0 18px;border-top:1px solid #e6e6e6}',
	'.name{font-size:15px;font-weight:600;margin:0 0 8px}.name span{font-weight:400;color:#888;font-size:12px;margin-left:8px}',
	'.specimens{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 22px;margin:0 0 6px;line-height:1.25}',
	'.specimen{white-space:nowrap}',
	'.panels{display:flex;gap:14px;margin-top:10px}',
	'.panel{margin:0}.stack{position:relative;width:' + PANEL + 'px;height:' + PANEL + 'px}',
	'.stack svg{position:absolute;left:0;top:0}.ink svg{position:absolute;left:0;top:0;color:#1c1c1c}',
	'.centre{opacity:0.8}',
	'figcaption{font-size:11px;color:#777;margin-top:4px;text-align:center}',
	'.old .ink svg{color:#555}'
].join('\n');
function reviewRow(name) {
	var icon = icons[name];
	var own = ['medium'];
	if (icon.small) { own.unshift('small'); }
	if (icon.large) { own.push('large'); }
	var row = '<section class="row"><p class="name">' + name + '<span>section ' + icon.section + ' · own drawings: ' + own.join(', ') + '</span></p>';
	var first = '';
	var second = '';
	for (var s = 0; s < SPECIMEN_SIZES.length; s++) {
		var text = SPECIMEN_SIZES[s];
		var piece = '<span class="specimen" style="font-size:' + text + 'px;font-weight:' + weightOf(text) + '">' + inlineIcon(name, text) + ' ' + words(name) + '</span>';
		if (text <= 24) { first += piece; } else { second += piece; }
	}
	row += '<div class="specimens">' + first + '</div><div class="specimens">' + second + '</div>';
	row += '<div class="panels">';
	for (var d = 0; d < SET_NAMES.length; d++) {
		var set = SET_NAMES[d];
		var drawing = fileSet(set).drawing;
		var has = drawing === 'medium' || icon[drawing];
		row += panel(drawingOf(icon, drawing), set, set + ' · line ' + LINES[set] + (has ? '' : ' · medium serves'));
	}
	row += '<div class="old">' + panel(OLD[name] || '', 'medium', '0.2.0 medium · line 1.5', 1.5) + '</div>';
	row += '</div></section>';
	return row;
}

/* --- Visual weight --- */
var WEIGHT_CSS = [
	'.weight-row{padding:8px 0;line-height:1.6;border-top:1px solid #eee}',
	'.caption{font-size:11px;color:#888;display:block;margin-bottom:2px}',
	'.blur{filter:blur(0.2em)}'
].join('\n');
function weightPicture() {
	var body = '';
	for (var b = 0; b < 2; b++) {
		body += '<h3 style="font:600 13px system-ui;margin:16px 0 4px">' + (b ? 'Blurred 0.2em: every icon should be the grey of the words' : 'Sharp') + '</h3>';
		for (var s = 0; s < WEIGHT_SIZES.length; s++) {
			var text = WEIGHT_SIZES[s];
			var line = '';
			for (var i = 0; i < names.length; i++) {
				line += WORDS[i % WORDS.length] + ' ' + inlineIcon(names[i], text) + ' ';
			}
			line += WORDS[names.length % WORDS.length];
			body += '<div class="weight-row"><span class="caption">' + text + 'px text, weight ' + weightOf(text) + ' · ' + setFor(text) + ', line ' + LINES[setFor(text)] + '</span><div class="' + (b ? 'blur' : '') + '" style="font-size:' + text + 'px;font-weight:' + weightOf(text) + '">' + line + '</div></div>';
		}
	}
	body += '<p class="note" style="margin-top:12px">Order: ' + names.join(', ') + '</p>';
	return page('Visual weight', body, WEIGHT_CSS);
}

/* --- Cold recognition --- */
var COLD_CSS = [
	'.cold{display:flex;flex-wrap:wrap;gap:22px 30px;align-items:flex-end;margin:10px 0 24px}',
	'.cold figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px}',
	'.cold figcaption{font-size:10px;color:#aaa}'
].join('\n');
function coldPicture(order) {
	var body = '';
	var sizes = [[12, 16], [16, 20]];
	for (var s = 0; s < sizes.length; s++) {
		body += '<p class="note">' + sizes[s][1] + 'px (' + sizes[s][0] + 'px text, ' + drawingFor(sizes[s][0]) + ' drawing)</p><div class="cold">';
		for (var i = 0; i < order.length; i++) {
			body += '<figure>' + blockIcon(order[i], sizes[s][0], sizes[s][1]) + '<figcaption>' + (i + 1) + '</figcaption></figure>';
		}
		body += '</div>';
	}
	return page('Cold: name each icon at a glance (the key is in the console)', body, COLD_CSS);
}

/* --- In place: Mako SaaS pieces --- */
var UI_CSS = [
	TOKENS,
	'body{background:var(--background);color:var(--ink);font-family:var(--font-family)}',
	'h4{font:600 12px system-ui;color:var(--muted);margin:18px 0 8px}',
	'.wrap{display:flex;flex-wrap:wrap;gap:var(--space-50)}',
	'.button{display:inline-flex;align-items:center;gap:var(--space-50);min-height:var(--space-button);padding:0 var(--space-100);border-radius:var(--radius);font-size:var(--label);font-weight:var(--fontweight-small-text-bold);line-height:var(--lineheight-tight);white-space:nowrap}',
	'.button-primary{background:var(--accent);color:var(--on-accent)}',
	'.button-secondary{background:var(--ink-wash);border:var(--border-width) solid var(--ink-wash-2)}',
	'.nav{width:280px;padding:var(--space-50);border-radius:var(--radius-large);background:var(--panel)}',
	'.nav-row{display:flex;align-items:center;gap:var(--space-75);min-height:var(--space-button);padding:0 var(--space-75);border-radius:var(--radius);color:var(--ink-2);font-size:var(--label);line-height:var(--lineheight-tight)}',
	'.nav-row.is-current{background:var(--surface);color:var(--ink);font-weight:var(--fontweight-small-text-bold)}',
	'.tab-bar{display:flex;width:100%;border:var(--border-width) solid var(--line-2);border-radius:var(--radius);overflow:hidden;margin-bottom:var(--space-50)}',
	'.tab{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-25);min-height:var(--space-400);color:var(--muted);font-size:var(--small);line-height:var(--lineheight-tight)}',
	'.tab.is-current{color:var(--ink)}',
	'.tab .inline-icon{margin:0!important;vertical-align:0!important}',
	'.chip{display:inline-flex;align-items:center;gap:var(--space-25);min-height:calc(var(--space-button) - var(--space-50));padding:0 var(--space-75);border:var(--border-width) solid var(--field);border-radius:var(--radius-round);font-size:var(--small);white-space:nowrap}',
	'.para{font-size:var(--p);line-height:var(--lineheight);max-width:900px;margin:0}',
	'.heading{font-size:var(--h5);font-weight:var(--fontweight-large-text);line-height:var(--lineheight-tight);margin:0 0 var(--space-50)}',
	'.empties{display:flex;flex-wrap:wrap;gap:var(--space-100)}',
	'.empty{display:flex;flex-direction:column;align-items:center;gap:var(--space-50);width:220px;padding:var(--space-100);border-radius:var(--radius-large);background:var(--panel);text-align:center}',
	'.empty-icon{font-size:64px;line-height:1;color:var(--muted)}.empty-icon .inline-icon{margin:0!important;vertical-align:0!important}',
	'.empty-title{margin:0;font-size:var(--h6);line-height:var(--lineheight-tight)}'
].join('\n');
function uiPicture() {
	var body = '<h4>Buttons, 14px text</h4><div class="wrap">';
	for (var i = 0; i < names.length; i++) {
		body += '<span class="button ' + (i === 0 ? 'button-primary' : 'button-secondary') + '">' + inlineIcon(names[i], 14) + words(names[i]) + '</span>';
	}
	body += '</div><h4>Navigation rows, 14px text</h4><div class="nav">';
	for (var n = 0; n < names.length; n++) {
		body += '<div class="nav-row' + (n === 1 ? ' is-current' : '') + '">' + inlineIcon(names[n], 14) + '<span>' + words(names[n]) + '</span></div>';
	}
	body += '</div><h4>Tab bar, 12px text</h4>';
	for (var t = 0; t < names.length; t += 5) {
		body += '<div class="tab-bar">';
		for (var u = t; u < Math.min(names.length, t + 5); u++) {
			body += '<div class="tab' + (u === 0 ? ' is-current' : '') + '">' + inlineIcon(names[u], 12) + '<span>' + words(names[u]) + '</span></div>';
		}
		body += '</div>';
	}
	body += '<h4>Status chips, 12px text</h4><div class="wrap">';
	for (var c = 0; c < names.length; c++) {
		body += '<span class="chip">' + inlineIcon(names[c], 12) + words(names[c]) + '</span>';
	}
	body += '</div><h4>Paragraph, 16px text</h4><p class="para">';
	for (var p = 0; p < names.length; p++) {
		body += (p === 0 ? 'Open ' : 'open ') + inlineIcon(names[p], 16) + ' ' + words(names[p]).toLowerCase() + (p < names.length - 1 ? ', then ' : ' and you are done for the week.');
	}
	body += '</p><h4>Headings, 24px text</h4>';
	for (var h = 0; h < names.length; h++) {
		body += '<p class="heading">' + inlineIcon(names[h], 24) + ' ' + words(names[h]) + ' this week</p>';
	}
	body += '<h4>Empty states, 64px text (80px icon, large drawing)</h4><div class="empties">';
	for (var e = 0; e < names.length; e++) {
		body += '<div class="empty"><span class="empty-icon">' + inlineIcon(names[e], 64) + '</span><p class="empty-title">No ' + words(names[e]).toLowerCase() + ' yet</p></div>';
	}
	body += '</div>';
	return page('In place: Mako SaaS pieces (mako-saas-tokens.css)', body, UI_CSS);
}

/* --- Ink coverage (a hint for outliers, not a rule) --- */
async function coverage(pageHandle) {
	var jobs = [];
	for (var i = 0; i < names.length; i++) {
		for (var s = 0; s < SET_NAMES.length; s++) {
			jobs.push({ name: names[i], drawing: SET_NAMES[s], svg: svgFile(drawingOf(icons[names[i]], fileSet(SET_NAMES[s]).drawing), SET_NAMES[s], 'width="240" height="240"').replace(/currentColor/g, '#000') });
		}
	}
	return pageHandle.evaluate(async function (list) {
		var result = [];
		for (var i = 0; i < list.length; i++) {
			var img = new Image();
			img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(list[i].svg);
			await img.decode();
			var canvas = document.createElement('canvas');
			canvas.width = 240;
			canvas.height = 240;
			var ctx = canvas.getContext('2d');
			ctx.drawImage(img, 0, 0);
			var data = ctx.getImageData(0, 0, 240, 240).data;
			var sum = 0;
			for (var p = 3; p < data.length; p += 4) { sum += data[p]; }
			result.push({ name: list[i].name, drawing: list[i].drawing, ink: sum / 255 / (240 * 240) });
		}
		return result;
	}, jobs);
}

/* --- Render --- */
function target(mode, part) {
	var base = out.replace(/\.png$/, '');
	return base + (modes.length > 1 ? '-' + mode : '') + (part ? '-' + part : '') + '.png';
}
mkdirSync(dirname(out), { recursive: true });
var browser = await launch();
var context = await browser.newContext({ viewport: { width: WIDTH, height: 100 }, deviceScaleFactor: scale });
var tab = await context.newPage();
var errors = [];
tab.on('pageerror', function (e) { errors.push(String(e)); });
tab.on('console', function (m) { if (m.type() === 'error') { errors.push(m.text()); } });
var written = [];
async function shoot(html, file) {
	await tab.setContent(html);
	await tab.evaluate(function () { return document.fonts.ready; });
	await tab.screenshot({ path: file, fullPage: true });
	written.push(file);
}
for (var m = 0; m < modes.length; m++) {
	var mode = modes[m];
	if (mode === 'review') {
		var parts = Math.ceil(names.length / per);
		for (var part = 0; part < parts; part++) {
			var body = '';
			var chunk = names.slice(part * per, part * per + per);
			for (var r = 0; r < chunk.length; r++) {
				body += reviewRow(chunk[r]);
			}
			await shoot(page('Review sheet' + (parts > 1 ? ' ' + (part + 1) + ' of ' + parts : ''), body, REVIEW_CSS), target('review', parts > 1 ? part + 1 : 0));
		}
	}
	if (mode === 'weight') {
		await shoot(weightPicture(), target('weight'));
		var ink = await coverage(tab);
		console.log('ink coverage (ink area / 24 x 24, at the real line; a hint for outliers, not a rule):');
		for (var k = 0; k < ink.length; k += 4) {
			console.log('  ' + (ink[k].name + '                    ').slice(0, 22) + 'small ' + ink[k].ink.toFixed(3) + '   medium ' + ink[k + 1].ink.toFixed(3) + '   medium-light ' + ink[k + 2].ink.toFixed(3) + '   large ' + ink[k + 3].ink.toFixed(3));
		}
	}
	if (mode === 'cold') {
		var order = names.slice();
		for (var o = order.length - 1; o > 0; o--) {
			var j = Math.floor(Math.random() * (o + 1));
			var swap = order[o];
			order[o] = order[j];
			order[j] = swap;
		}
		await shoot(coldPicture(order), target('cold'));
		console.log('cold key: ' + order.map(function (n, index) { return (index + 1) + ' ' + n; }).join(' · '));
	}
	if (mode === 'ui') {
		await shoot(uiPicture(), target('ui'));
	}
}
await browser.close();
console.log('written: ' + written.join(' '));
if (errors.length) {
	console.log('page errors: ' + errors.join(' / '));
	process.exit(1);
}
