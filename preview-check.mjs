/* ==========================================================================
 * preview-check.mjs: headless checks of dist/index.html (the preview page) at a phone width (390 x 844).
 * JavaScript off and on: 0 requests besides the file, 0 page / console errors, no sideways scroll;
 * the size bar's height; segments at least 44 high; no "Matches text" line option; the size switch
 * starts on 20, and at each of 16, 20, 24, 32, 64 the icons render at that px with the fixed line
 * (computed stroke-width x size / 24 = 1, 1.25, 1.5, 2, 2px; sizes.mjs), with no sideways scroll;
 * at 16 and 20 each small drawing shows up to its switch point; buttons and the search field are
 * one control high (48) with 14px and 16px text; tapping an icon opens its panel and Close comes
 * back to that icon.
 * Screenshots into shots/preview-check-*.png. Build first: node build.mjs
 * Run: node preview-check.mjs
 * ========================================================================== */
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { launch } from './tools/browser.mjs';
import { SIZES, linePx } from './sizes.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var FILE = pathToFileURL(HERE + 'dist/index.html').href;
var SHOTS = HERE + 'shots/';
mkdirSync(SHOTS, { recursive: true });
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.S = ICON_GLYPHS_SMALL; this.U = ICON_SMALL_UP_TO;', sandbox);
var problems = [];

