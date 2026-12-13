/* ==========================================================================
 * review-phone.mjs: review pictures for a phone screen (13 Dec 2026), into shots/. Now round 3.
 * Adapted from an earlier phone-review script. Pages are 360 CSS px wide at 4x and never taller than
 * 2000 CSS px (8000 px), so a long list is split over several pages.
 * Line 1.36px (the app's line on a phone) for the true-size columns, 3 x that for the enlargements:
 * "x3" is the 24px icon under a magnifying glass (line and dots scaled too), not the icon used at 72px.
 *   phone-round3-changed-N.png      every icon changed in round 3; rejected candidates under the chosen one;
 *                                   for each small drawing, default and small at their switch point, and both
 *                                   enlarged; under every row a PIXEL-TRUE strip: the drawing used at 16 / 20 / 24,
 *                                   screenshot at 3x and shown 5x nearest-neighbour (what a phone draws)
 *   phone-round3-clog-table.png     the clear-space test's failures before round 3 and after
 * (round 2's pictures phone-round2-* are kept as they were.)
 * Run: node review-phone.mjs
 * ========================================================================== */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { launch } from './tools/browser.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var OUT = HERE + 'shots/';
var WORK = HERE + 'shots/phone-pages/';
mkdirSync(WORK, { recursive: true });

function load(file, names) {
	var sandbox = {};
	vm.runInNewContext(readFileSync(HERE + file, 'utf8') + '\n' + names.map(function (n) { return 'this.' + n + ' = ' + n + ';'; }).join(''), sandbox);
	return sandbox;
}
var now = load('glyphs.js', ['ICON_GLYPHS', 'ICON_GROUPS', 'ICON_GLYPHS_SMALL', 'ICON_SMALL_UP_TO']);
var GLYPHS = now.ICON_GLYPHS;
var GROUPS = now.ICON_GROUPS;
var SMALL = now.ICON_GLYPHS_SMALL;
var UP_TO = now.ICON_SMALL_UP_TO;
var BEFORE = load('history/glyphs-round2.js', ['ICON_GLYPHS']).ICON_GLYPHS;
var CANDIDATES = load('candidates.js', ['ICON_CANDIDATES']).ICON_CANDIDATES;

var LINE = 1.36;
var BIG = LINE * 3;
var MAX_HEIGHT = 2000;

/* the icons changed in round 3: the owner's three, then every clear-space fix */
var CHANGED = ['whatsapp', 'phone', 'qr-code', 'palette', 'user', 'users', 'user-plus', 'file', 'help-circle', 'info',
	'alert-triangle', 'pencil', 'merge', 'grip', 'wifi', 'wifi-off', 'eye-off', 'calendar-clock', 'bank', 'bell', 'image', 'sun',
	'sparkle', 'history', 'refresh', 'list'];
var NOTES = {
	'whatsapp': 'brand mark in its owner\'s shape: solid receiver at every size',
	'phone': 'round 1\'s receiver (pads and a thinner neck)',
	'qr-code': 'finders with a line-sized centre dot; solid finders at 16',
	'palette': 'wells moved in; 4 wells, 3 at 16',
	'user': 'shoulders lower: head gap 3.75',
	'users': 'heads and shoulders spaced',
	'user-plus': 'plus arm 3, moved clear of the head',
	'file': 'fold 7 (was 6)',
	'help-circle': 'at 16: dot 4.5 from the hook, clear of the ring',
	'info': 'at 16: dot 4.5 from the stem',
	'alert-triangle': 'at 16: dot 4.5 from the stem',
	'pencil': 'at 16: no line across the tip',
	'merge': 'the branches meet without a corner (they touched by a hair)',
	'grip': 'at 16: line-sized dots',
	'wifi': 'moved up 0.5: ink centred (5.5 to 18.7)',
	'wifi-off': 'the whole wifi, nothing removed, the slash across',
	'eye-off': 'the whole eye with its pupil, the slash across; no pupil at 16',
	'calendar-clock': 'the badge hands reach the rim (12 and 4)',
	'bank': 'columns 4.5 long, clear of roof and base',
	'bell': 'clapper back to a 3.75 gap',
	'image': 'at 16: the sun a dot, clear of frame and hills',
	'sun': 'circle r 3.5, rays 7.25 to 9.75',
	'sparkle': 'the small star is a plus',
	'history': 'head at 48 degrees, hands 0.7: clear of each other',
	'refresh': 'head at 48 degrees (shared with history)',
	'list': 'at 16: solid tiny squares'
};
var PIXEL = {}; /* name or name|label -> data URL of the pixel-true strip */

