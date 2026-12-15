/* ==========================================================================
 * preview-check.mjs: headless checks of the public site in dist/ (0.3.0, 16 Dec 2026).
 *   Every page (page/data.mjs PAGES), at 360, 390, 768, 1366 and 1920 with JavaScript on, and at 390
 *   with it off: no request outside the site, 0 errors, no sideways scroll, text of 20px or more at
 *   weight 300; its title, description, canonical, Open Graph, Twitter card and favicon tags; every
 *   relative link finds its file (and its #id); links to the maker and the repository, none nofollow;
 *   on use.html the stylesheet and file code lines are full addresses.
 *   dist/LICENSE, og.png 1200 x 630, favicon-32.png, apple-touch-icon.png, favicon.svg; the zip opens,
 *   every file matches its CRC, and it holds LICENSE, README.txt and every icon in every file set.
 * The home page (dist/index.html) in depth:
 *   At 390 x 844, JavaScript off and on:
 *   - 0 requests besides the file (data: URLs aside), 0 page or console errors, no sideways scroll
 *   - the nine scale rows: the icon box the even size of sizes.mjs, the right drawing and file set, the line
 *     = sizes.mjs line px, the words at the size's weight (400 to 16, 300 from 20), the icon's centre within
 *     1px of 0.375em above the baseline, and the row no taller than the text's line (1.25em)
 *   - the grid at each of the nine sizes: an icon with its own drawings (calendar) and one without
 *     (check) show one svg at the size's even icon size, with the drawing of that size and its set's line; no sideways
 *   - the size control starts on 16; buttons and fields 48 high with 14 and 16px words
 *   - Theme Dark changes the ground
 *   JavaScript on only:
 *   - the picker changes the nine rows and the three drawings
 *   - search: a synonym (bin) finds trash, the count follows, a word with no icon shows the empty line
 *   - the dialog: opens on a cell with its display name (qr-code reads "QR code") and the seven real-size
 *     samples, the right arrow moves to the next icon, Copy says "Copied" and the
 *     clipboard holds dist/svg/large/calendar.svg exactly, Esc closes it and focus returns to the cell
 *   - the theme is remembered: Dark, reload, the class is on <html> before the script at the end runs
 *   No sideways scroll at 360, 768, 1000, 1366 and 1920, with the 64 size, and with each picker icon;
 *   every scale phrase fits its row (from 1000px the rows hold a phrase).
 *   The dialog's File line gives the full address (HOST in page/data.mjs).
 * Also dist/test-cdn.html: the stylesheet route picks the right file for a text-size class.
 * Screenshots into shots/preview-check-*.png. Build first: node build.mjs
 * Run: node preview-check.mjs
 * ========================================================================== */
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { launch } from './tools/browser.mjs';
import { SIZES, LINES, linePx } from './sizes.mjs';
import zlib from 'node:zlib';
import { existsSync } from 'node:fs';
import { HOST, PAGES, MAKER_URL, REPOSITORY } from './page/data.mjs';
import { crc32 } from './build-site.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var FILE = pathToFileURL(HERE + 'dist/index.html').href;
var DIST_URL = pathToFileURL(HERE + 'dist/').href;
var VERSION = JSON.parse(readFileSync(HERE + 'package.json', 'utf8')).version;
var SHOTS = HERE + 'shots/';
mkdirSync(SHOTS, { recursive: true });
var problems = [];

var browser = await launch();

function watch(page, requests, errors) {
	/* a file of the site itself (the page, its favicon) is not an outside request */
	page.on('request', function (r) { if (r.url().indexOf(DIST_URL) !== 0 && !/^data:/.test(r.url())) { requests.push(r.url()); } });
	page.on('pageerror', function (e) { errors.push(String(e)); });
	page.on('console', function (m) { if (m.type() === 'error') { errors.push(m.text()); } });
}

function sideways(page) {
	return page.evaluate(function () { return document.documentElement.scrollWidth - window.innerWidth; });
}

