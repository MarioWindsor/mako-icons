/* ==========================================================================
 * build.mjs: writes dist/, the hosted files (a small static CDN), from glyphs.js.
 *   dist/svg/<name>.svg       one stand-alone file an icon
 *   dist/svg/16/<name>.svg    the simpler small drawings
 *   dist/svg/64/<name>.svg    every icon with the line at 0.75 on the grid (2px at 64)
 *   dist/mako-icons.svg       one sprite: <symbol id="<name>">, <symbol id="<name>-16"> and <symbol id="<name>-64">
 *   dist/mako-icons.css       mask classes, so a page on another site can use the icons in its text colour
 *   dist/mako-icons.json      version, count, line, sizes (with Mako SaaS's roles), groups, small switch points
 *   dist/index.html           the preview page (build-preview.mjs)
 *   dist/test-cdn.html        a check page that uses only mako-icons.css
 *   dist/_headers             CORS, nosniff, noindex, cache
 * The hosted line is fixed and part of the drawing: LINE on the 24 grid, so it scales with the
 * icon (1px at 16, 1.25px at 20, 1.5px at 24, 2px at 32), and stops at 2px: the 64 files carry
 * 0.75 on the grid (sizes.mjs). No vector-effect. Dots are the line x 1.8 and x 2.4.
 * The source drawings, svg/ and check.mjs are not changed by this.
 * Run: node build.mjs
 * ========================================================================== */

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import vm from 'node:vm';
import { previewHtml } from './build-preview.mjs';
import { LINE, DOT, DOT_LARGE, SIZES, sizeEntry, linePx } from './sizes.mjs';

/* The lines, in 24-grid units: change them in sizes.mjs only */
var LINE_XLARGE = sizeEntry(64).line;

var HERE = new URL('.', import.meta.url).pathname;
var DIST = HERE + 'dist/';
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = ICON_GLYPHS_SMALL; this.U = ICON_SMALL_UP_TO; this.R = ICON_GROUPS;', sandbox);
var GLYPHS = sandbox.G;
var SMALL = sandbox.S;
var UP_TO = sandbox.U;
var GROUPS = sandbox.R;
var VERSION = JSON.parse(readFileSync(HERE + 'package.json', 'utf8')).version;

function units(value) {
	return String(Math.round(value * 100) / 100);
}

function attributes(line) {
	return 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + units(line) + '" stroke-linecap="round" stroke-linejoin="round"';
}
var ATTRIBUTES = attributes(LINE);
var ATTRIBUTES_XLARGE = attributes(LINE_XLARGE);

/* The inner markup with the dots' widths written on them */
function inner(markup, line) {
	return markup
		.replace(/class="icon-dot"/g, 'class="icon-dot" stroke-width="' + units(line * DOT) + '"')
		.replace(/class="icon-dot-large"/g, 'class="icon-dot-large" stroke-width="' + units(line * DOT_LARGE) + '"');
}

function svgFile(markup, line) {
	return '<svg xmlns="http://www.w3.org/2000/svg" ' + attributes(line) + '>' + inner(markup, line) + '</svg>\n';
}

/* Start clean so a renamed icon leaves no old file behind */
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST + 'svg/16', { recursive: true });
mkdirSync(DIST + 'svg/64', { recursive: true });

/* svg files */
var names = Object.keys(GLYPHS);
var smallNames = Object.keys(SMALL);
for (var i = 0; i < names.length; i++) {
	writeFileSync(DIST + 'svg/' + names[i] + '.svg', svgFile(GLYPHS[names[i]], LINE));
	writeFileSync(DIST + 'svg/64/' + names[i] + '.svg', svgFile(GLYPHS[names[i]], LINE_XLARGE));
}
for (var j = 0; j < smallNames.length; j++) {
	writeFileSync(DIST + 'svg/16/' + smallNames[j] + '.svg', svgFile(SMALL[smallNames[j]], LINE));
}

