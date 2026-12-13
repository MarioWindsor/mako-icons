/* ==========================================================================
 * build-preview.mjs: the preview page, dist/index.html (0.2.0, 14 Dec 2026), one self-contained
 * page of the Mako icon pack that looks and measures like a Mako SaaS page.
 * Tokens: mako-saas-tokens.css (a marked copy of Mako SaaS 0.2.0's root and theme roles), inlined,
 * so the page makes no request. Every size in the rules below is a token; no px.
 * Controls are CSS-only (radio inputs read with :root:has), so the page works with JavaScript off:
 *   Size   16 small · 20 icon (the default) · 24 grid · 32 large · 64 xlarge, each with its fixed
 *          line (sizes.mjs: 1.5 on the grid, 0.75 at 64; 1, 1.25, 1.5, 2, 2px). 16 shows the small
 *          drawings, each small drawing up to its own switch point (ICON_SMALL_UP_TO).
 *   Theme  Auto (the system) · Light · Dark: the radios join the framework's .theme-light /
 *          .theme-dark selectors.
 * The one script only adds a search field, Copy buttons, and full URLs in the "Use it" code when
 * the page is served over http(s). Close in an icon's panel returns to the icon that was tapped.
 * build.mjs imports previewHtml(); run on its own it writes dist/index.html only.
 * Run: node build-preview.mjs
 * ========================================================================== */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { SIZES, DOT, DOT_LARGE, linePx } from './sizes.mjs';

var HERE = new URL('.', import.meta.url).pathname;
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = ICON_GLYPHS_SMALL; this.U = ICON_SMALL_UP_TO; this.R = ICON_GROUPS;', sandbox);
var GLYPHS = sandbox.G;
var SMALL = sandbox.S;
var GROUPS = sandbox.R;
var UP_TO = sandbox.U;
var VERSION = JSON.parse(readFileSync(HERE + 'package.json', 'utf8')).version;
var DEFAULT_SIZE = 20;

/* the Mako SaaS token for each size (24 is the grid size, a space step, not an icon role) */
var SIZE_TOKEN = { 16: 'var(--icon-small)', 20: 'var(--icon)', 24: 'var(--space-150)', 32: 'var(--icon-large)', 64: 'var(--icon-xlarge)' };

function units(value) {
	return String(Math.round(value * 1000) / 1000);
}