function svg(markup, size, line) {
	return '<svg class="icon" style="width:' + size + 'px;height:' + size + 'px;--icon-stroke:' + line + 'px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + markup + '</svg>';
}

var STYLE = '<meta charset="utf-8"><meta name="viewport" content="width=360"><style>' +
	'body{margin:0;padding:16px 12px 24px;width:336px;font:14px/1.4 system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--ink)}' +
	'body.light{--bg:#fff;--ink:#1a1a1a;--muted:#6b6b6b;--line:#e3e3e3;--panel:#f5f5f5;--pick:#e6f4ea;--pick-ink:#1e6b34}body.dark{--bg:#141012;--ink:#f2eef0;--muted:#a59da1;--line:#3a3236;--panel:#211b1e;--pick:#1d3324;--pick-ink:#8fd6a3}' +
	'h1{font-size:20px;font-weight:600;margin:0 0 4px}p{margin:0 0 12px;color:var(--muted);font-size:12px}h2{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:20px 0 8px}' +
	'.icon *{vector-effect:non-scaling-stroke;stroke-width:var(--icon-stroke)}.icon .icon-dot{stroke-width:calc(var(--icon-stroke)*1.8)}.icon .icon-dot-large{stroke-width:calc(var(--icon-stroke)*2.4)}.icon{display:block;flex:none}' +
	'.head,.row{display:grid;grid-template-columns:1fr 40px 40px 88px;align-items:center;gap:8px}.head{font-size:11px;color:var(--muted);text-align:center;padding-bottom:4px;border-bottom:1px solid var(--line)}.head span:first-child{text-align:left}' +
	'.row{padding:8px 0;border-bottom:1px solid var(--line)}.row .name{font-size:13px}.row .note{display:block;font-size:11px;color:var(--muted)}.row.is-chosen .name{font-weight:600}.row .chosen{display:inline-block;font-size:10px;font-weight:700;color:var(--pick-ink);background:var(--pick);border-radius:4px;padding:0 4px;margin-left:4px}' +
	'.row.is-option{background:var(--panel)}.cell{display:grid;place-items:center}.big{background:var(--panel);border-radius:8px;height:88px}.row.is-option .big{background:var(--bg)}' +
	'.pair{display:grid;grid-template-columns:1fr 40px 40px 48px 48px;gap:6px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.pair .lbl{font-size:10px;color:var(--muted);text-align:center}.pair .big{height:56px}' +
	'.px{display:flex;align-items:center;gap:8px;padding:0 0 8px;border-bottom:1px solid var(--line)}.px span{font-size:10px;color:var(--muted);width:56px;line-height:1.2}.px img{image-rendering:pixelated;image-rendering:crisp-edges}.row.has-px{border-bottom:0}' +
	'.clog{width:100%;border-collapse:collapse;font-size:11px}.clog td,.clog th{padding:2px 4px;border-bottom:1px solid var(--line);text-align:left}.clog th{color:var(--muted);font-weight:600}' +
	'.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px 4px}.grid div{display:grid;justify-items:center;gap:6px;font-size:10px;color:var(--muted);text-align:center;line-height:1.2}.grid .icon{color:var(--ink)}' +
	'</style>';

