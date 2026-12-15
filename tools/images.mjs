/* ==========================================================================
 * tools/images.mjs: the site's pictures, drawn in headless Chrome (0.3.0, 16 Dec 2026).
 *   page/images/og.png               1200 x 630, the Open Graph and Twitter card image
 *   page/images/favicon-32.png       32 x 32, the favicon for browsers without SVG favicons
 *   page/images/apple-touch-icon.png 180 x 180, the home-screen icon
 * The OG image is the opening sentence of the site, set at 64 px weight 300 with three icons from the
 * large set inline, on the site's light ground, with the name, the count and the address. Nothing is
 * closer to an edge than 80 px, so a crop to a square-ish preview keeps the words.
 * build-site.mjs copies the three files into dist/. Run: node tools/images.mjs (npm run images)
 * ========================================================================== */
import { readFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';
import { launch } from './browser.mjs';
import { LINES, DOT, DOT_LARGE, sizeEntry } from '../sizes.mjs';
import { faviconSvg } from '../build-site.mjs';

var ROOT = new URL('..', import.meta.url).pathname;
var OUT = ROOT + 'page/images/';
mkdirSync(OUT, { recursive: true });
var sandbox = {};
vm.runInNewContext(readFileSync(ROOT + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.L = ICON_GLYPHS_LARGE;', sandbox);
var GLYPHS = sandbox.G;
var LARGE = sandbox.L;
var VERSION = JSON.parse(readFileSync(ROOT + 'package.json', 'utf8')).version;
var COUNT = Object.keys(GLYPHS).length;
var INK = '#1f1f1f';
var PAPER = '#fefefe';
var MUTED = '#6b6b6b';

function icon(name, entry) {
	var markup = LARGE[name] || GLYPHS[name];
	var line = LINES[entry.set];
	markup = markup.replace(/class="icon-dot"/g, 'class="icon-dot" stroke-width="' + (line * DOT) + '"').replace(/class="icon-dot-large"/g, 'class="icon-dot-large" stroke-width="' + (line * DOT_LARGE) + '"');
	return '<svg viewBox="0 0 24 24" width="' + entry.icon + '" height="' + entry.icon + '" fill="none" stroke="currentColor" stroke-width="' + line + '" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:' + entry.center + 'px;margin-block:-' + (entry.icon / 2) + 'px">' + markup + '</svg>';
}

var big = sizeEntry(64);
var og = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
	'*{box-sizing:border-box}html,body{margin:0}' +
	'body{width:1200px;height:630px;background:' + PAPER + ';color:' + INK + ';font-family:system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;padding:80px 96px 72px;display:flex;flex-direction:column;justify-content:space-between}' +
	'h1{margin:auto 0;font-size:64px;line-height:1.25;font-weight:300}' +
	'.foot{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid #e6e6e6;padding-top:24px;font-size:24px;font-weight:300}' +
	'.name{font-weight:600;font-size:24px}.muted{color:' + MUTED + '}' +
	'</style></head><body>' +
	'<h1>Icons ' + icon('sparkle', big) + ' that sit in a line ' + icon('house', big) + '<br>the way letters ' + icon('pencil', big) + ' do.</h1>' +
	'<div class="foot"><span><span class="name">Mako Icons</span> <span class="muted">' + COUNT + ' free line icons · MIT</span></span><span class="muted">mako-icons.netlify.app</span></div>' +
	'</body></html>';

var touch = '<!DOCTYPE html><html><head><style>html,body{margin:0}body{width:180px;height:180px;background:' + PAPER + ';display:grid;place-items:center;color:' + INK + '}</style></head><body>' +
	'<svg viewBox="0 0 24 24" width="120" height="120" fill="none" stroke="currentColor" stroke-width="' + LINES.large + '" stroke-linecap="round" stroke-linejoin="round">' + (LARGE.house || GLYPHS.house) + '</svg></body></html>';

var favicon = '<!DOCTYPE html><html><head><style>html,body{margin:0;background:transparent}</style></head><body>' + faviconSvg().replace('<svg ', '<svg width="32" height="32" ') + '</body></html>';

var browser = await launch();
async function shoot(html, width, height, file, transparent) {
	var page = await browser.newPage({ viewport: { width: width, height: height }, deviceScaleFactor: 1 });
	await page.setContent(html);
	await page.screenshot({ path: OUT + file, omitBackground: Boolean(transparent) });
	await page.close();
	console.log('image written: page/images/' + file + ' ' + width + ' x ' + height);
}
await shoot(og, 1200, 630, 'og.png');
await shoot(touch, 180, 180, 'apple-touch-icon.png');
await shoot(favicon, 32, 32, 'favicon-32.png', true);
await browser.close();