var browser = await launch();
async function run(javaScript) {
	var context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, javaScriptEnabled: javaScript, isMobile: true, hasTouch: true });
	var page = await context.newPage();
	var requests = [];
	var errors = [];
	page.on('request', function (r) { if (r.url() !== FILE && !/^data:/.test(r.url())) { requests.push(r.url()); } });
	page.on('pageerror', function (e) { errors.push(String(e)); });
	page.on('console', function (m) { if (m.type() === 'error') { errors.push(m.text()); } });
	await page.goto(FILE);
	await page.waitForTimeout(300);
	var label = javaScript ? 'JS on' : 'JS off';
	var sideways = await page.evaluate(function () { return document.documentElement.scrollWidth - window.innerWidth; });
	var bar = await page.evaluate(function () { return document.querySelector('.bar').getBoundingClientRect().height; });
	var targets = await page.evaluate(function () {
		var small = [];
		var labels = document.querySelectorAll('.segmented label');
		for (var i = 0; i < labels.length; i++) { if (labels[i].getBoundingClientRect().height < 44) { small.push(labels[i].textContent); } }
		return small;
	});
	console.log(label + ': requests', requests.length, '| errors', errors.length, '| sideways scroll', sideways, 'px | control bar', Math.round(bar), 'px | targets under 44px', targets.length);
	if (requests.length) { problems.push(label + ': requests ' + requests.join(', ')); }
	if (errors.length) { problems.push(label + ': errors ' + errors.join(' / ')); }
	if (sideways > 0) { problems.push(label + ': sideways scroll ' + sideways + 'px'); }
	if (bar > 66) { problems.push(label + ': size bar ' + Math.round(bar) + 'px (one control, 48, plus 8 above and below)'); }
	if (targets.length) { problems.push(label + ': tap targets under 44px'); }
	var start = await page.evaluate(function () {
		return { twenty: document.getElementById('size-20').checked, line: document.querySelectorAll('input[name=line]').length, matches: document.body.textContent.indexOf('Matches text') !== -1 };
	});
	if (!start.twenty) { problems.push(label + ': the size switch does not start on 20'); }
	if (start.line || start.matches) { problems.push(label + ': a line option is still on the page'); }
	/* each size: the px and the line, measured on a tile icon without a small drawing and on the panel's boxes */
	for (var z = 0; z < SIZES.length; z++) {
		var entry = SIZES[z];
		await page.click('label[for=size-' + entry.size + ']');
		var measured = await page.evaluate(function () {
			var svg = document.querySelector('#cell-house svg.icon');
			var path = svg.querySelector('path:not([class])');
			return { width: svg.getBoundingClientRect().width, height: svg.getBoundingClientRect().height, stroke: parseFloat(getComputedStyle(path).strokeWidth), sideways: document.documentElement.scrollWidth - window.innerWidth, tile: document.getElementById('cell-house').getBoundingClientRect().width };
		});
		var px = Math.round(measured.stroke * measured.width / 24 * 1000) / 1000;
		console.log(label + ': size ' + entry.size + ' renders ' + measured.width + 'x' + measured.height + ', line ' + measured.stroke + ' on the grid = ' + px + 'px (expected ' + linePx(entry) + ') | tile ' + Math.round(measured.tile) + 'px | sideways ' + measured.sideways);
		if (measured.width !== entry.size || measured.height !== entry.size) { problems.push(label + ': size ' + entry.size + ' renders ' + measured.width + 'x' + measured.height); }
		if (Math.abs(px - linePx(entry)) > 0.01) { problems.push(label + ': size ' + entry.size + ' line ' + px + 'px, expected ' + linePx(entry)); }
		if (measured.sideways > 0) { problems.push(label + ': size ' + entry.size + ' sideways scroll ' + measured.sideways + 'px'); }
		if (measured.tile < entry.size) { problems.push(label + ': size ' + entry.size + ' wider than its tile'); }
	}
	var boxes = await page.evaluate(function () {
		var out = [];
		var list = document.querySelectorAll('#zoom-house .box svg.icon');
		for (var i = 0; i < list.length; i++) {
			var path = list[i].querySelector('path:not([class])');
			out.push({ width: list[i].getBoundingClientRect().width, stroke: parseFloat(getComputedStyle(path).strokeWidth) });
		}
		return out;
	});
	for (var bx = 0; bx < SIZES.length; bx++) {
		var boxPx = Math.round(boxes[bx].stroke * SIZES[bx].size / 24 * 1000) / 1000;
		if (Math.abs(boxPx - linePx(SIZES[bx])) > 0.01) { problems.push(label + ': panel box ' + SIZES[bx].size + ' line ' + boxPx + 'px'); }
	}
	await page.click('label[for=size-20]');
	var controls = await page.evaluate(function () {
		var out = [];
		var list = document.querySelectorAll('.button, .field');
		for (var i = 0; i < list.length; i++) {
			var r = list[i].getBoundingClientRect();
			if (!r.height) { continue; }
			out.push({ kind: list[i].classList.contains('field') ? 'field' : 'button', height: Math.round(r.height), font: parseFloat(getComputedStyle(list[i]).fontSize), text: list[i].textContent.trim().slice(0, 20) });
		}
		return out;
	});
	for (var ct = 0; ct < controls.length; ct++) {
		var want = controls[ct].kind === 'field' ? 16 : 14;
		if (controls[ct].height !== 48 || controls[ct].font !== want) { problems.push(label + ': ' + controls[ct].kind + ' "' + controls[ct].text + '" is ' + controls[ct].height + ' high, ' + controls[ct].font + 'px text'); }
	}
	console.log(label + ': buttons and fields checked', controls.length);
	if (javaScript) {
		await page.screenshot({ path: SHOTS + 'preview-check-top.png' });
		/* the size switch: at 16 every small drawing shows; at 20 only those whose switch point is 20 */
		var names = Object.keys(sandbox.S);
		for (var s = 0; s < 2; s++) {
			var size = s === 0 ? 16 : 20;
			await page.click('label[for=size-' + size + ']');
			var shown = await page.evaluate(function (list) {
				var out = {};
				for (var i = 0; i < list.length; i++) {
					var cell = document.getElementById('cell-' + list[i]);
					var smallIcon = cell.querySelector('.icon-small-drawing');
					out[list[i]] = getComputedStyle(smallIcon).display !== 'none';
				}
				return out;
			}, names);
			for (var n = 0; n < names.length; n++) {
				var expected = size <= (sandbox.U[names[n]] || 16);
				if (shown[names[n]] !== expected) { problems.push('size ' + size + ': ' + names[n] + ' small drawing shown ' + shown[names[n]] + ', expected ' + expected); }
			}
			if (size === 16) {
				await page.locator('#cell-qr-code').scrollIntoViewIfNeeded();
				await page.screenshot({ path: SHOTS + 'preview-check-16.png' });
			}
		}
		await page.click('label[for=size-20]');
		/* zoom and Close */
		await page.locator('#cell-whatsapp').scrollIntoViewIfNeeded();
		await page.click('#cell-whatsapp');
		await page.waitForTimeout(200);
		var open = await page.evaluate(function () { return getComputedStyle(document.getElementById('zoom-whatsapp')).display; });
		await page.screenshot({ path: SHOTS + 'preview-check-zoom.png' });
		await page.click('#zoom-whatsapp .close');
		await page.waitForTimeout(200);
		var back = await page.evaluate(function () {
			var r = document.getElementById('cell-whatsapp').getBoundingClientRect();
			return { hash: location.hash, top: Math.round(r.top), visible: r.top >= 0 && r.bottom <= window.innerHeight, bar: document.querySelector('.bar').getBoundingClientRect().bottom };
		});
		console.log('zoom panel:', open, '| after Close: hash', back.hash, 'cell top', back.top, 'visible', back.visible, '(bar ends at', Math.round(back.bar) + ')');
		if (open !== 'block') { problems.push('zoom panel did not open'); }
		if (back.hash !== '#cell-whatsapp' || !back.visible || back.top < back.bar) { problems.push('Close did not return to the tapped icon'); }
		await page.screenshot({ path: SHOTS + 'preview-check-close.png' });
		await page.click('label[for=theme-dark]');
		await page.screenshot({ path: SHOTS + 'preview-check-dark.png' });
	}
	await context.close();
}
await run(false);
await run(true);
await browser.close();
if (problems.length) {
	console.log('FAIL');
	for (var i = 0; i < problems.length; i++) { console.log('  ' + problems[i]); }
	process.exit(1);
}
console.log('PASS');