async function run(javaScript) {
	var context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, javaScriptEnabled: javaScript, isMobile: true, hasTouch: true });
	if (javaScript) {
		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	}
	var page = await context.newPage();
	var requests = [];
	var errors = [];
	watch(page, requests, errors);
	await page.goto(FILE);
	await page.waitForTimeout(300);
	var label = javaScript ? 'JS on' : 'JS off';
	var side = await sideways(page);
	console.log(label + ': requests', requests.length, '| errors', errors.length, '| sideways scroll', side, 'px');
	if (side > 0) { problems.push(label + ': sideways scroll ' + side + 'px'); }
	var start = await page.evaluate(function () { return document.getElementById('size-16').selected; });
	if (!start) { problems.push(label + ': the size control does not start on 16'); }

	/* the nine scale rows */
	var rows = await page.evaluate(function () {
		var out = [];
		var list = document.querySelectorAll('.scale-row');
		for (var i = 0; i < list.length; i++) {
			var icon = list[i].querySelector('svg.icon');
			var path = icon.querySelector('path:not([class]), circle');
			var sampleNode = list[i].querySelector('.scale-sample');
			var sample = getComputedStyle(sampleNode);
			/* the baseline: a zero-size inline-block at the end of the words sits on it */
			var probe = document.createElement('span');
			probe.style.cssText = 'display:inline-block;width:0;height:0';
			sampleNode.appendChild(probe);
			var baseline = probe.getBoundingClientRect().bottom;
			probe.remove();
			var box = icon.getBoundingClientRect();
			var centre = baseline - (box.top + box.height / 2);
			var lineBox = sampleNode.getBoundingClientRect().height;
			out.push({ text: Number(list[i].getAttribute('data-text')), font: parseFloat(sample.fontSize), weight: Number(sample.fontWeight), centre: centre, lineBox: lineBox, lines: Math.round(lineBox / (parseFloat(sample.fontSize) * 1.25)), height: box.height, width: icon.getBoundingClientRect().width, drawing: icon.getAttribute('data-drawing'), set: icon.getAttribute('data-set'), stroke: parseFloat(getComputedStyle(path).strokeWidth) });
		}
		return out;
	});
	if (rows.length !== SIZES.length) { problems.push(label + ': ' + rows.length + ' scale rows, expected ' + SIZES.length); }
	for (var r = 0; r < rows.length && r < SIZES.length; r++) {
		var entry = SIZES[r];
		var rowLine = Math.round(rows[r].stroke * rows[r].width / 24 * 100) / 100;
		if (rows[r].text !== entry.text || rows[r].font !== entry.text || Math.abs(rows[r].width - entry.icon) > 0.01 || rows[r].drawing !== entry.drawing || rows[r].set !== entry.set || Math.abs(rowLine - linePx(entry)) > 0.011 || Math.abs(rows[r].stroke - LINES[entry.set]) > 0.001) {
			problems.push(label + ': scale row ' + rows[r].text + ' (' + rows[r].font + 'px words) icon ' + rows[r].width + 'px, ' + rows[r].drawing + ' / ' + rows[r].set + ', line ' + rowLine + 'px; expected ' + entry.icon + 'px, ' + entry.drawing + ' / ' + entry.set + ', ' + linePx(entry) + 'px');
		}
		if (Math.abs(rows[r].centre - entry.text * 0.375) > 1) {
			problems.push(label + ': scale row ' + rows[r].text + ' icon centre ' + rows[r].centre.toFixed(2) + 'px above the baseline, expected ' + (entry.text * 0.375) + ' (within 1px)');
		}
		if (rows[r].height !== entry.icon) {
			problems.push(label + ': scale row ' + rows[r].text + ' icon box ' + rows[r].width + ' x ' + rows[r].height + ', expected ' + entry.icon);
		}
		if (rows[r].lineBox > entry.text * 1.25 * Math.max(1, rows[r].lines) + 0.5) {
			problems.push(label + ': scale row ' + rows[r].text + ' is ' + rows[r].lineBox + 'px tall, taller than its line (' + (entry.text * 1.25) + ')');
		}
		if (rows[r].weight !== entry.weight) {
			problems.push(label + ': scale row ' + rows[r].text + ' words at weight ' + rows[r].weight + ', expected ' + entry.weight);
		}
	}
	console.log(label + ': scale rows', rows.length);

	/* the grid at each size: the visible svg, its size, its drawing, its line */
	for (var z = 0; z < SIZES.length; z++) {
		var size = SIZES[z];
		await page.selectOption('#size-select', String(size.text));
		var probes = ['calendar', 'check'];
		for (var p = 0; p < probes.length; p++) {
			var measured = await page.evaluate(function (name) {
				var list = document.querySelectorAll('.icon-cell[data-name="' + name + '"] svg.icon');
				var visible = [];
				for (var i = 0; i < list.length; i++) {
					if (getComputedStyle(list[i]).display !== 'none') { visible.push(list[i]); }
				}
				if (visible.length !== 1) { return { count: visible.length }; }
				var svg = visible[0];
				var path = svg.querySelector('path:not([class]), circle');
				return { count: 1, width: svg.getBoundingClientRect().width, serves: svg.getAttribute('data-serves'), stroke: parseFloat(getComputedStyle(path).strokeWidth), sideways: document.documentElement.scrollWidth - window.innerWidth };
			}, probes[p]);
			if (measured.count !== 1) {
				problems.push(label + ': size ' + size.text + ' ' + probes[p] + ' shows ' + measured.count + ' drawings');
				continue;
			}
			var px = Math.round(measured.stroke * measured.width / 24 * 100) / 100;
			if (Math.abs(measured.width - size.icon) > 0.01) { problems.push(label + ': size ' + size.text + ' ' + probes[p] + ' renders ' + measured.width + 'px, expected ' + size.icon); }
			if (measured.serves.split(' ').indexOf(size.drawing) === -1) { problems.push(label + ': size ' + size.text + ' ' + probes[p] + ' shows the drawing for ' + measured.serves + ', expected ' + size.drawing); }
			if (Math.abs(px - linePx(size)) > 0.011) { problems.push(label + ': size ' + size.text + ' ' + probes[p] + ' line ' + px + 'px, expected ' + linePx(size)); }
			if (Math.abs(measured.stroke - LINES[size.set]) > 0.001) { problems.push(label + ': size ' + size.text + ' ' + probes[p] + ' line ' + measured.stroke + ' on the grid, expected ' + LINES[size.set]); }
			if (measured.sideways > 0) { problems.push(label + ': size ' + size.text + ' sideways scroll ' + measured.sideways + 'px'); }
			if (p === 0) {
				console.log(label + ': text ' + size.text + ' -> icon ' + measured.width + 'px, ' + measured.serves + ', line ' + px + 'px (expected ' + linePx(size) + ')');
			}
		}
	}
	await page.selectOption('#size-select', '16');

	/* buttons and fields: one control high */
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

	var light = await page.evaluate(function () { return getComputedStyle(document.body).backgroundColor; });
	await page.click('label[for=theme-dark]');
	var dark = await page.evaluate(function () { return getComputedStyle(document.body).backgroundColor; });
	if (light === dark) { problems.push(label + ': Theme Dark did not change the ground'); }

	if (javaScript) {
		await page.screenshot({ path: SHOTS + 'preview-check-dark.png' });
		await page.click('label[for=theme-light]');
		await checkScript(page, label);
		await page.click('label[for=theme-dark]');
		await page.reload();
		var remembered = await page.evaluate(function () { return document.documentElement.classList.contains('theme-dark') && document.getElementById('theme-dark').checked; });
		if (!remembered) { problems.push(label + ': the Dark theme is not remembered after a reload'); }
		await page.click('label[for=theme-auto]');
		var cleared = await page.evaluate(function () { return !document.documentElement.classList.contains('theme-dark') && window.localStorage.getItem('mako-icons-theme') === null; });
		if (!cleared) { problems.push(label + ': Auto does not clear the remembered theme'); }
	}
	if (requests.length) { problems.push(label + ': requests ' + requests.join(', ')); }
	if (errors.length) { problems.push(label + ': errors ' + errors.join(' / ')); }
	await context.close();
}