/* the sprite */
var sprite = ['<svg xmlns="http://www.w3.org/2000/svg">'];
for (var k = 0; k < names.length; k++) {
	sprite.push('<symbol id="' + names[k] + '" ' + ATTRIBUTES + '>' + inner(GLYPHS[names[k]], LINE) + '</symbol>');
	if (SMALL[names[k]]) {
		sprite.push('<symbol id="' + names[k] + '-16" ' + ATTRIBUTES + '>' + inner(SMALL[names[k]], LINE) + '</symbol>');
	}
	sprite.push('<symbol id="' + names[k] + '-64" ' + ATTRIBUTES_XLARGE + '>' + inner(GLYPHS[names[k]], LINE_XLARGE) + '</symbol>');
}
sprite.push('</svg>');
writeFileSync(DIST + 'mako-icons.svg', sprite.join('\n') + '\n');

/* the stylesheet: mask classes in the text colour */
var css = [];
css.push('/* Mako icons ' + VERSION + ': mask classes. <span class="mako-icon mako-icon-house"></span>');
css.push('   Default: 1.25em (20px beside 16px text). Sizes: mako-icon-16 (Mako SaaS --icon-small), -20 (--icon), -24 (the grid), -32 (--icon-large), -64 (--icon-xlarge).');
css.push('   The line is part of the drawing and stops at 2px: 16 and 64 switch file (svg/16/, svg/64/), so use the size class, not only a width. */');
css.push('.mako-icon { display: inline-block; width: 1.25em; height: 1.25em; vertical-align: -0.25em; background-color: currentColor; -webkit-mask: var(--mako-icon) center / contain no-repeat; mask: var(--mako-icon) center / contain no-repeat; }');
css.push('.mako-icon-16 { width: 16px; height: 16px; }');
css.push('.mako-icon-20 { width: 20px; height: 20px; }');
css.push('.mako-icon-24 { width: 24px; height: 24px; }');
css.push('.mako-icon-32 { width: 32px; height: 32px; }');
css.push('.mako-icon-64 { width: 64px; height: 64px; }');
for (var m = 0; m < names.length; m++) {
	css.push('.mako-icon-' + names[m] + ' { --mako-icon: url("svg/' + names[m] + '.svg"); }');
}
css.push('/* The simpler drawings, used at 16px (and at 20px where the pack says so) */');
for (var n = 0; n < smallNames.length; n++) {
	var small = smallNames[n];
	var selectors = '.mako-icon-16.mako-icon-' + small;
	if (UP_TO[small] === 20) {
		selectors += ', .mako-icon-20.mako-icon-' + small;
	}
	css.push(selectors + ' { --mako-icon: url("svg/16/' + small + '.svg"); }');
}
css.push('/* 64px: the same drawings with the line at 0.75 on the grid (2px), so large icons stay thin */');
for (var x = 0; x < names.length; x++) {
	css.push('.mako-icon-64.mako-icon-' + names[x] + ' { --mako-icon: url("svg/64/' + names[x] + '.svg"); }');
}
writeFileSync(DIST + 'mako-icons.css', css.join('\n') + '\n');

/* the manifest */
var smallMap = {};
for (var p = 0; p < smallNames.length; p++) {
	smallMap[smallNames[p]] = UP_TO[smallNames[p]] || 16;
}
var groups = [];
for (var g = 0; g < GROUPS.length; g++) {
	groups.push({ title: GROUPS[g].title, names: GROUPS[g].names });
}
/* the sizes, with the role Mako SaaS gives each one, so a product's generator can read them */
var sizes = [];
for (var z = 0; z < SIZES.length; z++) {
	var entry = SIZES[z];
	var drawing = entry.drawing === 'small' ? 'small where the icon has one (see "small"), otherwise the default' : 'default' + (entry.size === 20 ? ' (small where "small" says 20)' : '');
	sizes.push({
		size: entry.size,
		role: entry.role,
		line: entry.line,
		linePx: linePx(entry),
		dot: Math.round(entry.line * DOT * 100) / 100,
		dotLarge: Math.round(entry.line * DOT_LARGE * 100) / 100,
		drawing: drawing,
		files: entry.size === 64 ? 'svg/64/<name>.svg' : entry.size === 16 ? 'svg/16/<name>.svg for the small drawings, svg/<name>.svg for the rest' : 'svg/<name>.svg',
		symbol: entry.size === 64 ? '<name>-64' : entry.size === 16 ? '<name>-16 for the small drawings, <name> for the rest' : '<name>',
		className: 'mako-icon-' + entry.size
	});
}
writeFileSync(DIST + 'mako-icons.json', JSON.stringify({ version: VERSION, count: names.length, line: LINE, lineUnit: 'the 24 grid', sizes: sizes, defaultSize: '1.25em (20px beside 16px text), the default drawing and line 1.5', groups: groups, small: smallMap }, null, '\t') + '\n');

