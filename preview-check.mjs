/* ==========================================================================
 * preview-check.mjs: headless checks of dist/index.html (the preview page) at a phone width (390 x 844).
 * JavaScript off and on: 0 requests besides the file, 0 page / console errors, no sideways scroll;
 * the control bar's height; the size switch honours each icon's switch point; tapping an icon opens
 * its zoom panel and Close comes back to that icon; the Line control starts on Fixed.
 * Screenshots into shots/preview-check-*.png. Build first: node build.mjs
 * Run: node preview-check.mjs
 * ========================================================================== */
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { launch } from './tools/browser.mjs';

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
		var labels = document.querySelectorAll('.seg label');
		for (var i = 0; i < labels.length; i++) { if (labels[i].getBoundingClientRect().height < 44) { small.push(labels[i].textContent); } }
		return small;
	});
	console.log(label + ': requests', requests.length, '| errors', errors.length, '| sideways scroll', sideways, 'px | control bar', Math.round(bar), 'px | targets under 44px', targets.length);
	if (requests.length) { problems.push(label + ': requests ' + requests.join(', ')); }
	if (errors.length) { problems.push(label + ': errors ' + errors.join(' / ')); }
	if (sideways > 0) { problems.push(label + ': sideways scroll ' + sideways + 'px'); }
	if (bar > 110) { problems.push(label + ': control bar ' + Math.round(bar) + 'px'); }
	if (targets.length) { problems.push(label + ': tap targets under 44px'); }
	var fixed = await page.evaluate(function () { return document.getElementById('l-fixed').checked; });
	if (!fixed) { problems.push(label + ': the Line control does not start on Fixed'); }
	if (javaScript) {
		await page.screenshot({ path: SHOTS + 'preview-check-top.png' });
		/* the size switch: at 16 every small drawing shows; at 20 only those whose switch point is 20 */
		var names = Object.keys(sandbox.S);
		for (var s = 0; s < 2; s++) {
			var size = s === 0 ? 16 : 20;
			await page.click('label[for=s-' + size + ']');
			var shown = await page.evaluate(function (list) {
				var out = {};
				for (var i = 0; i < list.length; i++) {
					var cell = document.getElementById('cell-' + list[i]);
					var smallIcon = cell.querySelector('.ic-sm');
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
		await page.click('label[for=s-24]');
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
		await page.click('label[for=t-dark]');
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