function escapeHtml(text) {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

var WRAP = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

function svg(inner, classes) {
	return '<svg class="icon' + (classes ? ' ' + classes : '') + '" ' + WRAP + ' aria-hidden="true" focusable="false">' + inner + '</svg>';
}

/* the drawing used at a size: the small drawing up to its switch point */
function drawingAt(name, size) {
	if (SMALL[name] && size <= (UP_TO[name] || 16)) {
		return SMALL[name];
	}
	return GLYPHS[name];
}

/* an icon that follows the Size control: with a small drawing, both are embedded and CSS picks one */
function icon(name, extra) {
	var more = extra ? ' ' + extra : '';
	if (SMALL[name]) {
		var upTo = UP_TO[name] === 20 ? ' small-up-to-20' : '';
		return svg(GLYPHS[name], 'icon-default has-small' + upTo + more) + svg(SMALL[name], 'icon-small-drawing has-small' + upTo + more);
	}
	return svg(GLYPHS[name], more.trim());
}

/* an icon at one fixed size, with that size's drawing and line */
function fixedIcon(name, size, extra) {
	return svg(drawingAt(name, size), 'size-' + size + (extra ? ' ' + extra : ''));
}

var total = Object.keys(GLYPHS).length;
var smallCount = Object.keys(SMALL).length;

/* the tokens, with the page's radio inputs added to the framework's theme selectors */
var tokens = readFileSync(HERE + 'mako-saas-tokens.css', 'utf8')
	.replace(':root:not(.theme-light) {', ':root:not(.theme-light, :has(#theme-light:checked)) {')
	.replace(':root.theme-dark {', ':root.theme-dark, :root:has(#theme-dark:checked) {')
	.replace(':root.theme-light {', ':root.theme-light, :root:has(#theme-light:checked) {');

/* the rules each size needs: the switch, a fixed-size icon, the chosen segment, its focus ring */
var sizeRules = [];
for (var z = 0; z < SIZES.length; z++) {
	var entry = SIZES[z];
	var id = 'size-' + entry.size;
	sizeRules.push(':root:has(#' + id + ':checked){--size:' + SIZE_TOKEN[entry.size] + ';--size-line:' + units(entry.line) + '}');
	sizeRules.push('.icon.' + id + '{--icon-size:' + SIZE_TOKEN[entry.size] + ';--icon-line:' + units(entry.line) + '}');
	sizeRules.push(':root:has(#' + id + ':checked) label[for=' + id + ']{background:var(--raised-selected);box-shadow:var(--shadow-raised) var(--shadow);color:var(--ink);font-weight:var(--fontweight-small-text-bold)}');
	sizeRules.push(':root:has(#' + id + ':focus-visible) label[for=' + id + ']{box-shadow:var(--focus-glow)}');
}
var themeRules = [];
var themes = ['auto', 'light', 'dark'];
for (var th = 0; th < themes.length; th++) {
	var themeId = 'theme-' + themes[th];
	themeRules.push(':root:has(#' + themeId + ':checked) label[for=' + themeId + ']{background:var(--raised-selected);box-shadow:var(--shadow-raised) var(--shadow);color:var(--ink);font-weight:var(--fontweight-small-text-bold)}');
	themeRules.push(':root:has(#' + themeId + ':focus-visible) label[for=' + themeId + ']{box-shadow:var(--focus-glow)}');
}

var css = [
'*{box-sizing:border-box}',
'html{-webkit-text-size-adjust:100%}',
'body{margin:0;background:var(--background);color:var(--ink);font-family:var(--font-family);font-size:var(--p);font-weight:var(--fontweight-small-text);line-height:var(--lineheight)}',
'.control{position:absolute;opacity:0;pointer-events:none}',
'[hidden]{display:none!important}',
'a{color:inherit}',
/* the icon: the size and the line come from the Size control, or from a size class */
':root{--size:' + SIZE_TOKEN[DEFAULT_SIZE] + ';--size-line:1.5}',
'.icon{--icon-size:var(--size);--icon-line:var(--size-line);display:inline-block;flex:none;vertical-align:middle;width:var(--icon-size);height:var(--icon-size)}',
'.icon *{stroke-width:var(--icon-line)}',
'.icon .icon-dot{stroke-width:calc(var(--icon-line) * ' + DOT + ')}',
'.icon .icon-dot-large{stroke-width:calc(var(--icon-line) * ' + DOT_LARGE + ')}',
sizeRules.join('\n'),
/* magnified: the 24 drawing enlarged six times, line and all (a magnifier, not a size) */
'.icon.magnified{--icon-size:calc(var(--space-150) * 6);--icon-line:1.5}',
'.icon.icon-small-drawing{display:none}',
':root:has(#size-16:checked) .icon.icon-small-drawing{display:inline-block}',
':root:has(#size-16:checked) .icon.icon-default.has-small{display:none}',
':root:has(#size-20:checked) .icon.icon-small-drawing.small-up-to-20{display:inline-block}',
':root:has(#size-20:checked) .icon.icon-default.has-small.small-up-to-20{display:none}',
'.icon-spin{animation:icon-spin .9s linear infinite}',
'@keyframes icon-spin{to{transform:rotate(360deg)}}',
'@media (prefers-reduced-motion:reduce){.icon-spin{animation:none}}',
/* layout */
'.container{max-width:var(--container-width);margin:0 auto;padding:0 var(--gutter)}',
'header.top{padding-top:var(--gutter);padding-bottom:var(--gutter)}',
'h1{margin:0 0 var(--space-50);font-size:var(--h4);font-weight:var(--fontweight-large-text);line-height:var(--lineheight-tight)}',
'.lede{margin:0 0 var(--gutter);color:var(--muted)}',
'h2{margin:calc(var(--gutter) * 2) 0 var(--space-100);font-size:var(--h5);font-weight:var(--fontweight-large-text);line-height:var(--lineheight-tight)}',
'.top-row{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-50) var(--gutter);margin-bottom:var(--gutter)}',
/* segmented (Mako SaaS field.css): a tonal track, the chosen segment a lifted pill */
'.control-label{flex:none;font-size:var(--label);font-weight:var(--fontweight-small-text-bold);line-height:var(--lineheight-tight);color:var(--muted)}',
'.segmented{display:flex;gap:var(--space-min);padding:var(--space-min);border-radius:var(--radius);background:var(--ink-wash);min-width:0}',
'.segmented label{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:calc(var(--space-button) - var(--space-min) * 2);padding:0 var(--space-50);border-radius:calc(var(--radius) - var(--space-min));color:var(--muted);font-size:var(--label);font-weight:var(--fontweight-small-text);line-height:var(--lineheight-tight);text-align:center;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}',
'.segmented label:hover{color:var(--ink)}',
'.segment-role{font-size:var(--small)}',
themeRules.join('\n'),
/* the size bar: sticky, one control high plus its padding */
'.bar{position:sticky;top:0;z-index:2;background:var(--background);border-bottom:var(--border-width) solid var(--line)}',
'.bar-inner{display:flex;align-items:center;gap:var(--space-50) var(--space-75);padding-top:var(--space-50);padding-bottom:var(--space-50)}',
'.bar .segmented{flex:1}',
'@media (min-width:1000px){.bar .segmented{flex:0 1 auto}.bar .segmented label{min-width:calc(var(--space-button) * 2)}}',
/* the sizes table */
'.table-wrap{overflow-x:auto;margin-bottom:var(--gutter)}',
'table{border-collapse:collapse;font-size:var(--label);line-height:var(--lineheight-tight)}',
'th,td{padding:var(--space-50) var(--space-75) var(--space-50) 0;border-bottom:var(--border-width) solid var(--line);text-align:left;vertical-align:top}',
'th{font-weight:var(--fontweight-small-text-bold);color:var(--muted)}',
'td code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}',
'.cell-note{display:block;font-size:var(--small);color:var(--muted)}',
/* cards: a card grid, tracks of at least one card, a gutter apart */
'.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--card)),1fr));gap:var(--gutter)}',
'.card{min-width:0;padding:var(--space-100);border-radius:var(--radius-large);background:var(--panel)}',
'.card-title{display:flex;align-items:center;gap:var(--space-50);margin:0 0 var(--space-50);font-size:var(--p);font-weight:var(--fontweight-small-text-bold);line-height:var(--lineheight-tight)}',
'.card-note{margin:0 0 var(--space-75);font-size:var(--label);color:var(--muted)}',
'.card-label{margin:0 0 var(--space-75);font-size:var(--label);font-weight:var(--fontweight-small-text-bold);color:var(--muted)}',
'.code-row{display:flex;align-items:flex-start;gap:var(--space-50)}',
'.code-row pre{flex:1;min-width:0;margin:0;padding:var(--space-50) var(--space-75);border:var(--border-width) solid var(--line-2);border-radius:var(--radius);background:var(--surface);overflow-x:auto;font:var(--label)/var(--lineheight) ui-monospace,SFMono-Regular,Menlo,monospace;-webkit-user-select:all;user-select:all}',
/* buttons (Mako SaaS button.css): one control high, label-size text */
'.button{display:inline-flex;flex:none;align-items:center;justify-content:center;gap:var(--space-50);min-height:var(--space-button);padding:0 var(--space-100);border:var(--border-width) solid transparent;border-radius:var(--radius);background:transparent;color:var(--ink);font:inherit;font-size:var(--label);font-weight:var(--fontweight-small-text-bold);line-height:var(--lineheight-tight);text-decoration:none;white-space:nowrap;cursor:pointer}',
'.button-primary{background:var(--accent);color:var(--on-accent);box-shadow:var(--shadow-raised) var(--accent-soft)}',
'.button-secondary{background:var(--ink-wash);border-color:var(--ink-wash-2)}',
'.button-secondary:hover{border-color:var(--ink-soft)}',
'.button-quiet{color:var(--ink-2);padding:0 var(--space-75);font-weight:var(--fontweight-small-text)}',
'.button-full{display:flex;width:100%}',
'.buttons{display:flex;flex-wrap:wrap;gap:var(--space-50)}',
/* fields (Mako SaaS field.css) */
'.field-label{display:block;margin-bottom:var(--space-50);font-size:var(--label);font-weight:var(--fontweight-small-text-bold);line-height:var(--lineheight-tight)}',
'.field{display:block;width:100%;min-height:var(--space-button);padding:0 var(--space-75);border:var(--border-width) solid var(--field);border-radius:var(--radius);background:var(--surface);color:var(--ink);font:inherit;font-size:var(--p)}',
'.field::placeholder{color:var(--muted);opacity:1}',
'.field:focus-visible{border-color:var(--accent-mark)}',
'.search{margin-bottom:var(--gutter)}',
/* in use */
'.side-row{display:flex;align-items:center;gap:var(--space-75);min-height:var(--space-button);padding:0 var(--space-75);border-radius:var(--radius);color:var(--ink-2);font-size:var(--label);line-height:var(--lineheight-tight)}',
'.side-row.is-current{background:var(--surface);color:var(--ink);font-weight:var(--fontweight-small-text-bold)}',
'.chips{display:flex;flex-wrap:wrap;gap:var(--space-50)}',
'.chip{display:inline-flex;align-items:center;gap:var(--space-25);min-height:calc(var(--space-button) - var(--space-50));padding:0 var(--space-75);border:var(--border-width) solid var(--field);border-radius:var(--radius-round);background:var(--surface);font-size:var(--small);white-space:nowrap}',
'.tab-bar{display:flex;border:var(--border-width) solid var(--line-2);border-radius:var(--radius);background:var(--surface);overflow:hidden}',
'.tab-bar-item{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-25);min-height:var(--space-400);color:var(--muted);font-size:var(--small);line-height:var(--lineheight-tight)}',
'.tab-bar-item.is-current{color:var(--ink)}',
'.empty{display:flex;flex-direction:column;align-items:center;gap:var(--space-50);padding:var(--space-100) 0;text-align:center;color:var(--muted)}',
'.empty-title{margin:0;color:var(--ink);font-size:var(--h6);font-weight:var(--fontweight-large-text);line-height:var(--lineheight-tight)}',
'.empty p{margin:0;font-size:var(--label)}',
'.spin-row{display:flex;align-items:center;gap:var(--space-50);min-height:var(--space-button);font-size:var(--label)}',
/* the pack: a divided grid, a fixed count of equal tiles, 4 apart */
'.group-title{margin:var(--gutter) 0 var(--space-75);font-size:var(--h6);font-weight:var(--fontweight-large-text);line-height:var(--lineheight-tight)}',
'.group-count{font-size:var(--small);font-weight:var(--fontweight-small-text);color:var(--muted)}',
'.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-25)}',
'@media (min-width:500px){.tiles{grid-template-columns:repeat(5,minmax(0,1fr))}}',
'@media (min-width:1000px){.tiles{grid-template-columns:repeat(8,minmax(0,1fr))}}',
'@media (min-width:1500px){.tiles{grid-template-columns:repeat(12,minmax(0,1fr))}}',
'.tile{scroll-margin-top:calc(var(--space-button) + var(--space-200));display:flex;flex-direction:column;align-items:center;gap:var(--space-50);padding:var(--space-100) var(--radius) var(--space-75);border-radius:var(--radius);background:var(--panel);color:var(--ink);text-decoration:none;-webkit-tap-highlight-color:transparent}',
'.tile:hover{background:var(--line)}',
'.tile-icon{display:flex;align-items:center;justify-content:center;min-height:var(--size)}',
'.tile-name{font-size:var(--small);line-height:var(--lineheight-tight);color:var(--muted);text-align:center;overflow-wrap:anywhere}',
'.tile-tag{padding:0 var(--space-25);border:var(--border-width) solid var(--line-2);border-radius:var(--space-25);font-size:var(--small);line-height:var(--lineheight-tight);color:var(--muted)}',
'footer{padding-top:var(--gutter);padding-bottom:var(--space-300);font-size:var(--small);color:var(--muted)}',
/* an icon's panel */
'.zoom{display:none;position:fixed;inset:0;z-index:3;overflow:auto;background:var(--background);color:var(--ink);padding:var(--gutter);-webkit-overflow-scrolling:touch}',
'.zoom:target{display:block}',
'.zoom-inner{max-width:calc(var(--card) * 2);margin:0 auto}',
'.zoom h3{margin:0 0 var(--space-100);font-size:var(--h5);font-weight:var(--fontweight-large-text);line-height:var(--lineheight-tight);overflow-wrap:anywhere}',
'.zoom h4{margin:var(--gutter) 0 var(--space-50);font-size:var(--label);font-weight:var(--fontweight-small-text-bold);line-height:var(--lineheight-tight);color:var(--muted)}',
'.boxes{display:flex;flex-wrap:wrap;align-items:stretch;gap:var(--space-50)}',
'.box{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:var(--space-50);min-width:var(--space-400);padding:var(--space-75);border-radius:var(--radius);background:var(--panel)}',
'.box span{font-size:var(--small);line-height:var(--lineheight-tight);color:var(--muted);text-align:center}',
'.close{margin-top:var(--gutter)}'
].join('\n');

var out = [];
out.push('<!DOCTYPE html>');
out.push('<html lang="en"><head><meta charset="utf-8">');
out.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
out.push('<meta name="color-scheme" content="light dark">');
out.push('<title>Mako icons (preview)</title>');
out.push('<style>\n' + tokens + '\n' + css + '\n</style></head><body>');

/* the hidden controls come first; :root:has() reads them wherever their labels are */
var sizeInputs = '';
for (var si = 0; si < SIZES.length; si++) {
	sizeInputs += '<input class="control" type="radio" name="size" id="size-' + SIZES[si].size + '"' + (SIZES[si].size === DEFAULT_SIZE ? ' checked' : '') + '>';
}
out.push(sizeInputs);
out.push('<input class="control" type="radio" name="theme" id="theme-auto" checked><input class="control" type="radio" name="theme" id="theme-light"><input class="control" type="radio" name="theme" id="theme-dark">');

out.push('<header class="top container"><h1>Mako icons</h1><p class="lede">' + total + ' line icons on a 24 grid, made for Mako SaaS; ' + smallCount + ' have a simpler drawing for 16px. Version ' + VERSION + ', 14 Dec 2026. A working draft, not final.</p>');
out.push('<div class="top-row"><span class="control-label">Theme</span><div class="segmented" role="group" aria-label="Theme"><label for="theme-auto">Auto</label><label for="theme-light">Light</label><label for="theme-dark">Dark</label></div></div>');

/* the sizes */
var rows = [];
for (var r = 0; r < SIZES.length; r++) {
	var row = SIZES[r];
	var drawing = row.drawing === 'small' ? 'small, where the icon has one' : 'default';
	rows.push('<tr><td>' + row.size + '</td><td>' + (row.role ? '<code>' + row.role + '</code>' : 'the grid') + '</td><td>' + units(linePx(row)) + 'px<span class="cell-note">' + units(row.line) + ' on the grid</span></td><td>' + drawing + '<span class="cell-note">mako-icon-' + row.size + '</span></td></tr>');
}
out.push('<div class="table-wrap"><table><thead><tr><th>Size</th><th>Mako SaaS</th><th>Line</th><th>Drawing, class</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>');

/* Use it: the three ways, with code to copy. Paths are relative; the script makes them full URLs
   when the page is served, so the code works when pasted into another site. */
var ways = [
	['1. Any site: the stylesheet', 'Link the stylesheet once, then one class per icon. It takes the text colour; 1.25em by default (20 beside 16px text), or a size class: mako-icon-16, -20, -24, -32, -64.',
		'<link rel="stylesheet" href="mako-icons.css">\n<span class="mako-icon mako-icon-house"></span>\n<span class="mako-icon mako-icon-64 mako-icon-house"></span>', 'mako-icons.css'],
	['2. Same site only: the sprite', 'Host mako-icons.svg on your own site; browsers do not load a sprite from another site. Symbols: house, house-16 (small drawings), house-64.',
		'<svg width="20" height="20" aria-hidden="true"><use href="mako-icons.svg#house"/></svg>', 'mako-icons.svg'],
	['3. Copy a file', 'One file per icon in svg/; svg/16/ for the small drawings, svg/64/ for 64px. Paste it inline to style it with CSS.',
		'svg/house.svg', 'svg/house.svg']
];
out.push('<div class="cards">');
for (var w = 0; w < ways.length; w++) {
	out.push('<div class="card"><p class="card-title">' + fixedIcon('house', 20) + ways[w][0] + '</p><p class="card-note">' + escapeHtml(ways[w][1]) + ' <a href="' + ways[w][3] + '">' + ways[w][3] + '</a></p>' +
		'<div class="code-row"><pre><code data-relative>' + escapeHtml(ways[w][2]) + '</code></pre></div></div>');
}
out.push('</div></header>');

out.push('<!-- Controls Section -->');
var segments = '';
for (var sg = 0; sg < SIZES.length; sg++) {
	segments += '<label for="size-' + SIZES[sg].size + '">' + SIZES[sg].size + '<span class="segment-role">' + SIZES[sg].label + '</span></label>';
}
out.push('<div class="bar"><div class="bar-inner container"><span class="control-label">Size</span><div class="segmented" role="group" aria-label="Size">' + segments + '</div></div></div>');
out.push('<!-- END: Controls Section -->');

out.push('<main class="container">');
out.push('<!-- In Use Section -->');
out.push('<h2>In use, at Mako SaaS sizes</h2><div class="cards">');
var side = [['house', 'Home'], ['calendar', 'Schedule'], ['users', 'Clients'], ['file', 'Notes'], ['settings', 'Settings']];
out.push('<div class="card"><p class="card-label">Sidebar rows, icon 20</p>');
for (var i = 0; i < side.length; i++) {
	out.push('<div class="side-row' + (i === 1 ? ' is-current' : '') + '">' + fixedIcon(side[i][0], 20) + '<span>' + side[i][1] + '</span></div>');
}
out.push('</div>');
out.push('<div class="card"><p class="card-label">Buttons, icon 20</p><div class="buttons">');
out.push('<span class="button button-primary">' + fixedIcon('plus', 20) + 'Add Session</span>');
out.push('<span class="button button-secondary">' + fixedIcon('send', 20) + 'Send</span>');
out.push('<span class="button button-quiet">' + fixedIcon('sign-out', 20) + 'Sign Out</span>');
out.push('</div></div>');
var chips = [['check', 'Done'], ['clock', 'Scheduled'], ['circle-slash', 'Cancelled'], ['alert-triangle', 'Overdue']];
out.push('<div class="card"><p class="card-label">Status chips, icon 16</p><div class="chips">');
for (var c = 0; c < chips.length; c++) {
	out.push('<span class="chip">' + fixedIcon(chips[c][0], 16) + chips[c][1] + '</span>');
}
out.push('</div></div>');
var tabs = [['house', 'Home'], ['calendar', 'Schedule'], ['users', 'Clients'], ['file', 'Notes'], ['menu', 'Menu']];
out.push('<div class="card"><p class="card-label">Bottom tab bar, icon 20</p><div class="tab-bar">');
for (var t = 0; t < tabs.length; t++) {
	out.push('<div class="tab-bar-item' + (t === 0 ? ' is-current' : '') + '">' + fixedIcon(tabs[t][0], 20) + '<span>' + tabs[t][1] + '</span></div>');
}
out.push('</div></div>');
out.push('<div class="card"><p class="card-label">Empty state, icon 64</p><div class="empty">' + fixedIcon('calendar', 64) + '<p class="empty-title">No sessions yet</p><p>Add the first one from the Schedule.</p></div></div>');
out.push('<div class="card"><p class="card-label">Loader, icon 20</p><div class="spin-row">' + fixedIcon('loader', 20, 'icon-spin') + '<span>Loading</span></div></div>');
out.push('</div>');
out.push('<!-- END: In Use Section -->');

out.push('<!-- Pack Section -->');
out.push('<h2 id="pack">The whole pack, at the size above</h2>');
out.push('<div id="packlist">');
for (var g = 0; g < GROUPS.length; g++) {
	var group = GROUPS[g];
	out.push('<section class="group"><h3 class="group-title">' + group.title + ' <span class="group-count">' + group.names.length + '</span></h3><div class="tiles">');
	for (var n = 0; n < group.names.length; n++) {
		var name = group.names[n];
		out.push('<a class="tile" id="cell-' + name + '" data-name="' + name + '" href="#zoom-' + name + '"><span class="tile-icon">' + icon(name) + '</span><span class="tile-name">' + name + '</span>' + (SMALL[name] ? '<span class="tile-tag" title="Has a simpler drawing, used up to ' + UP_TO[name] + 'px">small at ' + UP_TO[name] + '</span>' : '') + '</a>');
	}
	out.push('</div></section>');
}
out.push('</div>');
out.push('<!-- END: Pack Section -->');
out.push('</main>');

out.push('<footer class="container">Original drawings for Mako SaaS. The WhatsApp mark is a trademark of its owner, shown here as a product button icon.</footer>');

out.push('<!-- Zoom Section -->');
var done = {};
for (var g2 = 0; g2 < GROUPS.length; g2++) {
	for (var n2 = 0; n2 < GROUPS[g2].names.length; n2++) {
		var nm = GROUPS[g2].names[n2];
		if (done[nm]) { continue; }
		done[nm] = true;
		var z2 = [];
		z2.push('<section class="zoom" id="zoom-' + nm + '" aria-label="' + nm + '"><div class="zoom-inner"><h3>' + nm + '</h3>');
		z2.push('<h4>The five sizes, each with its line</h4><div class="boxes">');
		for (var b = 0; b < SIZES.length; b++) {
			var e = SIZES[b];
			var small = SMALL[nm] && e.size <= (UP_TO[nm] || 16);
			z2.push('<div class="box">' + fixedIcon(nm, e.size) + '<span>' + e.size + ' ' + e.label + (small ? ', small drawing' : '') + '<br>' + units(linePx(e)) + 'px</span></div>');
		}
		z2.push('</div>');
		z2.push('<h4>Magnified 6× (the 24 drawing enlarged, line and all)</h4><div class="boxes">');
		z2.push('<div class="box">' + svg(GLYPHS[nm], 'magnified') + '<span>default</span></div>');
		if (SMALL[nm]) {
			z2.push('<div class="box">' + svg(SMALL[nm], 'magnified') + '<span>small</span></div>');
			z2.push('</div><h4>The default drawing at ' + UP_TO[nm] + ', for comparison (not used there)</h4><div class="boxes"><div class="box">' + svg(GLYPHS[nm], 'size-' + UP_TO[nm]) + '<span>default</span></div>');
		}
		z2.push('</div><a class="button button-primary button-full close" href="#cell-' + nm + '">Close</a></div></section>');
		out.push(z2.join(''));
	}
}
out.push('<!-- END: Zoom Section -->');

/* The only script: a search field, Copy buttons, and full URLs in the Use it code when served over
   http(s). Without JavaScript none of them show and nothing is lost (the code can still be selected). */
var script = [
'(function () {',
'\tvar codes = document.querySelectorAll("code[data-relative]");',
'\tvar served = location.protocol === "http:" || location.protocol === "https:";',
'\tvar base = location.href.replace(/[#?].*$/, "").replace(/[^\\/]*$/, "");',
'\tfor (var c = 0; c < codes.length; c++) {',
'\t\tif (served) {',
'\t\t\tcodes[c].textContent = codes[c].textContent.replace(/href="(mako-icons\\.css)"/, "href=\\"" + base + "$1\\"").replace(/^svg\\//, base + "svg/");',
'\t\t}',
'\t\tif (navigator.clipboard) {',
'\t\t\tvar button = document.createElement("button");',
'\t\t\tbutton.type = "button"; button.className = "button button-secondary copy"; button.textContent = "Copy";',
'\t\t\tbutton.addEventListener("click", copyCode);',
'\t\t\tcodes[c].parentNode.parentNode.appendChild(button);',
'\t\t}',
'\t}',
'\tfunction copyCode(event) {',
'\t\tvar button = event.currentTarget;',
'\t\tvar text = button.parentNode.querySelector("code").textContent;',
'\t\tnavigator.clipboard.writeText(text).then(function () { button.textContent = "Copied"; }, function () { button.textContent = "Select"; });',
'\t\tsetTimeout(function () { button.textContent = "Copy"; }, 1600);',
'\t}',
'\tvar list = document.getElementById("packlist");',
'\tif (!list) { return; }',
'\tvar wrap = document.createElement("div");',
'\twrap.className = "search";',
'\tvar label = document.createElement("label");',
'\tlabel.className = "field-label"; label.htmlFor = "search-icons"; label.textContent = "Search icons";',
'\tvar box = document.createElement("input");',
'\tbox.type = "search"; box.id = "search-icons"; box.className = "field"; box.placeholder = "A name, e.g. calendar";',
'\twrap.appendChild(label); wrap.appendChild(box);',
'\tlist.parentNode.insertBefore(wrap, list);',
'\tvar cells = list.querySelectorAll(".tile");',
'\tvar groups = list.querySelectorAll(".group");',
'\tbox.addEventListener("input", function () {',
'\t\tvar q = box.value.trim().toLowerCase();',
'\t\tfor (var i = 0; i < cells.length; i++) {',
'\t\t\tcells[i].hidden = q !== "" && cells[i].getAttribute("data-name").indexOf(q) === -1;',
'\t\t}',
'\t\tfor (var g = 0; g < groups.length; g++) {',
'\t\t\tgroups[g].hidden = !groups[g].querySelector(".tile:not([hidden])");',
'\t\t}',
'\t});',
'})();'
].join('\n');
out.push('<script>' + script + '</script>');
out.push('</body></html>');

export function previewHtml() {
	return out.join('\n');
}

/* Run on its own: write dist/index.html only (build.mjs writes the rest) */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	mkdirSync(HERE + 'dist', { recursive: true });
	writeFileSync(HERE + 'dist/index.html', previewHtml());
	console.log('preview built:', total, 'icons,', smallCount, 'small drawings');
}
