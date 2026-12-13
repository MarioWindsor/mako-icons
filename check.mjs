/* ==========================================================================
 * check.mjs: the pack's mechanical check. Run: node check.mjs
 * Fails (exit 1) on: a missing, extra or forbidden name; a forbidden element
 * or attribute; a fill outside small drawings and brand marks; a dot that is not
 * a zero-length subpath on a path of class icon-dot / icon-dot-large; an opacity
 * anywhere but the loader; transform,
 * stroke-width, style; more than 5 elements; more than 2 decimals; geometry
 * outside 2..22 on either axis (getBBox); a box drawn as rect; an svg/ file out
 * of step with glyphs.js (svg-file.mjs); console errors on the contact sheet; and (round 3) any
 * clear-space failure (clog.mjs, at the fixed line) not in CLOG_EXCEPTIONS; the contact sheet's
 * line and dots at each size not matching sizes.mjs.
 * ========================================================================== */

import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { launch } from './tools/browser.mjs';
import { svgFile } from './svg-file.mjs';
import { clogTest } from './clog.mjs';
import { SIZES } from './sizes.mjs';

var HERE = new URL('.', import.meta.url).pathname;

var EXPECTED = [
	'list', 'calendar', 'user', 'users', 'user-plus', 'bar-chart', 'file', 'house', 'sign-out', 'settings', 'briefcase', 'rupee', 'menu', 'menu-two-lines', 'menu-two-lines-short', 'menu-staggered', 'book', 'help-circle',
	'pencil', 'check', 'plus', 'x', 'x-small', 'download', 'trash', 'copy', 'undo', 'merge', 'archive', 'mail', 'whatsapp', 'search',
	'chevron-right', 'chevron-down', 'chevron-left', 'chevron-up', 'more-vertical', 'more-horizontal', 'arrow-left', 'arrow-right', 'arrow-up', 'arrow-down', 'external-link', 'grip',
	'clock', 'circle-slash', 'alert-triangle', 'info', 'lock', 'eye', 'eye-off', 'wifi', 'wifi-off', 'check-circle', 'x-circle', 'loader',
	'calendar-clock', 'repeat', 'map-pin', 'video', 'phone',
	'receipt', 'printer', 'wallet', 'bank', 'qr-code', 'credit-card', 'percent',
	'send', 'message', 'bell', 'target', 'clipboard', 'package',
	'shield', 'key', 'globe', 'smartphone', 'palette', 'building', 'sidebar-left', 'sidebar-right', 'sidebar-left-close', 'sidebar-left-open', 'sidebar-right-close', 'sidebar-right-open', 'user-circle',
	'image', 'upload', 'folder', 'paperclip', 'share', 'tag', 'pin', 'star', 'camera',
	'list-bullet', 'list-numbered', 'checklist', 'minus', 'link', 'filter', 'sort', 'history',
	'monitor', 'sun', 'moon',
	'compose', 'sparkle', 'mic', 'thumbs-up', 'thumbs-down', 'expand', 'refresh', 'sign-in'
];
var FORBIDDEN_NAMES = ['log-in', 'log-out', 'sidebar'];
var TOTAL = 115;
var ELEMENTS = ['path', 'circle', 'line', 'polyline', 'ellipse'];
var ATTRIBUTES = {
	path: ['d', 'class', 'fill', 'opacity', 'stroke'],
	circle: ['cx', 'cy', 'r', 'opacity'],
	line: ['x1', 'y1', 'x2', 'y2'],
	polyline: ['points'],
	ellipse: ['cx', 'cy', 'rx', 'ry']
};
var ELEMENT_LIMIT = 5;
var DOT_CLASSES = ['icon-dot', 'icon-dot-large'];
/* round 3: any small drawing may use a solid part; of the defaults only a brand mark may (it follows its owner's shape) */
var FILL_ALLOWED_DEFAULT = ['whatsapp'];
/* accepted clear-space exceptions: name -> reason */
var CLOG_EXCEPTIONS = {
	/* at the fixed line (0.2.0): small 16px gap 0.75px; 20px hole 0.5px; 24px hole 0.5px */
	'qr-code': 'owner\'s decision: square in square at 20 and 24, dot at 16; fails the test at the fixed line too (16: gap 0.75px, 20: hole 0.5px, 24: hole 0.5px)'
};
var OPACITY_ALLOWED = ['loader']; /* the faint track of the loader, the one opacity in the pack */