/* --- blocks: each is one piece of html that is never split across pages --- */
function changedBlocks() {
	var blocks = [];
	for (var i = 0; i < CHANGED.length; i++) {
		var name = CHANGED[i];
		var options = CANDIDATES[name] || [];
		var chosenLabel = '';
		for (var c = 0; c < options.length; c++) {
			if (options[c].chosen) {
				chosenLabel = options[c].label;
			}
		}
		var html = '<div class="row is-chosen has-px"><span class="name">' + name + (options.length > 1 ? '<span class="chosen">chosen' + (chosenLabel ? ': ' + chosenLabel : '') + '</span>' : '') +
			'<span class="note">' + (NOTES[name] || (SMALL[name] ? 'small drawing at 16 only' : '')) + '</span></span>' +
			'<span class="cell">' + (BEFORE[name] ? svg(BEFORE[name], 20, LINE) : '<span class="note">new</span>') + '</span>' +
			'<span class="cell">' + svg(GLYPHS[name], 20, LINE) + '</span><span class="cell big">' + svg(GLYPHS[name], 72, BIG) + '</span></div>' + pixelRow(name, 'used at 16 / 20 / 24, pixel-true');
		for (var o = 0; o < options.length; o++) {
			if (!options[o].chosen) {
				html += '<div class="row is-option has-px"><span class="name">' + name + '<span class="note">option ' + options[o].label + ', not used</span></span><span class="cell"></span>' +
					'<span class="cell">' + svg(options[o].markup, 20, LINE) + '</span><span class="cell big">' + svg(options[o].markup, 72, BIG) + '</span></div>' + pixelRow(name + '|' + options[o].label, 'pixel-true');
			}
		}
		if (SMALL[name]) {
			var at = UP_TO[name] || 16;
			html += '<div class="pair"><span class="lbl" style="text-align:left">small drawing used up to ' + at + ': default, then small, at ' + at + '</span>' +
				'<span class="cell">' + svg(GLYPHS[name], at, LINE) + '</span><span class="cell">' + svg(SMALL[name], at, LINE) + '</span>' +
				'<span class="cell big">' + svg(GLYPHS[name], at * 3, BIG) + '</span><span class="cell big">' + svg(SMALL[name], at * 3, BIG) + '</span></div>';
		}
		blocks.push(html);
	}
	return blocks;
}
function packBlocks() {
	var blocks = [];
	for (var g = 0; g < GROUPS.length; g++) {
		var names = GROUPS[g].names;
		/* a group is split into runs of 3 rows (9 icons) so a page can break inside a long group */
		for (var start = 0; start < names.length; start += 9) {
			var html = start === 0 ? '<h2>' + GROUPS[g].title + ' ' + names.length + '</h2>' : '<h2>' + GROUPS[g].title + ', continued</h2>';
			html += '<div class="grid">';
			for (var n = start; n < Math.min(start + 9, names.length); n++) {
				html += '<div>' + svg(GLYPHS[names[n]], 24, LINE) + names[n] + (SMALL[names[n]] ? ' · small at 16' : '') + '</div>';
			}
			blocks.push(html + '</div>');
		}
	}
	return blocks;
}

function pixelRow(key, label) {
	if (!PIXEL[key]) {
		return '';
	}
	return '<div class="px"><span>' + label + '</span><img alt="" src="' + PIXEL[key].src + '" style="width:' + PIXEL[key].width + 'px;height:' + PIXEL[key].height + 'px"></div>';
}
function used(name, size) {
	if (SMALL[name] && size <= (UP_TO[name] || 16)) {
		return SMALL[name];
	}
	return GLYPHS[name];
}

/* --- pages: measure every block once, then fill pages up to MAX_HEIGHT --- */
var browser = await launch();
var errors = 0;
async function measure(theme, intro, blocks) {
	var context = await browser.newContext({ viewport: { width: 360, height: 700 }, deviceScaleFactor: 1 });
	var page = await context.newPage();
	var html = '<!doctype html>' + STYLE + '<body class="' + theme + '"><div id="intro">' + intro + '</div>';
	for (var i = 0; i < blocks.length; i++) {
		html += '<div class="block" style="display:flow-root">' + blocks[i] + '</div>';
	}
	await page.setContent(html + '</body>');
	var sizes = await page.evaluate(function () {
		var list = [document.getElementById('intro').getBoundingClientRect().height];
		var nodes = document.querySelectorAll('.block');
		for (var i = 0; i < nodes.length; i++) { list.push(nodes[i].getBoundingClientRect().height); }
		return list;
	});
	await context.close();
	return sizes;
}
async function shootPages(prefix, theme, title, lead, head, blocks) {
	var probeIntro = '<h1>' + title + ', 1 of 9</h1><p>' + lead + '</p>' + head;
	var sizes = await measure(theme, probeIntro, blocks);
	var introHeight = sizes[0];
	var pages = [];
	var current = [];
	var height = 16 + 24 + introHeight;
	for (var i = 0; i < blocks.length; i++) {
		var h = sizes[i + 1];
		if (current.length && height + h > MAX_HEIGHT - 8) {
			pages.push(current);
			current = [];
			height = 16 + 24 + introHeight;
		}
		current.push(blocks[i]);
		height += h;
	}
	if (current.length) {
		pages.push(current);
	}
	var tallest = 0;
	for (var p = 0; p < pages.length; p++) {
		var html = '<!doctype html>' + STYLE + '<body class="' + theme + '"><h1>' + title + ', ' + (p + 1) + ' of ' + pages.length + '</h1><p>' + lead + '</p>' + head;
		for (var b = 0; b < pages[p].length; b++) {
			html += '<div style="display:flow-root">' + pages[p][b] + '</div>';
		}
		var name = prefix + '-' + (p + 1);
		var file = WORK + name + '.html';
		writeFileSync(file, html + '</body>');
		var context = await browser.newContext({ viewport: { width: 360, height: 700 }, deviceScaleFactor: 4 });
		var page = await context.newPage();
		page.on('pageerror', function () { errors++; });
		await page.goto(pathToFileURL(file).href);
		await page.waitForTimeout(200);
		var docHeight = await page.evaluate(function () { return document.documentElement.scrollHeight; });
		tallest = Math.max(tallest, docHeight);
		await page.screenshot({ path: OUT + name + '.png', fullPage: true });
		await context.close();
	}
	console.log(prefix + ':', pages.length, 'pages, tallest', tallest, 'CSS px');
	return pages.length;
}

