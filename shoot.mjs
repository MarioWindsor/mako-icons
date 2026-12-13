/* ==========================================================================
 * shoot.mjs: one PNG per group at a 1.36 px line (16, 20, 24), and one PNG per
 * group of the 96 px grid view, into shots/. Run: node shoot.mjs [scale]
 * ========================================================================== */

import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch } from './tools/browser.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var SCALE = Number(process.argv[2] || 2);
var OUT = process.argv[3] || HERE + 'shots/';
mkdirSync(OUT, { recursive: true });

function slug(text) {
	return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

var browser = await launch();
var context = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: SCALE });
var page = await context.newPage();
var errors = [];
page.on('console', function (m) { if (m.type() === 'error') { errors.push(m.text()); } });
page.on('pageerror', function (e) { errors.push(String(e)); });
await page.goto(pathToFileURL(HERE + 'index.html').href);
await page.getByRole('button', { name: '1.36', exact: true }).click();

var titles = await page.$$eval('.pack-group h2', function (nodes) {
	var list = [];
	for (var i = 0; i < nodes.length; i++) { list.push(nodes[i].firstChild.textContent.trim()); }
	return list;
});
for (var i = 0; i < titles.length; i++) {
	var name = String(i + 1).padStart(2, '0') + '-' + slug(titles[i]);
	await page.getByRole('button', { name: 'Sizes', exact: true }).click();
	await page.locator('#group-' + i).screenshot({ path: OUT + name + '-sizes.png' });
	await page.getByRole('button', { name: 'Grid', exact: true }).click();
	await page.locator('#group-' + i).screenshot({ path: OUT + name + '-grid.png' });
}
console.log('shots:', titles.length * 2, 'console errors:', errors.length, errors.slice(0, 3).join(' / '));
await browser.close();