var failures = [];
function fail(name, message) {
	failures.push(name + ': ' + message);
}

/* --- Load glyphs.js --- */
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.ICON_GLYPHS = ICON_GLYPHS; this.ICON_GROUPS = ICON_GROUPS; this.ICON_GLYPHS_SMALL = ICON_GLYPHS_SMALL; this.ICON_SMALL_UP_TO = ICON_SMALL_UP_TO;', sandbox);
var glyphs = sandbox.ICON_GLYPHS;
var smallGlyphs = sandbox.ICON_GLYPHS_SMALL;
var smallUpTo = sandbox.ICON_SMALL_UP_TO;
var smallNames = Object.keys(smallGlyphs);
/* every drawing to check: the defaults, then the small drawings (same rules) */
var drawings = [];
var names = Object.keys(glyphs);

/* --- Names --- */
if (names.length !== TOTAL) {
	fail('pack', 'has ' + names.length + ' icons, expected ' + TOTAL);
}
if (EXPECTED.length !== TOTAL) {
	fail('check', 'expected list has ' + EXPECTED.length + ' names');
}
for (var i = 0; i < EXPECTED.length; i++) {
	if (!Object.prototype.hasOwnProperty.call(glyphs, EXPECTED[i])) {
		fail(EXPECTED[i], 'missing');
	}
}
for (var j = 0; j < names.length; j++) {
	if (EXPECTED.indexOf(names[j]) === -1) {
		fail(names[j], 'not in the spec list');
	}
	if (FORBIDDEN_NAMES.indexOf(names[j]) !== -1) {
		fail(names[j], 'forbidden name (use sign-in / sign-out)');
	}
}
var orderMatches = names.join(',') === EXPECTED.join(',');
if (!orderMatches) {
	fail('pack', 'icons are not in the spec group order');
}

/* --- Markup: elements, attributes, fill, decimals --- */
for (var dk = 0; dk < names.length; dk++) {
	drawings.push({ name: names[dk], label: names[dk], markup: glyphs[names[dk]], small: false });
}
for (var sk = 0; sk < smallNames.length; sk++) {
	if (!Object.prototype.hasOwnProperty.call(glyphs, smallNames[sk])) {
		fail(smallNames[sk], 'small drawing without a default drawing');
	}
	if ([16, 20].indexOf(smallUpTo[smallNames[sk]]) === -1) {
		fail(smallNames[sk], 'switch point must be 16 or 20, is ' + smallUpTo[smallNames[sk]]);
	}
	drawings.push({ name: smallNames[sk], label: smallNames[sk] + ' (small)', markup: smallGlyphs[smallNames[sk]], small: true });
}
for (var k = 0; k < drawings.length; k++) {
	var name = drawings[k].label;
	var markup = drawings[k].markup;
	var isSmall = drawings[k].small;
	var baseName = drawings[k].name;
	var tags = markup.match(/<[^>]+>/g) || [];
	var count = 0;
	for (var t = 0; t < tags.length; t++) {
		var tag = tags[t];
		if (/^<\//.test(tag)) {
			continue;
		}
		var element = tag.match(/^<([a-zA-Z]+)/)[1];
		count++;
		if (ELEMENTS.indexOf(element) === -1) {
			fail(name, 'element <' + element + '> is not allowed');
			continue;
		}
		if (!/\/>$/.test(tag)) {
			fail(name, '<' + element + '> must be self-closing (no children)');
		}
		var attributes = tag.replace(/^<[a-zA-Z]+/, '').replace(/\/?>$/, '').match(/([a-zA-Z-:]+)="([^"]*)"/g) || [];
		var values = {};
		for (var a = 0; a < attributes.length; a++) {
			var pair = attributes[a].match(/([a-zA-Z-:]+)="([^"]*)"/);
			values[pair[1]] = pair[2];
			if (ATTRIBUTES[element].indexOf(pair[1]) === -1) {
				fail(name, 'attribute ' + pair[1] + ' on <' + element + '> is not allowed');
			}
		}
		if (values.fill !== undefined) {
			if (!((isSmall || FILL_ALLOWED_DEFAULT.indexOf(baseName) !== -1) && element === 'path' && values.fill === 'currentColor')) {
				fail(name, 'fill is only allowed in small drawings and brand marks');
			}
		}
		if (values.stroke !== undefined && !(values.stroke === 'none' && values.fill === 'currentColor')) {
			fail(name, 'stroke may only be "none", on a solid part');
		}
		if (values.opacity !== undefined) {
			if (OPACITY_ALLOWED.indexOf(baseName) === -1 || !/^0?\.\d+$/.test(values.opacity)) {
				fail(name, 'opacity is only allowed on the loader, as a value below 1');
			}
		}
		if (values['class'] !== undefined) {
			if (DOT_CLASSES.indexOf(values['class']) === -1) {
				fail(name, 'class ' + values['class'] + ' is not a dot class');
			} else if (!/^(M-?[\d.]+ -?[\d.]+h0\.01)+$/.test(values.d || '')) {
				fail(name, 'a dot path must be zero-length subpaths only (M x y h0.01)');
			}
		}
		var numbers = tag.match(/-?\d*\.\d+/g) || [];
		for (var n = 0; n < numbers.length; n++) {
			if (numbers[n].split('.')[1].length > 2) {
				fail(name, 'number with more than 2 decimals: ' + numbers[n]);
			}
		}
	}
	if (/transform|stroke-width|style=/.test(markup)) {
		fail(name, 'transform, stroke-width or style found');
	}
	if (count > ELEMENT_LIMIT) {
		fail(name, count + ' elements, the limit is ' + ELEMENT_LIMIT);
	}
	if (count === 0) {
		fail(name, 'empty');
	}
}

