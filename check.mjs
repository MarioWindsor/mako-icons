/* ==========================================================================
 * check.mjs: the pack's mechanical check (0.3.0, 16 Dec 2026; docs/icon-spec.md).
 *
 *   node check.mjs                    the whole pack: glyphs.js, svg/, every drawing
 *   node check.mjs --file a           one section file, read fresh from draw/a.mjs (no draw.mjs needed)
 *   node check.mjs --only bell,house  some icons, read fresh from draw/
 *
 * Every drawing an icon has (medium, and its own small and large):
 *   - elements path, circle, line, polyline, ellipse only, self-closing; no rect, transform, group,
 *     mask, style or stroke-width; at most 5 elements in small and medium, 7 in large
 *   - solids: fill="currentColor" (on path, circle, ellipse), with the normal stroke or stroke="none";
 *     fill-rule="evenodd" only on a solid (a mark cut out of it)
 *   - dots: a path of class icon-dot / icon-dot-large made only of zero-length subpaths (M x y h0.01)
 *   - opacity only on the loader's track; numbers with at most 2 decimals
 *   - geometry (getBBox) inside 2..22; the ink of a stroke="none" solid may reach the ink edge
 *     (2 - half the thinnest line the drawing is drawn with .. 22 + that)
 *   - clear space (clog.mjs), each file set at its real line with the drawing that serves there:
 *     small at 16px (1.65, 1px), medium at 20px (1.63, 1px), medium-light at 24px (1.32, 1px),
 *     large at 40px (1.32, 1.5px); failures not in CLEAR_SPACE_EXCEPTIONS fail
 * The whole pack also: 115 names in ICON_GROUPS order, none forbidden; the svg/ copies (four sets:
 * small/, medium, medium-light/, large/) in step with glyphs.js (make-svg.mjs); whatsapp exactly its 0.2.0 markup, with no own small or large drawing.
 * ========================================================================== */

import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { launch } from './tools/browser.mjs';
import { svgFile, markupFor } from './svg-file.mjs';
import { clogTest } from './clog.mjs';
import { LINES, FILE_SETS } from './sizes.mjs';
import { loadSections, allNames, pickNames } from './draw/sections.mjs';

var HERE = new URL('.', import.meta.url).pathname;

var TOTAL = 115;
var FORBIDDEN_NAMES = ['log-in', 'log-out', 'sidebar'];
var ELEMENTS = ['path', 'circle', 'line', 'polyline', 'ellipse'];
var ATTRIBUTES = {
	path: ['d', 'class', 'fill', 'fill-rule', 'opacity', 'stroke'],
	circle: ['cx', 'cy', 'r', 'opacity', 'fill', 'stroke'],
	line: ['x1', 'y1', 'x2', 'y2'],
	polyline: ['points'],
	ellipse: ['cx', 'cy', 'rx', 'ry', 'fill', 'stroke']
};
var ELEMENT_LIMIT = { small: 5, medium: 5, large: 7 };
var DOT_CLASSES = ['icon-dot', 'icon-dot-large'];
var OPACITY_ALLOWED = ['loader']; /* the faint track of the loader, the one opacity in the pack */
var BRAND = 'whatsapp'; /* follows its owner's shape: the 0.2.0 markup, all three drawings */

/*
 * The written exceptions to the clear-space test, short on purpose: name -> reason.
 * The eye wins where it and a number disagree (spec, section 8), and the reason is written here.
 */
var CLEAR_SPACE_EXCEPTIONS = {
	/* key: "name" (every file set) or "name set" */
	'qr-code small': 'the owner\'s decision: a dot in each finder at small; the dot sits closer to the finder ring than 1px at 16px by design'
};

var failures = [];
function fail(name, message) {
	failures.push(name + ': ' + message);
}