/* the parts that need the script: picker, search, dialog, copy */
async function checkScript(page, label) {
	/* the picker */
	var picker = await page.evaluate(function () {
		var buttons = document.querySelectorAll('.picker-button');
		var second = buttons[1].getAttribute('data-pick');
		var before = document.querySelector('.scale-row svg').innerHTML;
		buttons[1].click();
		return { count: buttons.length, visible: !document.getElementById('picker').hidden, second: second, changed: document.querySelector('.scale-row svg').innerHTML !== before };
	});
	await page.waitForTimeout(400);
	var drawingsPick = await page.evaluate(function () { return document.getElementById('drawings').getAttribute('data-pick'); });
	console.log(label + ': picker', picker.count, 'icons, chose', picker.second, '| rows changed', picker.changed, '| drawings show', drawingsPick);
	if (!picker.visible || picker.count < 2) { problems.push(label + ': the picker is missing'); }
	if (!picker.changed) { problems.push(label + ': the picker did not change the scale rows'); }
	if (drawingsPick !== picker.second) { problems.push(label + ': the drawings show ' + drawingsPick + ', expected ' + picker.second); }

	/* search */
	await page.fill('#icons-search-field', 'bin');
	var bin = await page.evaluate(function () {
		var shown = document.querySelectorAll('.icon-grid li:not([hidden]) .icon-cell');
		var names = [];
		for (var i = 0; i < shown.length; i++) { names.push(shown[i].getAttribute('data-name')); }
		return { names: names, count: document.getElementById('icons-count').textContent };
	});
	console.log(label + ': search "bin" ->', bin.names.join(', '), '|', bin.count);
	if (bin.names.indexOf('trash') === -1) { problems.push(label + ': search "bin" does not find trash'); }
	if (bin.count.indexOf(String(bin.names.length)) !== 0) { problems.push(label + ': the count says "' + bin.count + '" for ' + bin.names.length + ' icons'); }
	await page.fill('#icons-search-field', 'zebra');
	var empty = await page.evaluate(function () { return !document.getElementById('icons-empty').hidden && document.querySelectorAll('.icon-grid li:not([hidden])').length === 0; });
	if (!empty) { problems.push(label + ': a search with no icon does not show the empty line'); }
	await page.locator('#icons-title').scrollIntoViewIfNeeded();
	await page.screenshot({ path: SHOTS + 'preview-check-empty.png' });
	await page.click('#icons-empty-clear');
	var all = await page.evaluate(function () { return document.querySelectorAll('.icon-grid li:not([hidden])').length === document.querySelectorAll('.icon-grid li').length; });
	if (!all) { problems.push(label + ': Clear the search does not bring every icon back'); }

	/* the dialog */
	await page.click('.icon-cell[data-name="calendar"]');
	await page.waitForTimeout(200);
	var opened = await page.evaluate(function () { return { open: document.getElementById('detail').open, title: document.getElementById('detail-name').textContent, name: document.getElementById('detail-file-name').textContent, real: document.querySelectorAll('#detail-real .real-sample').length }; });
	if (!opened.open || opened.name !== 'calendar' || opened.title !== 'Calendar') { problems.push(label + ': the dialog did not open on calendar (' + JSON.stringify(opened) + ')'); }
	if (opened.real !== 7) { problems.push(label + ': the dialog shows ' + opened.real + ' real-size samples, expected 7 (12, 14 · 16, 20, 24 · 32, 48)'); }
	await page.keyboard.press('ArrowRight');
	var nextName = await page.evaluate(function () { return document.getElementById('detail-file-name').textContent; });
	var expectedNext = await page.evaluate(function () { return document.querySelector('.icon-cell[data-name="calendar"]').parentNode.nextElementSibling.querySelector('.icon-cell').getAttribute('data-name'); });
	if (nextName !== expectedNext) { problems.push(label + ': the right arrow went to ' + nextName + ', expected ' + expectedNext); }
	await page.keyboard.press('ArrowLeft');
	await page.click('.detail-copy-svg[data-drawing="large"]');
	await page.waitForTimeout(200);
	var copied = await page.evaluate(async function () {
		var button = document.querySelector('.detail-copy-svg[data-drawing="large"]');
		var text = '';
		try { text = await navigator.clipboard.readText(); } catch (error) { text = 'unreadable: ' + error; }
		return { label: button.textContent, text: text };
	});
	console.log(label + ': Copy SVG ->', copied.label, '|', copied.text.slice(0, 60) + '…');
	if (copied.label !== 'Copied') { problems.push(label + ': Copy SVG does not say Copied'); }
	var largeFile = readFileSync(HERE + 'dist/svg/large/calendar.svg', 'utf8').trim();
	if (copied.text !== largeFile) { problems.push(label + ': the copied svg is not dist/svg/large/calendar.svg: ' + copied.text.slice(0, 160)); }
	var fileLine = await page.evaluate(function () { return document.getElementById('detail-file').textContent; });
	if (fileLine !== HOST + 'svg/calendar.svg') { problems.push(label + ': the dialog File line is ' + fileLine); }
	await page.screenshot({ path: SHOTS + 'preview-check-dialog.png' });
	await page.keyboard.press('Escape');
	await page.waitForTimeout(100);
	var closed = await page.evaluate(function () { return { open: document.getElementById('detail').open, focus: document.activeElement && document.activeElement.getAttribute('data-name') }; });
	if (closed.open) { problems.push(label + ': Esc did not close the dialog'); }
	if (closed.focus !== 'calendar') { problems.push(label + ': focus went to ' + closed.focus + ' after the dialog, expected the calendar cell'); }
	console.log(label + ': dialog opened, stepped to', nextName, '| closed, focus on', closed.focus);
	/* display names: acronyms and brands */
	await page.click('.icon-cell[data-name="qr-code"]');
	await page.waitForTimeout(100);
	var qr = await page.evaluate(function () { return document.getElementById('detail-name').textContent; });
	if (qr !== 'QR code') { problems.push(label + ': qr-code reads "' + qr + '", expected "QR code"'); }
	await page.keyboard.press('Escape');
}

