/* ==========================================================================
 * build.mjs: writes dist/, the hosted files (a small static CDN), from glyphs.js (0.3.0, 16 Dec 2026).
 *   dist/svg/small/<name>.svg          small drawing, line 1.65 (12, 14px text)
 *   dist/svg/<name>.svg                medium drawing, line 1.63 (16px text)
 *   dist/svg/medium-light/<name>.svg   medium drawing, line 1.32 (20, 24px text, set at weight 300)
 *   dist/svg/large/<name>.svg          large drawing, line 1.32 (32 to 64px text)
 *   dist/mako-icons.svg                one sprite: "<name>-small", "<name>", "<name>-medium-light", "<name>-large"
 *   dist/mako-icons.css                mask classes in the text colour; per text size an even px icon
 *   dist/mako-icons.json               version, lines, the nine sizes, the file sets (which icons have their own drawing), groups
 *   dist/*.html, og.png, favicons,     the public site, LICENSE and the zip of all svgs (build-site.mjs, last)
 *     LICENSE, mako-icons-<v>.zip
 *   dist/test-cdn.html                 a check page that uses only mako-icons.css
 *   dist/_headers                      CORS for the icon files, nosniff, cache; test-cdn.html not indexed
 * Every folder holds every icon, so a product never needs to know which icons have their own drawing.
 * The line is part of each file and scales with the icon (sizes.mjs, svg-file.mjs). Dots 1.8 / 2.4 x.
 * Run: node build.mjs
 * ========================================================================== */

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import vm from 'node:vm';
import { buildSite } from './build-site.mjs';
import { LINES, DOT, DOT_LARGE, SIZES, FILE_SETS, linePx, fileSet, textsOf, inlineVerticalAlign, inlineMargin } from './sizes.mjs';
import { svgAttributes, svgInner, writeTree, markupFor } from './svg-file.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var DIST = HERE + 'dist/';
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = ICON_GLYPHS_SMALL; this.L = ICON_GLYPHS_LARGE; this.U = ICON_SMALL_UP_TO; this.R = ICON_GROUPS;', sandbox);
var GLYPHS = sandbox.G;
var SMALL = sandbox.S;
var LARGE = sandbox.L;
var UP_TO = sandbox.U;
var GROUPS = sandbox.R;
var VERSION = JSON.parse(readFileSync(HERE + 'package.json', 'utf8')).version;

/* Start clean so a renamed icon or an old folder (svg/16, svg/64) leaves nothing behind */
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

/* svg files: the same four folders as the source copies */
var names = Object.keys(GLYPHS);
writeTree(DIST + 'svg/', GLYPHS, SMALL, LARGE);

/* the sprite: one symbol per icon and file set */
var sprite = ['<svg xmlns="http://www.w3.org/2000/svg">'];
for (var k = 0; k < names.length; k++) {
	var name = names[k];
	for (var fs = 0; fs < FILE_SETS.length; fs++) {
		var set = FILE_SETS[fs];
		sprite.push('<symbol id="' + name + set.suffix + '" ' + svgAttributes(set.name) + '>' + svgInner(markupFor(set.name, GLYPHS[name], SMALL[name], LARGE[name]), set.name) + '</symbol>');
	}
}
sprite.push('</svg>');
writeFileSync(DIST + 'mako-icons.svg', sprite.join('\n') + '\n');

/* the stylesheet: mask classes in the text colour */
var letter = { small: 's', medium: 'm', 'medium-light': 'ml', large: 'l' };
var css = [];
css.push('/* Mako icons ' + VERSION + ': mask classes. <span class="mako-icon mako-icon-house"></span>');
css.push('   An icon is about 1.25 times its text, rounded to an even px, and sits on the text\'s line; its line is the stem of the text at the weight');
css.push('   Mako SaaS sets it in (400 up to 16px, 300 from 20px). Four file sets: small (12, 14px text), medium (16;');
css.push('   the default), medium-light (the medium drawing with the light line: 20, 24), large (32 to 64).');
css.push('   Name the TEXT size: mako-icon-12, -14, -16, -20, -24, -32, -40, -48, -64 set the icon to its even px size');
css.push('   (16, 18, 20, 24, 30, 40, 50, 60, 80) and pick its file set. In running text it never makes the line taller');
css.push('   and its centre sits 0.375em above the baseline, on a whole px. In a button, chip or label, centre it with');
css.push('   the container instead: display flex, align-items center, the text\'s line-height equal to the icon size.');
css.push('   Or switch the set only: mako-icon-small, -medium-light, -large. The bare mako-icon is 1.25em (centre also');
css.push('   0.375em), for a text size not in the list. */');
css.push('.mako-icon { --mako-icon: var(--mako-icon-m); display: inline-block; flex: none; width: 1.25em; height: 1.25em; vertical-align: -0.125em; margin-block: -0.125em; background-color: currentColor; -webkit-mask: var(--mako-icon) center / contain no-repeat; mask: var(--mako-icon) center / contain no-repeat; }');
css.push('.mako-icon-small { --mako-icon: var(--mako-icon-s); }');
css.push('.mako-icon-medium-light { --mako-icon: var(--mako-icon-ml); }');
css.push('.mako-icon-large { --mako-icon: var(--mako-icon-l); }');
for (var z = 0; z < SIZES.length; z++) {
	css.push('.mako-icon-' + SIZES[z].text + ' { width: ' + SIZES[z].icon + 'px; height: ' + SIZES[z].icon + 'px; vertical-align: ' + inlineVerticalAlign(SIZES[z]) + '; margin-block: ' + inlineMargin(SIZES[z].icon) + '; --mako-icon: var(--mako-icon-' + letter[SIZES[z].set] + '); }');
}
for (var m = 0; m < names.length; m++) {
	var urls = [];
	for (var fu = 0; fu < FILE_SETS.length; fu++) {
		urls.push('--mako-icon-' + letter[FILE_SETS[fu].name] + ': url("svg/' + FILE_SETS[fu].folder + names[m] + '.svg");');
	}
	css.push('.mako-icon-' + names[m] + ' { ' + urls.join(' ') + ' }');
}
writeFileSync(DIST + 'mako-icons.css', css.join('\n') + '\n');