/* --- What to check --- */
var argv = process.argv.slice(2);
var loaded = await loadSections();
var picked = pickNames(argv, loaded.icons);
var whole = picked === null;
var icons = {};
var names = [];
if (whole) {
	/* the whole pack: glyphs.js as written by draw.mjs, and the section files must agree with it */
	var sandbox = {};
	vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = ICON_GLYPHS_SMALL; this.L = ICON_GLYPHS_LARGE; this.R = ICON_GROUPS;', sandbox);
	names = Object.keys(sandbox.G);
	for (var i = 0; i < names.length; i++) {
		icons[names[i]] = { medium: sandbox.G[names[i]], small: sandbox.S[names[i]] || null, large: sandbox.L[names[i]] || null };
		var fresh = loaded.icons[names[i]];
		if (fresh && (fresh.medium !== icons[names[i]].medium || fresh.small !== icons[names[i]].small || fresh.large !== icons[names[i]].large)) {
			fail(names[i], 'glyphs.js differs from draw/' + fresh.section + '.mjs (run node draw.mjs)');
		}
	}
	for (var lp = 0; lp < loaded.problems.length; lp++) {
		fail('draw', loaded.problems[lp]);
	}
	var expected = allNames();
	if (names.length !== TOTAL) {
		fail('pack', 'has ' + names.length + ' icons, expected ' + TOTAL);
	}
	if (names.join(',') !== expected.join(',')) {
		fail('pack', 'glyphs.js is not in ICON_GROUPS order, or names differ');
	}
	for (var fn = 0; fn < names.length; fn++) {
		if (FORBIDDEN_NAMES.indexOf(names[fn]) !== -1) {
			fail(names[fn], 'forbidden name (use sign-in / sign-out)');
		}
	}
} else {
	names = picked;
	for (var p = 0; p < picked.length; p++) {
		icons[picked[p]] = loaded.icons[picked[p]];
	}
}

/* the brand mark: exactly its 0.2.0 markup */
if (icons[BRAND]) {
	var old = {};
	vm.runInNewContext(readFileSync(HERE + 'history/0.2.0/glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS;', old);
	if (icons[BRAND].medium !== old.G[BRAND] || icons[BRAND].small || icons[BRAND].large) {
		fail(BRAND, 'the brand mark must be its 0.2.0 markup, with no own small or large drawing');
	}
}

/* every drawing to check */
var drawings = [];
for (var d = 0; d < names.length; d++) {
	var icon = icons[names[d]];
	/* one entry per file set; own: the icon's own drawing (its markup rules are checked once, there) */
	drawings.push({ name: names[d], drawing: 'medium', set: 'medium', markup: icon.medium, own: true });
	drawings.push({ name: names[d], drawing: 'small', set: 'small', markup: icon.small || icon.medium, own: !!icon.small });
	drawings.push({ name: names[d], drawing: 'medium', set: 'medium-light', markup: icon.medium, own: false });
	drawings.push({ name: names[d], drawing: 'large', set: 'large', markup: icon.large || icon.medium, own: !!icon.large });
}
function label(item) {
	var serving = !item.own && item.drawing !== 'medium';
	return item.name + ' (' + item.set + (serving ? ', medium serving' : '') + ')';
}
/* the thinnest line a drawing is drawn with: a stroke="none" solid may reach half of it past 2..22 */
function thinnestLine(drawing) {
	var thinnest = Infinity;
	for (var i = 0; i < FILE_SETS.length; i++) {
		if (FILE_SETS[i].drawing === drawing) {
			thinnest = Math.min(thinnest, LINES[FILE_SETS[i].name]);
		}
	}
	return thinnest;
}

/* --- Markup rules (each own drawing; the medium serving is checked as the medium) --- */
var solidElements = [];
for (var k = 0; k < drawings.length; k++) {
	var item = drawings[k];
	if (!item.own) {
		continue;
	}
	var name = label(item);
	var tags = item.markup.match(/<[^>]+>/g) || [];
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
		if (values.fill !== undefined && values.fill !== 'currentColor') {
			fail(name, 'a solid is fill="currentColor", not ' + values.fill);
		}
		if (values.stroke !== undefined && !(values.stroke === 'none' && values.fill === 'currentColor')) {
			fail(name, 'stroke may only be "none", on a solid');
		}
		if (values['fill-rule'] !== undefined && !(values['fill-rule'] === 'evenodd' && values.fill === 'currentColor')) {
			fail(name, 'fill-rule may only be "evenodd", on a solid');
		}
		if (values.fill !== undefined && values['class'] !== undefined) {
			fail(name, 'a dot is a stroke, not a solid');
		}
		if (values.opacity !== undefined) {
			if (OPACITY_ALLOWED.indexOf(item.name) === -1 || !/^0?\.\d+$/.test(values.opacity)) {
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
	if (/transform|stroke-width|style=|<rect|<g[ >]|<mask/.test(item.markup)) {
		fail(name, 'rect, transform, group, mask, style or stroke-width found');
	}
	if (count > ELEMENT_LIMIT[item.drawing]) {
		fail(name, count + ' elements, the limit is ' + ELEMENT_LIMIT[item.drawing]);
	}
	if (count === 0) {
		fail(name, 'empty');
	}
}

/* --- svg/ copies in step with glyphs.js (the whole pack only) --- */
var fileCount = 0;
if (whole) {
	var folders = [];
	for (var fs = 0; fs < FILE_SETS.length; fs++) {
		folders.push([FILE_SETS[fs].folder, FILE_SETS[fs].name]);
	}
	for (var fo = 0; fo < folders.length; fo++) {
		var listed = readdirSync(HERE + 'svg/' + folders[fo][0]).filter(function (file) { return file.endsWith('.svg'); });
		if (listed.length !== names.length) {
			fail('svg/' + folders[fo][0], listed.length + ' files, expected ' + names.length);
		}
		for (var f = 0; f < names.length; f++) {
			var file = '';
			try {
				file = readFileSync(HERE + 'svg/' + folders[fo][0] + names[f] + '.svg', 'utf8');
			} catch (error) {
				fail(names[f], 'svg/' + folders[fo][0] + ' file missing');
				continue;
			}
			fileCount++;
			var set = folders[fo][1];
			if (file !== svgFile(markupFor(set, icons[names[f]].medium, icons[names[f]].small, icons[names[f]].large), set) + '\n') {
				fail(names[f], 'svg/' + folders[fo][0] + ' file differs from glyphs.js (run node make-svg.mjs)');
			}
		}
	}
}

/* --- Geometry: getBBox of every element, in a headless page --- */
var browser = await launch();
var context = await browser.newContext({ viewport: { width: 400, height: 400 } });
var page = await context.newPage();
var own = drawings.filter(function (item) { return item.own; });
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
			out.push({ name: input[i].name, drawing: input[i].drawing, element: children[c].tagName, exact: children[c].getAttribute('stroke') === 'none', x0: box.x, y0: box.y, x1: box.x + box.width, y1: box.y + box.height });
		}
	}
	holder.remove();
	return out;
}, own.map(function (item) { return { name: label(item), drawing: item.drawing, markup: item.markup }; }));
var EPSILON = 0.005;
for (var b = 0; b < boxes.length; b++) {
	var box = boxes[b];
	var reach = box.exact ? thinnestLine(box.drawing) / 2 : 0;
	if (box.x0 < 2 - reach - EPSILON || box.y0 < 2 - reach - EPSILON || box.x1 > 22 + reach + EPSILON || box.y1 > 22 + reach + EPSILON) {
		fail(box.name, '<' + box.element + '> geometry ' + [box.x0, box.y0, box.x1, box.y1].map(function (v) { return v.toFixed(2); }).join(', ') + ' leaves 2..22' + (box.exact ? ' (ink edge)' : ''));
	}
}