/* --- No rect anywhere (glyphs or files) --- */
var rectCount = 0;
for (var r = 0; r < names.length; r++) {
	rectCount += (glyphs[names[r]].match(/<rect/g) || []).length;
}
for (var rs = 0; rs < smallNames.length; rs++) {
	rectCount += (smallGlyphs[smallNames[rs]].match(/<rect/g) || []).length;
}
if (rectCount) {
	fail('pack', rectCount + ' rect elements');
}

/* --- svg/ files in step with glyphs.js --- */
var files = readdirSync(HERE + 'svg').filter(function (file) { return file.endsWith('.svg'); });
if (files.length !== TOTAL) {
	fail('svg', files.length + ' files, expected ' + TOTAL);
}
var smallFiles = readdirSync(HERE + 'svg/small').filter(function (file) { return file.endsWith('.svg'); });
if (smallFiles.length !== smallNames.length) {
	fail('svg/small', smallFiles.length + ' files, expected ' + smallNames.length);
}
for (var sf = 0; sf < smallNames.length; sf++) {
	var smallFile = '';
	try {
		smallFile = readFileSync(HERE + 'svg/small/' + smallNames[sf] + '.svg', 'utf8');
	} catch (error) {
		fail(smallNames[sf], 'svg/small file missing');
		continue;
	}
	if (smallFile !== svgFile(smallGlyphs[smallNames[sf]])) {
		fail(smallNames[sf], 'svg/small file differs from glyphs.js (run node make-svg.mjs)');
	}
}
for (var f = 0; f < names.length; f++) {
	var file = '';
	try {
		file = readFileSync(HERE + 'svg/' + names[f] + '.svg', 'utf8');
	} catch (error) {
		fail(names[f], 'svg file missing');
		continue;
	}
	if (file !== svgFile(glyphs[names[f]])) {
		fail(names[f], 'svg file differs from glyphs.js (run node make-svg.mjs)');
	}
}