await run(false);
await run(true);

/* no sideways scroll at the other widths */
var widths = [360, 768, 1000, 1366, 1920];
for (var wi = 0; wi < widths.length; wi++) {
	var widthContext = await browser.newContext({ viewport: { width: widths[wi], height: 900 } });
	var widthPage = await widthContext.newPage();
	var widthRequests = [];
	var widthErrors = [];
	watch(widthPage, widthRequests, widthErrors);
	await widthPage.goto(FILE);
	await widthPage.waitForTimeout(200);
	var at = await sideways(widthPage);
	await widthPage.selectOption('#size-select', '64');
	var at64 = await sideways(widthPage);
	var pickerWide = await widthPage.evaluate(function () {
		var wide = [];
		var buttons = document.querySelectorAll('.picker-button');
		for (var i = 0; i < buttons.length; i++) {
			buttons[i].click();
			if (document.documentElement.scrollWidth > window.innerWidth) { wide.push(buttons[i].getAttribute('data-pick')); }
			var samples = document.querySelectorAll('.scale-sample');
			for (var j = 0; j < samples.length; j++) {
				if (samples[j].scrollWidth > samples[j].clientWidth + 0.5) { wide.push(buttons[i].getAttribute('data-pick') + ' (phrase at ' + samples[j].className.replace(/\D/g, '') + ')'); }
			}
		}
		return wide;
	});
	if (pickerWide.length) { problems.push('width ' + widths[wi] + ': sideways scroll with the picker on ' + pickerWide.join(', ')); }
	console.log('width ' + widths[wi] + ': sideways scroll', at, 'px, at 64', at64, 'px | requests', widthRequests.length, '| errors', widthErrors.length);
	if (at > 0 || at64 > 0) { problems.push('width ' + widths[wi] + ': sideways scroll ' + at + ' / ' + at64 + 'px'); }
	if (widthRequests.length || widthErrors.length) { problems.push('width ' + widths[wi] + ': ' + widthRequests.concat(widthErrors).join(' / ')); }
	if (widths[wi] === 1366) {
		await widthPage.locator('#icons-title').scrollIntoViewIfNeeded();
		await widthPage.screenshot({ path: SHOTS + 'preview-check-64.png' });
	}
	await widthContext.close();
}