/* --- Clear space (clog.mjs): every file set, with the drawing that serves there, at its test size and real line --- */
var clogPage = await context.newPage();
var clogResults = await clogTest(clogPage, drawings);
var clogFailures = 0;
var excused = 0;
for (var cf = 0; cf < clogResults.length; cf++) {
	var c = clogResults[cf];
	if (CLEAR_SPACE_EXCEPTIONS[c.name] || CLEAR_SPACE_EXCEPTIONS[c.name + ' ' + c.set]) {
		excused++;
		continue;
	}
	clogFailures++;
	fail(label(c), 'clear space: ' + c.what + ' ' + c.px + 'px at ' + c.icon + 'px, line ' + c.linePx + 'px (needs ' + c.min + 'px)');
}
await browser.close();

/* --- Result --- */
console.log((whole ? 'whole pack' : 'picked') + ': icons ' + names.length + ' | own small ' + drawings.filter(function (x) { return x.drawing === 'small' && x.own; }).length + ' | own large ' + drawings.filter(function (x) { return x.drawing === 'large' && x.own; }).length + (whole ? ' | svg files ' + fileCount : '') + ' | elements measured ' + boxes.length + ' | clear-space failures ' + clogFailures + (excused ? ' (+' + excused + ' written exceptions)' : ''));
if (failures.length) {
	console.log('FAIL (' + failures.length + ')');
	for (var fl = 0; fl < failures.length; fl++) {
		console.log('  ' + failures[fl]);
	}
	process.exit(1);
}
console.log('PASS');
