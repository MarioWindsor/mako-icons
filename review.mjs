/* ==========================================================================
 * review.mjs: the review pictures of the redraw round (13 Dec 2026), into shots/.
 * Light theme, line 1.25 unless a picture says otherwise, 2x, at most 1400 CSS px wide.
 *   redraw-before-after.png  every redrawn icon: before (24, 96), each candidate / after (16 20 24 48 96)
 *   redraw-dots.png          every icon with a dot at 16 / 20 / 24, lines 1 / 1.25 / 1.5
 *   redraw-plus-minus-x.png  minus, plus, x at 24 and 96, and plus over x at 96
 *   redraw-new.png           the four menus and six sidebar icons, beside a 14px label
 *   pack-all-114.png / pack-all-114-dark.png   the whole pack at 24
 * Run: node review.mjs   (after node draw.mjs)
 * ========================================================================== */

import { readFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';
import { launch } from './tools/browser.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var OUT = HERE + 'shots/';
mkdirSync(OUT, { recursive: true });

function load(file, names) {
	var sandbox = {};
	vm.runInNewContext(readFileSync(HERE + file, 'utf8') + '\n' + names.map(function (n) { return 'this.' + n + ' = ' + n + ';'; }).join(''), sandbox);
	return sandbox;
}
var now = load('glyphs.js', ['ICON_GLYPHS', 'ICON_GROUPS']);
var GLYPHS = now.ICON_GLYPHS;
var GROUPS = now.ICON_GROUPS;
var BEFORE = load('history/glyphs-before.js', ['ICON_GLYPHS']).ICON_GLYPHS;
var CANDIDATES = load('candidates.js', ['ICON_CANDIDATES']).ICON_CANDIDATES;
var CSS = readFileSync(HERE + 'pack.css', 'utf8');

/* the icons this round redrew, in the brief's order; before = the name in glyphs-before.js */
var REDRAWN = [
	['refresh'], ['history'], ['key'], ['qr-code'], ['palette'], ['whatsapp'], ['mail'],
	['plus'], ['minus'], ['x'], ['x-small'], ['x-circle'], ['user-plus'],
	['clock'], ['calendar-clock'], ['merge'], ['wifi-off'],
	['alert-triangle'], ['info'], ['help-circle'], ['smartphone'],
	['list'], ['list-bullet'], ['more-vertical'], ['more-horizontal'], ['grip'], ['tag'], ['target']
];

function icon(markup, size) {
	return '<svg class="icon" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + markup + '</svg>';
}
function gridded(markup, size) {
	return '<span class="gridded" style="--cell: ' + (size / 24) + 'px">' + icon(markup, size) + '</span>';
}

var PAGE_CSS = CSS + `
body { margin: 0; padding: 24px; width: 1400px; box-sizing: border-box; }
h1 { font-size: 20px; font-weight: 500; margin: 0 0 4px; }
.note { font-size: 13px; color: var(--muted); margin: 0 0 16px; }
.row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.name { width: 104px; flex: none; font-size: 13px; font-weight: 600; }
.block { display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 10px; border: 1px solid transparent; }
.block.is-chosen { border-color: oklch(0.62 0.15 150); background: oklch(0.97 0.03 150); }
.block.is-before { background: oklch(0.96 0 0); }
.label { font-size: 11px; color: var(--muted); width: 54px; line-height: 1.2; }
.block.is-chosen .label { color: oklch(0.45 0.13 150); font-weight: 700; }
.gridded { display: inline-block; line-height: 0; background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px); background-size: var(--cell) var(--cell); }
.head { font-size: 11px; color: var(--muted); }
table { border-collapse: collapse; }
td, th { padding: 8px 12px; border-bottom: 1px solid var(--line); text-align: left; font-size: 12px; }
th { font-weight: 600; color: var(--muted); }
.trio { display: inline-flex; gap: 10px; align-items: center; }
.overlay { position: relative; width: 96px; height: 96px; display: inline-block; }
.overlay svg { position: absolute; inset: 0; }
.tint-a { color: oklch(0.55 0.18 255); }
.tint-b { color: oklch(0.6 0.2 25); }
.guide { color: var(--muted); }
.guide * { stroke-dasharray: 2 3; stroke-width: 1px !important; }
.side-row { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 12px; border-radius: 8px; background: var(--surface); border: 1px solid var(--line); font-size: 14px; }
.groups { display: flex; flex-direction: column; gap: 18px; }
.group h2 { font-size: 15px; font-weight: 500; margin: 0 0 8px; }
.group h2 span { color: var(--muted); font-size: 12px; }
.cells { display: grid; grid-template-columns: repeat(10, 1fr); gap: 6px; }
.cell { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 12px 4px 8px; text-align: center; }
.cell div { margin-top: 6px; font-size: 11px; color: var(--muted); word-break: break-word; }
`;

function page(mode, body) {
	return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + PAGE_CSS + '</style></head><body class="mode-' + mode + '" style="--icon-stroke: 1.25px">' + body + '</body></html>';
}

/* 1. before / after */
function beforeAfter() {
	var html = '<h1>Redraw round: before and after</h1><p class="note">Line 1.25px. Grey = before (24, 96). Each candidate at 16, 20, 24, 48, 96; the green block is the one the pack uses.</p>';
	for (var i = 0; i < REDRAWN.length; i++) {
		var name = REDRAWN[i][0];
		var before = BEFORE[name] || '';
		var row = '<div class="row"><div class="name">' + name + '</div>';
		row += '<div class="block is-before"><div class="label">before</div>' + (before ? icon(before, 24) + gridded(before, 96) : '<span class="head">new</span>') + '</div>';
		var list = CANDIDATES[name] || [{ label: 'after', markup: GLYPHS[name], chosen: true }];
		for (var c = 0; c < list.length; c++) {
			var m = list[c].markup;
			row += '<div class="block' + (list[c].chosen ? ' is-chosen' : '') + '"><div class="label">' + list[c].label + (list[c].chosen && list.length > 1 ? '<br>chosen' : '') + '</div>' +
				icon(m, 16) + icon(m, 20) + icon(m, 24) + icon(m, 48) + gridded(m, 96) + '</div>';
		}
		html += row + '</div>';
	}
	return page('light', html);
}

/* 2. dots */
function dotsPicture() {
	var names = [];
	for (var g = 0; g < GROUPS.length; g++) {
		for (var n = 0; n < GROUPS[g].names.length; n++) {
			if (/icon-dot/.test(GLYPHS[GROUPS[g].names[n]])) {
				names.push(GROUPS[g].names[n]);
			}
		}
	}
	var html = '<h1>Dots: a zero-length round cap, sized by the line</h1><p class="note">.icon-dot = 1.8 × line (beside strokes); .icon-dot-large = 2.4 × line (the dot is the icon). Each cell: 16, 20, 24.</p>';
	html += '<table><tr><th>icon</th><th>line 1</th><th>line 1.25</th><th>line 1.5</th></tr>';
	var lines = ['1', '1.25', '1.5'];
	for (var i = 0; i < names.length; i++) {
		html += '<tr><td><b>' + names[i] + '</b></td>';
		for (var l = 0; l < lines.length; l++) {
			var m = GLYPHS[names[i]];
			html += '<td style="--icon-stroke: ' + lines[l] + 'px"><span class="trio">' + icon(m, 16) + icon(m, 20) + icon(m, 24) + '</span></td>';
		}
		html += '</tr>';
	}
	return page('light', html + '</table>');
}

/* 3. plus, minus, x */
function plusMinusX() {
	var html = '<h1>Plus, minus, x: one arm</h1><p class="note">x is plus turned 45°: same centre, arm 7 (span 14). Minus is plus\'s horizontal arm. In a ring the arm is 4.5, x-small 5, beside a person 3.5. Dashed circle = radius 7.</p>';
	var trio = ['minus', 'plus', 'x'];
	var row = '<div class="row">';
	for (var i = 0; i < trio.length; i++) {
		row += '<div class="block"><div class="label">' + trio[i] + '</div>' + icon(GLYPHS[trio[i]], 24) + gridded(GLYPHS[trio[i]], 96) + '</div>';
	}
	var guide = '<circle cx="12" cy="12" r="7"/>';
	row += '<div class="block"><div class="label">plus over x</div><span class="overlay gridded" style="--cell: 4px">' +
		'<span class="guide">' + icon(guide, 96) + '</span><span class="tint-a">' + icon(GLYPHS.plus, 96) + '</span><span class="tint-b">' + icon(GLYPHS.x, 96) + '</span></span></div>';
	html += row + '</div>';
	var ringGuide = '<circle cx="12" cy="12" r="4.5"/>';
	var plusRing = '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V16.5M7.5 12H16.5"/>';
	html += '<div class="row"><div class="block"><div class="label">x-small</div>' + icon(GLYPHS['x-small'], 24) + gridded(GLYPHS['x-small'], 96) + '</div>' +
		'<div class="block"><div class="label">x-circle</div>' + icon(GLYPHS['x-circle'], 24) + gridded(GLYPHS['x-circle'], 96) + '</div>' +
		'<div class="block"><div class="label" style="width: 110px">a plus in the ring (not in the pack) over x-circle</div><span class="overlay gridded" style="--cell: 4px"><span class="guide">' + icon(ringGuide, 96) + '</span><span class="tint-a">' + icon(plusRing, 96) + '</span><span class="tint-b">' + icon(GLYPHS['x-circle'], 96) + '</span></span></div>' +
		'<div class="block"><div class="label">user-plus</div>' + icon(GLYPHS['user-plus'], 24) + gridded(GLYPHS['user-plus'], 96) + '</div></div>';
	return page('light', html);
}

/* 4. the new icons beside a label */
function newIcons() {
	var names = ['menu', 'menu-two-lines', 'menu-two-lines-short', 'menu-staggered', 'sidebar-left', 'sidebar-right', 'sidebar-left-close', 'sidebar-left-open', 'sidebar-right-close', 'sidebar-right-open'];
	var labels = { 'menu': 'Menu', 'menu-two-lines': 'Menu', 'menu-two-lines-short': 'Menu', 'menu-staggered': 'Menu', 'sidebar-left': 'Sidebar', 'sidebar-right': 'Sidebar', 'sidebar-left-close': 'Close Sidebar', 'sidebar-left-open': 'Open Sidebar', 'sidebar-right-close': 'Close Panel', 'sidebar-right-open': 'Open Panel' };
	var html = '<h1>New: three menus, six sidebar icons</h1><p class="note">16, 20, 24, 48 (gridded), then as they would sit in a sidebar row: 20 beside a 14px label, and 16 beside it.</p>';
	for (var i = 0; i < names.length; i++) {
		var m = GLYPHS[names[i]];
		html += '<div class="row"><div class="name" style="width: 170px">' + names[i] + '</div><div class="block">' + icon(m, 16) + icon(m, 20) + icon(m, 24) + gridded(m, 48) + '</div>' +
			'<span class="side-row">' + icon(m, 20) + labels[names[i]] + '</span><span class="side-row">' + icon(m, 16) + labels[names[i]] + '</span></div>';
	}
	return page('light', html);
}

/* 5. the whole pack */
function wholePack(mode) {
	var html = '<h1>Mako SaaS icon pack: 114 icons at 24px, line 1.25</h1><div class="groups">';
	for (var g = 0; g < GROUPS.length; g++) {
		html += '<div class="group"><h2>' + GROUPS[g].title + ' <span>' + GROUPS[g].names.length + '</span></h2><div class="cells">';
		for (var n = 0; n < GROUPS[g].names.length; n++) {
			html += '<div class="cell">' + icon(GLYPHS[GROUPS[g].names[n]], 24) + '<div>' + GROUPS[g].names[n] + '</div></div>';
		}
		html += '</div></div>';
	}
	return page(mode, html + '</div>');
}

var browser = await launch();
var context = await browser.newContext({ viewport: { width: 1400, height: 200 }, deviceScaleFactor: 2 });
var tab = await context.newPage();
var errors = [];
tab.on('console', function (m) { if (m.type() === 'error') { errors.push(m.text()); } });
tab.on('pageerror', function (e) { errors.push(String(e)); });
var shots = [
	['redraw-before-after.png', beforeAfter()],
	['redraw-dots.png', dotsPicture()],
	['redraw-plus-minus-x.png', plusMinusX()],
	['redraw-new.png', newIcons()],
	['pack-all-114.png', wholePack('light')],
	['pack-all-114-dark.png', wholePack('dark')]
];
for (var s = 0; s < shots.length; s++) {
	await tab.setContent(shots[s][1]);
	await tab.screenshot({ path: OUT + shots[s][0], fullPage: true });
}
await browser.close();
console.log('review shots:', shots.length, '| console errors:', errors.length, errors.slice(0, 3).join(' / '));