/* every page: requests, errors, sideways scroll, the head's tags, the weight rule, links that resolve */
var TAGS = [
	['title', 'document.title'],
	['description', 'meta[name="description"]'],
	['canonical', 'link[rel="canonical"]'],
	['og:title', 'meta[property="og:title"]'],
	['og:description', 'meta[property="og:description"]'],
	['og:url', 'meta[property="og:url"]'],
	['og:image', 'meta[property="og:image"]'],
	['twitter:card', 'meta[name="twitter:card"]'],
	['twitter:image', 'meta[name="twitter:image"]'],
	['svg favicon', 'link[rel="icon"][type="image/svg+xml"]'],
	['png favicon', 'link[rel="icon"][sizes="32x32"]'],
	['apple-touch-icon', 'link[rel="apple-touch-icon"]']
];
var pageWidths = [360, 390, 768, 1366, 1920];
var linksChecked = 0;
for (var pg = 0; pg < PAGES.length; pg++) {
	var site = PAGES[pg];
	var pageUrl = DIST_URL + site.file;
	for (var js = 0; js < 2; js++) {
		for (var pw = 0; pw < pageWidths.length; pw++) {
			if (js === 0 && pageWidths[pw] !== 390) { continue; }
			var siteContext = await browser.newContext({ viewport: { width: pageWidths[pw], height: 900 }, javaScriptEnabled: js === 1 });
			var sitePage = await siteContext.newPage();
			var siteRequests = [];
			var siteErrors = [];
			watch(sitePage, siteRequests, siteErrors);
			await sitePage.goto(pageUrl);
			await sitePage.waitForTimeout(150);
			var where = site.file + ' at ' + pageWidths[pw] + (js ? '' : ', JS off');
			var siteSide = await sideways(sitePage);
			if (siteSide > 0) { problems.push(where + ': sideways scroll ' + siteSide + 'px'); }
			if (siteRequests.length) { problems.push(where + ': outside requests ' + siteRequests.join(', ')); }
			if (siteErrors.length) { problems.push(where + ': errors ' + siteErrors.join(' / ')); }
			var heavy = await sitePage.evaluate(function () {
				var bad = [];
				var all = document.querySelectorAll('body *');
				for (var i = 0; i < all.length; i++) {
					var own = '';
					for (var n = all[i].firstChild; n; n = n.nextSibling) { if (n.nodeType === 3) { own += n.textContent.trim(); } }
					if (!own || !all[i].getClientRects().length) { continue; }
					var style = getComputedStyle(all[i]);
					if (parseFloat(style.fontSize) >= 20 && style.fontWeight !== '300') { bad.push('"' + own.slice(0, 24) + '" ' + style.fontSize + ' at ' + style.fontWeight); }
				}
				return bad;
			});
			if (heavy.length) { problems.push(where + ': text of 20px or more not at weight 300: ' + heavy.slice(0, 4).join(', ')); }
			if (js === 1 && pageWidths[pw] === 1366) {
				var head = await sitePage.evaluate(function (tags) {
					var out = {};
					for (var i = 0; i < tags.length; i++) {
						if (tags[i][1] === 'document.title') { out[tags[i][0]] = document.title; continue; }
						var node = document.querySelector(tags[i][1]);
						out[tags[i][0]] = node ? (node.getAttribute('content') || node.getAttribute('href') || '') : '';
					}
					return out;
				}, TAGS);
				for (var tg = 0; tg < TAGS.length; tg++) {
					if (!head[TAGS[tg][0]]) { problems.push(site.file + ': no ' + TAGS[tg][0]); }
				}
				var expected = HOST + (site.file === 'index.html' ? '' : site.file);
				if (head.canonical !== expected || head['og:url'] !== expected) { problems.push(site.file + ': canonical ' + head.canonical + ', expected ' + expected); }
				if (head['og:image'] !== HOST + 'og.png' || head['twitter:card'] !== 'summary_large_image') { problems.push(site.file + ': og:image ' + head['og:image'] + ', twitter:card ' + head['twitter:card']); }
				/* links: every relative link names a file of dist/ and, with a #, an id on that page */
				var links = await sitePage.evaluate(function () {
					var out = [];
					var list = document.querySelectorAll('a[href]');
					for (var i = 0; i < list.length; i++) { out.push(list[i].getAttribute('href')); }
					return out;
				});
				var outside = { maker: false, repository: false };
				for (var ln = 0; ln < links.length; ln++) {
					var href = links[ln];
					if (href === MAKER_URL) { outside.maker = true; }
					if (href === REPOSITORY) { outside.repository = true; }
					if (/^(https?:|mailto:)/.test(href)) { continue; }
					linksChecked++;
					var parts = href.split('#');
					var target = parts[0] || site.file;
					if (!existsSync(HERE + 'dist/' + target)) { problems.push(site.file + ': link to ' + href + ' finds no file'); continue; }
					if (parts[1] && /\.html$/.test(target)) {
						var targetHtml = readFileSync(HERE + 'dist/' + target, 'utf8');
						if (targetHtml.indexOf('id="' + parts[1] + '"') === -1) { problems.push(site.file + ': link to ' + href + ' finds no id ' + parts[1]); }
					}
				}
				if (!outside.maker || !outside.repository) { problems.push(site.file + ': no link to ' + (outside.maker ? REPOSITORY : MAKER_URL)); }
				var nofollow = await sitePage.evaluate(function () { return document.querySelectorAll('a[rel~="nofollow"]').length; });
				if (nofollow) { problems.push(site.file + ': ' + nofollow + ' links with rel="nofollow"'); }
				if (site.file === 'use.html') {
					var addresses = await sitePage.evaluate(function () {
						var out = [];
						var list = document.querySelectorAll('code');
						for (var i = 0; i < list.length; i++) { if (/mako-icons\.css"|^\S*svg\/house\.svg$/.test(list[i].textContent)) { out.push(list[i].textContent); } }
						return out;
					});
					for (var ad = 0; ad < addresses.length; ad++) {
						if (addresses[ad].indexOf(HOST) === -1) { problems.push('use.html: a code line is not a full address: ' + addresses[ad]); }
					}
					if (addresses.length < 2) { problems.push('use.html: expected the stylesheet and file addresses, found ' + addresses.length); }
				}
			}
			await siteContext.close();
		}
	}
	console.log('page ' + site.file + ': widths ' + pageWidths.join(', ') + ', JS on and off');
}
console.log('links between pages checked:', linksChecked);

/* the files a launch needs: LICENSE, the pictures at their sizes, the zip and what is inside it */
function pngSize(path) {
	var buffer = readFileSync(path);
	return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}
var pictures = [['og.png', 1200, 630], ['favicon-32.png', 32, 32], ['apple-touch-icon.png', 180, 180]];
for (var pc = 0; pc < pictures.length; pc++) {
	var picturePath = HERE + 'dist/' + pictures[pc][0];
	if (!existsSync(picturePath)) { problems.push('dist/' + pictures[pc][0] + ' is missing'); continue; }
	var measuredPicture = pngSize(picturePath);
	if (measuredPicture.width !== pictures[pc][1] || measuredPicture.height !== pictures[pc][2]) { problems.push('dist/' + pictures[pc][0] + ' is ' + measuredPicture.width + ' x ' + measuredPicture.height); }
}
if (!existsSync(HERE + 'dist/favicon.svg')) { problems.push('dist/favicon.svg is missing'); }
if (!existsSync(HERE + 'dist/LICENSE') || readFileSync(HERE + 'dist/LICENSE', 'utf8').indexOf('Copyright (c) 2026 Mario Windsor & Co') === -1) { problems.push('dist/LICENSE is missing or has no copyright line'); }

/* open the zip: read the central directory, inflate every file, compare its CRC */
var zipPath = HERE + 'dist/mako-icons-' + VERSION + '.zip';
if (!existsSync(zipPath)) {
	problems.push('the zip ' + zipPath + ' is missing');
} else {
	var zip = readFileSync(zipPath);
	var endAt = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
	var entryCount = zip.readUInt16LE(endAt + 10);
	var at = zip.readUInt32LE(endAt + 16);
	var zipNames = [];
	var bad = 0;
	for (var en = 0; en < entryCount; en++) {
		var crc = zip.readUInt32LE(at + 16);
		var packedSize = zip.readUInt32LE(at + 20);
		var nameLength = zip.readUInt16LE(at + 28);
		var extraLength = zip.readUInt16LE(at + 30);
		var commentLength = zip.readUInt16LE(at + 32);
		var localAt = zip.readUInt32LE(at + 42);
		var entryName = zip.toString('utf8', at + 46, at + 46 + nameLength);
		var dataAt = localAt + 30 + zip.readUInt16LE(localAt + 26) + zip.readUInt16LE(localAt + 28);
		var data = zlib.inflateRawSync(zip.subarray(dataAt, dataAt + packedSize));
		if (crc32(data) !== crc) { bad++; }
		zipNames.push(entryName);
		at += 46 + nameLength + extraLength + commentLength;
	}
	var prefix = 'mako-icons-' + VERSION + '/';
	var svgCount = 0;
	for (var zn = 0; zn < zipNames.length; zn++) { if (/\.svg$/.test(zipNames[zn]) && zipNames[zn].indexOf(prefix + 'svg/') === 0) { svgCount++; } }
	var wanted = [prefix + 'LICENSE', prefix + 'README.txt', prefix + 'mako-icons.css', prefix + 'mako-icons.svg', prefix + 'svg/house.svg', prefix + 'svg/small/house.svg', prefix + 'svg/medium-light/house.svg', prefix + 'svg/large/house.svg'];
	for (var wn = 0; wn < wanted.length; wn++) {
		if (zipNames.indexOf(wanted[wn]) === -1) { problems.push('the zip has no ' + wanted[wn]); }
	}
	var iconCount = Object.keys(JSON.parse(readFileSync(HERE + 'dist/mako-icons.json', 'utf8')).sets).length * JSON.parse(readFileSync(HERE + 'dist/mako-icons.json', 'utf8')).count;
	if (svgCount !== iconCount) { problems.push('the zip holds ' + svgCount + ' svg files, expected ' + iconCount); }
	if (bad) { problems.push('the zip has ' + bad + ' files that do not match their CRC'); }
	console.log('zip: ' + entryCount + ' files, ' + svgCount + ' svg, CRC failures ' + bad + ' | og.png ' + JSON.stringify(pngSize(HERE + 'dist/og.png')));
}

/* the stylesheet route: a text-size class picks the drawing's file and size */
var cdn = await browser.newContext({ viewport: { width: 900, height: 900 } });
var cdnPage = await cdn.newPage();
var cdnErrors = [];
cdnPage.on('pageerror', function (e) { cdnErrors.push(String(e)); });
/* masks are fetched in CORS mode, which file:// refuses, so the files themselves are not loaded here: only the classes are checked */
await cdnPage.goto(pathToFileURL(HERE + 'dist/test-cdn.html').href);
await cdnPage.waitForTimeout(300);
var masks = await cdnPage.evaluate(function () {
	function probe(classes) {
		var span = document.createElement('span');
		span.className = classes;
		document.body.appendChild(span);
		var style = getComputedStyle(span);
		var result = { mask: style.webkitMaskImage || style.maskImage, width: span.getBoundingClientRect().width };
		span.remove();
		return result;
	}
	return { twelve: probe('mako-icon mako-icon-12 mako-icon-house'), plain: probe('mako-icon mako-icon-house'), twenty: probe('mako-icon mako-icon-20 mako-icon-house'), light: probe('mako-icon mako-icon-medium-light mako-icon-house'), large: probe('mako-icon mako-icon-64 mako-icon-house'), switched: probe('mako-icon mako-icon-small mako-icon-house') };
});
console.log('test-cdn: 12', masks.twelve.width + 'px', masks.twelve.mask.replace(/^.*\/svg\//, 'svg/'), '| plain', masks.plain.mask.replace(/^.*\/svg\//, 'svg/'), '| 64', masks.large.width + 'px', masks.large.mask.replace(/^.*\/svg\//, 'svg/'), '| errors', cdnErrors.length);
if (!/svg\/small\/house\.svg/.test(masks.twelve.mask) || Math.abs(masks.twelve.width - 16) > 0.01) { problems.push('test-cdn: mako-icon-12 is ' + masks.twelve.width + 'px with ' + masks.twelve.mask); }
if (!/svg\/house\.svg/.test(masks.plain.mask) || /small|large|light/.test(masks.plain.mask)) { problems.push('test-cdn: mako-icon uses ' + masks.plain.mask); }
if (!/svg\/large\/house\.svg/.test(masks.large.mask) || Math.abs(masks.large.width - 80) > 0.01) { problems.push('test-cdn: mako-icon-64 is ' + masks.large.width + 'px with ' + masks.large.mask); }
if (!/svg\/medium-light\/house\.svg/.test(masks.twenty.mask) || Math.abs(masks.twenty.width - 24) > 0.01) { problems.push('test-cdn: mako-icon-20 is ' + masks.twenty.width + 'px with ' + masks.twenty.mask); }
if (!/svg\/medium-light\/house\.svg/.test(masks.light.mask)) { problems.push('test-cdn: mako-icon-medium-light uses ' + masks.light.mask); }
if (!/svg\/small\/house\.svg/.test(masks.switched.mask)) { problems.push('test-cdn: mako-icon-small uses ' + masks.switched.mask); }
if (cdnErrors.length) { problems.push('test-cdn: ' + cdnErrors.slice(0, 3).join(' / ')); }
await cdnPage.screenshot({ path: SHOTS + 'preview-check-cdn.png', fullPage: true });
await cdn.close();
await browser.close();
if (problems.length) {
	console.log('FAIL');
	for (var i = 0; i < problems.length; i++) { console.log('  ' + problems[i]); }
	process.exit(1);
}
console.log('PASS');
