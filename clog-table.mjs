/* ==========================================================================
 * clog-table.mjs: prints the clear-space test (clog.mjs) for a glyph file, and writes it as JSON.
 * Run: node clog-table.mjs [glyphs.js] [out.json]   (e.g. glyphs-round2.js for the "before" of round 3)
 * ========================================================================== */
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { launch } from './tools/browser.mjs';
import { clogTest } from './clog.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var file = process.argv[2] || 'glyphs.js';
var out = process.argv[3] || '';
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + file, 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = typeof ICON_GLYPHS_SMALL === "undefined" ? {} : ICON_GLYPHS_SMALL; this.U = typeof ICON_SMALL_UP_TO === "undefined" ? {} : ICON_SMALL_UP_TO;', sandbox);
var browser = await launch();
var page = await browser.newPage();
var results = await clogTest(page, sandbox.G, sandbox.S, sandbox.U);
await browser.close();
console.log('icon'.padEnd(22), 'size', 'line', 'what', 'px');
for (var i = 0; i < results.length; i++) {
	var r = results[i];
	console.log((r.name + (r.small ? ' (small)' : '')).padEnd(22), String(r.size).padEnd(4), String(r.line).padEnd(4), r.what.padEnd(4), r.px);
}
console.log('failures:', results.length);
if (out) {
	writeFileSync(HERE + out, JSON.stringify(results, null, '\t'));
}