/* the manifest */
var sizes = [];
for (var s = 0; s < SIZES.length; s++) {
	var entry = SIZES[s];
	var entrySet = fileSet(entry.set);
	sizes.push({
		text: entry.text,
		role: entry.role,
		weight: entry.weight,
		icon: entry.icon,
		center: entry.center,
		drawing: entry.drawing,
		set: entry.set,
		line: LINES[entry.set],
		linePx: linePx(entry),
		files: 'svg/' + entrySet.folder + '<name>.svg',
		symbol: '<name>' + entrySet.suffix,
		className: 'mako-icon-' + entry.text
	});
}
var own = { small: Object.keys(SMALL), medium: names, large: Object.keys(LARGE) };
var sets = {};
for (var se = 0; se < FILE_SETS.length; se++) {
	var one = FILE_SETS[se];
	sets[one.name] = {
		drawing: one.drawing,
		text: textsOf(one.name),
		weight: one.weight,
		line: LINES[one.name],
		files: 'svg/' + one.folder + '<name>.svg',
		symbol: '<name>' + one.suffix,
		className: one.name === 'medium' ? 'mako-icon (the default)' : 'mako-icon-' + one.name,
		own: own[one.drawing]
	};
}
writeFileSync(DIST + 'mako-icons.json', JSON.stringify({
	version: VERSION,
	count: names.length,
	icon: 'about 1.25 times the text beside it, rounded to an even px (sizes[].icon); the bare class is 1.25em',
	placement: 'in running text: width and height icon px, margin-block -icon/2 px, vertical-align center px (the centre 0.375em above the baseline); in a flex row: align-items center and the text line-height equal to the icon',
	lineUnit: 'the 24 grid',
	lineRule: 'the stem of the text at the weight Mako SaaS sets it in: 400 up to 16px, 300 from 20px',
	lines: LINES,
	dot: DOT,
	dotLarge: DOT_LARGE,
	sizes: sizes,
	sets: sets,
	note: 'A file set is a drawing with a line. Every folder and every symbol has every icon; "own" lists the icons with their own drawing (the others use the medium there). Text 20 and 24 take the medium drawing with the light line (medium-light).',
	groups: GROUPS,
	small: UP_TO
}, null, '\t') + '\n');

/* the CDN check page: only mako-icons.css */
var testNames = ['calendar', 'calendar-clock', 'house', 'user', 'mail', 'bell', 'trash', 'settings', 'qr-code', 'whatsapp'];
var test = [];
test.push('<!DOCTYPE html>');
test.push('<html lang="en"><head><meta charset="utf-8">');
test.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
test.push('<title>Mako icons: stylesheet check</title>');
test.push('<link rel="stylesheet" href="mako-icons.css">');
test.push('<style>body{margin:0;padding:16px;font:16px/1.4 system-ui,sans-serif;background:#fff;color:#141414}h1{margin:0 0 4px;font-size:22px;font-weight:400}p{margin:0 0 16px;color:#6b6b6b}.row{padding:6px 0;line-height:1.25}.label{display:inline-block;width:7em;font-size:12px;color:#6b6b6b}.accent{color:#2f6fdb}</style>');
test.push('</head><body>');
test.push('<h1>Stylesheet check</h1><p>Ten icons from mako-icons.css alone (mask classes), at the nine text sizes, beside words. A blank or square cell means the mask did not load.</p>');
for (var c = 0; c < SIZES.length; c++) {
	var row = '<div class="row' + (c % 2 ? ' accent' : '') + '" style="font-size:' + SIZES[c].text + 'px;font-weight:' + SIZES[c].weight + '"><span class="label">' + SIZES[c].text + ' · ' + SIZES[c].set + '</span>';
	for (var t = 0; t < testNames.length; t++) {
		row += '<span class="mako-icon mako-icon-' + SIZES[c].text + ' mako-icon-' + testNames[t] + '" title="' + testNames[t] + '"></span> ';
	}
	test.push(row + 'Words</div>');
}
test.push('<div class="row">Next session <span class="mako-icon mako-icon-calendar"></span> on Tuesday (no size class: 1.25em, medium)</div>');
test.push('</body></html>');
writeFileSync(DIST + 'test-cdn.html', test.join('\n') + '\n');

/* Netlify headers */
var headers = [
	'/*',
	'  Access-Control-Allow-Origin: *',
	'  X-Content-Type-Options: nosniff',
	'',
	'/test-cdn.html',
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

buildSite(DIST);

console.log('dist written: version', VERSION, '| svg', names.length, 'x', FILE_SETS.length, 'sets (own small ' + Object.keys(SMALL).length + ', own large ' + Object.keys(LARGE).length + ') | symbols', names.length * FILE_SETS.length, '| lines', JSON.stringify(LINES));