/* --- Geometry: getBBox of every element in a headless page, and the contact sheet's console --- */
var browser = await launch();
var context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
var page = await context.newPage();
var errors = [];
page.on('console', function (m) { if (m.type() === 'error') { errors.push(m.text()); } });
page.on('pageerror', function (e) { errors.push(String(e)); });
await page.goto(pathToFileURL(HERE + 'index.html').href);
await page.getByRole('button', { name: 'Grid', exact: true }).click();
await page.getByRole('button', { name: 'Dark', exact: true }).click();
await page.getByRole('button', { name: 'Sizes', exact: true }).click();
var renderedCount = await page.$$eval('.pack-sizes svg.icon', function (nodes) { return nodes.length; });
if (renderedCount !== TOTAL * SIZES.length) {
	fail('sheet', renderedCount + ' icons in the sizes view, expected ' + (TOTAL * SIZES.length));
}
/* the sheet's line at each size is the fixed line (sizes.mjs), and a dot is 1.8 / 2.4 x the line */
var dotWidths = [];
for (var sz = 0; sz < SIZES.length; sz++) {
	var entry = SIZES[sz];
	var widths = await page.evaluate(function (size) {
		var line = document.querySelector('.pack-sizes svg.icon[data-size="' + size + '"] path:not([class])');
		var small = document.querySelector('.pack-sizes svg.icon[data-size="' + size + '"] .icon-dot');
		var large = document.querySelector('.pack-sizes svg.icon[data-size="' + size + '"] .icon-dot-large');
		return [parseFloat(getComputedStyle(line).strokeWidth), parseFloat(getComputedStyle(small).strokeWidth), parseFloat(getComputedStyle(large).strokeWidth)];
	}, entry.size);
	dotWidths.push(entry.size + ': ' + widths.join(' / '));
	if (Math.abs(widths[0] - entry.line) > 0.01 || Math.abs(widths[1] - entry.line * 1.8) > 0.01 || Math.abs(widths[2] - entry.line * 2.4) > 0.01) {
		fail('sheet', 'at ' + entry.size + ' the line / dots are ' + widths.join(' / ') + ' on the grid, expected ' + entry.line + ' / ' + entry.line * 1.8 + ' / ' + entry.line * 2.4);
	}
}
var boxes = await page.evaluate(function (input) {
	var out = [];
	var holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	holder.setAttribute('viewBox', '0 0 24 24');
	holder.setAttribute('width', '240');
	holder.setAttribute('height', '240');
	document.body.appendChild(holder);
	for (var i = 0; i < input.length; i++) {
		holder.innerHTML = input[i].markup;
		var children = holder.children;
		for (var c = 0; c < children.length; c++) {
			var box = children[c].getBBox();
			out.push({ name: input[i].name, element: children[c].tagName, x0: box.x, y0: box.y, x1: box.x + box.width, y1: box.y + box.height });
		}
	}
	holder.remove();
	return out;
}, drawings.map(function (item) { return { name: item.label, markup: item.markup }; }));
var EPSILON = 0.005;
for (var b = 0; b < boxes.length; b++) {
	var box = boxes[b];
	if (box.x0 < 2 - EPSILON || box.y0 < 2 - EPSILON || box.x1 > 22 + EPSILON || box.y1 > 22 + EPSILON) {
		fail(box.name, '<' + box.element + '> geometry ' + [box.x0, box.y0, box.x1, box.y1].map(function (v) { return v.toFixed(2); }).join(', ') + ' leaves 2..22');
	}
}
/* --- Clear space (clog.mjs): every size and line, with the drawing used at that size --- */
var clogPage = await context.newPage();
var clogResults = await clogTest(clogPage, glyphs, smallGlyphs, smallUpTo);
var clogFailures = 0;
for (var cf = 0; cf < clogResults.length; cf++) {
	var c = clogResults[cf];
	if (CLOG_EXCEPTIONS[c.name]) {
		continue;
	}
	clogFailures++;
	fail(c.name + (c.small ? ' (small)' : ''), 'clear space: ' + c.what + ' ' + c.px + 'px at ' + c.size + 'px, line ' + c.line + 'px (needs 1px)');
}
await browser.close();
if (errors.length) {
	fail('sheet', errors.length + ' console errors: ' + errors.slice(0, 3).join(' / '));
}

/* --- Result --- */
console.log('icons:', names.length, '| small drawings:', smallNames.length, '| svg files:', files.length, '+', smallFiles.length, 'small', '| elements measured:', boxes.length, '| rect:', rectCount, '| sheet line / dots on the grid:', dotWidths.join(', '), '| clear-space failures:', clogFailures, '| sheet console errors:', errors.length);
if (failures.length) {
	console.log('FAIL (' + failures.length + ')');
	for (var p = 0; p < failures.length; p++) {
		console.log('  ' + failures[p]);
	}
	process.exit(1);
}
console.log('PASS');