/* --- pixel-true strips: the used drawing at 16 / 20 / 24, a 3x screenshot shown 5x nearest-neighbour --- */
async function pixelStrips() {
	var context = await browser.newContext({ viewport: { width: 200, height: 60 }, deviceScaleFactor: 3 });
	var page = await context.newPage();
	var css = '<style>body{margin:0;background:#fff;color:#1a1a1a}.icon *{vector-effect:non-scaling-stroke;stroke-width:var(--icon-stroke)}.icon .icon-dot{stroke-width:calc(var(--icon-stroke)*1.8)}.icon .icon-dot-large{stroke-width:calc(var(--icon-stroke)*2.4)}.icon{display:block}</style>';
	var jobs = [];
	for (var i = 0; i < CHANGED.length; i++) {
		jobs.push([CHANGED[i], [used(CHANGED[i], 16), used(CHANGED[i], 20), used(CHANGED[i], 24)]]);
		var options = CANDIDATES[CHANGED[i]] || [];
		for (var o = 0; o < options.length; o++) {
			if (!options[o].chosen) {
				jobs.push([CHANGED[i] + '|' + options[o].label, [options[o].markup, options[o].markup, options[o].markup]]);
			}
		}
	}
	for (var j = 0; j < jobs.length; j++) {
		var m = jobs[j][1];
		await page.setContent('<!doctype html>' + css + '<div id="s" style="display:inline-flex;gap:6px;align-items:center;padding:3px">' + svg(m[0], 16, LINE) + svg(m[1], 20, LINE) + svg(m[2], 24, LINE) + '</div>');
		var box = await page.locator('#s').boundingBox();
		var buffer = await page.locator('#s').screenshot();
		/* 3 screenshot pixels per CSS px; shown at 5 device pixels each on a 4x page = 1.25 CSS px each */
		PIXEL[jobs[j][0]] = { src: 'data:image/png;base64,' + buffer.toString('base64'), width: Math.round(box.width * 3 * 1.25), height: Math.round(box.height * 3 * 1.25) };
	}
	await context.close();
}
function clogBlocks() {
	var before = JSON.parse(readFileSync(HERE + 'shots/clog-round2.json', 'utf8'));
	var after = JSON.parse(readFileSync(HERE + 'shots/clog-round3.json', 'utf8'));
	var html = '<h2>After round 3: ' + after.length + ' failures</h2>';
	if (after.length) {
		html += clogTable(after);
	}
	return [html, '<h2>Before round 3 (round 2): ' + before.length + ' failures</h2>' + clogTable(before)];
}
function clogTable(rows) {
	var html = '<table class="clog"><tr><th>icon</th><th>size</th><th>line</th><th>what</th><th>clear px</th></tr>';
	for (var i = 0; i < rows.length; i++) {
		html += '<tr><td>' + rows[i].name + (rows[i].small ? ' (small)' : '') + '</td><td>' + rows[i].size + '</td><td>' + rows[i].line + '</td><td>' + rows[i].what + '</td><td>' + rows[i].px + '</td></tr>';
	}
	return html + '</table>';
}

/* clear old round 3 phone pictures first, so page counts never leave stale files */
var old = readdirSync(OUT);
for (var k = 0; k < old.length; k++) {
	if (/^phone-round3-/.test(old[k])) {
		unlinkSync(OUT + old[k]);
	}
}
await pixelStrips();
var HEAD = '<div class="head"><span>Icon</span><span>Round 2</span><span>Now</span><span>Now x3</span></div>';
await shootPages('phone-round3-changed', 'light', 'Round 3: changed icons', 'Line 1.36px. Round 2 and Now at 20px. x3 is the 24px icon magnified. Under each row: the drawing used at 16 / 20 / 24, pixel-true (3x screenshot, 5x nearest). Grey rows = options not used.', HEAD, changedBlocks());
await shootPages('phone-round3-clog-table', 'light', 'Clear-space test', 'Each icon at 16, 20, 24 with a 1.19 and a 1.36 line, the drawing used at that size. A hole or a gap between parts must stay 1 CSS px clear.', '', clogBlocks());
await browser.close();
console.log('page errors:', errors);