/* the preview page */
writeFileSync(DIST + 'index.html', previewHtml());

/* the CDN check page: only mako-icons.css */
var testNames = ['house', 'calendar', 'users', 'settings', 'check', 'qr-code', 'whatsapp', 'help-circle', 'alert-triangle', 'loader'];
var test = [];
test.push('<!DOCTYPE html>');
test.push('<html lang="en"><head><meta charset="utf-8">');
test.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
test.push('<title>Mako icons: stylesheet check</title>');
test.push('<link rel="stylesheet" href="mako-icons.css">');
test.push('<style>body{margin:0;padding:16px;font:16px/1.4 system-ui,sans-serif;background:#fff;color:#141414}h1{margin:0 0 4px;font-size:22px;font-weight:400}p{margin:0 0 16px;color:#6b6b6b}.row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:8px 0}.row span.label{width:7em;font-size:14px;color:#6b6b6b}.accent{color:#2f6fdb}</style>');
test.push('</head><body>');
test.push('<h1>Stylesheet check</h1><p>Ten icons from mako-icons.css alone (mask classes), at 16, 20, 24, 32 and 64px, in the text colour and an accent colour. A blank or square cell means the mask did not load.</p>');
var colours = [['', 'Text colour'], ['accent', 'Accent']];
var testSizes = [16, 20, 24, 32, 64];
for (var c = 0; c < colours.length; c++) {
	for (var s = 0; s < testSizes.length; s++) {
		var row = '<div class="row' + (colours[c][0] ? ' ' + colours[c][0] : '') + '"><span class="label">' + colours[c][1] + ', ' + testSizes[s] + '</span>';
		for (var t = 0; t < testNames.length; t++) {
			row += '<span class="mako-icon mako-icon-' + testSizes[s] + ' mako-icon-' + testNames[t] + '" title="' + testNames[t] + '"></span>';
		}
		test.push(row + '</div>');
	}
}
test.push('<div class="row"><span class="label">In text</span><span>Next session <span class="mako-icon mako-icon-calendar"></span> on Tuesday</span></div>');
test.push('</body></html>');
writeFileSync(DIST + 'test-cdn.html', test.join('\n') + '\n');

/* Netlify headers */
var headers = [
	'/*',
	'  Access-Control-Allow-Origin: *',
	'  X-Content-Type-Options: nosniff',
	'  X-Robots-Tag: noindex',
	'',
	'/svg/*',
	'  Cache-Control: public, max-age=3600',
	'',
	'/mako-icons.svg',
	'  Cache-Control: public, max-age=3600',
	'',
	'/mako-icons.css',
	'  Cache-Control: public, max-age=3600',
	'',
	'/mako-icons.json',
	'  Cache-Control: public, max-age=3600',
	''
];
writeFileSync(DIST + '_headers', headers.join('\n'));

console.log('dist written: version', VERSION, '| line', LINE, '(64: ' + LINE_XLARGE + ')', '| svg', names.length, '| svg/16', smallNames.length, '| svg/64', names.length, '| symbols', names.length * 2 + smallNames.length);
