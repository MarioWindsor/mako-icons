/* ==========================================================================
 * build-preview.mjs: the preview page, dist/index.html (13 Dec 2026), one self-contained page
 * of the Mako icon pack for a phone. Everything is inline; the controls are CSS-only (radio inputs
 * read with body:has), so the page works with JavaScript off. The one script only adds a search box,
 * Copy buttons, and full URLs in the "Use it" code when the page is served over http(s).
 * Line: "Fixed" (default) is the hosted files' line, part of the drawing: 1.5 on the 24 grid, so
 * 1px at 16, 1.25px at 20, 1.5px at 24 (LINE in build.mjs). "Matches text" is the earlier rule.
 * Each small drawing is used up to its own switch point (ICON_SMALL_UP_TO, 16 or 20); the
 * control bar is two rows on a phone; Close returns to the icon that was tapped.
 * build.mjs imports previewHtml(); run on its own it writes dist/index.html only.
 * Run: node build-preview.mjs
 * ========================================================================== */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

var HERE = new URL('.', import.meta.url).pathname;
var sandbox = {};
vm.runInNewContext(readFileSync(HERE + 'glyphs.js', 'utf8') + '\nthis.G = ICON_GLYPHS; this.S = ICON_GLYPHS_SMALL; this.U = ICON_SMALL_UP_TO; this.R = ICON_GROUPS;', sandbox);
var GLYPHS = sandbox.G;
var SMALL = sandbox.S;
var GROUPS = sandbox.R;
var UP_TO = sandbox.U;
var VERSION = JSON.parse(readFileSync(HERE + 'package.json', 'utf8')).version;

/* The fixed line, in 24-grid units, and the dot multiples (the same values as build.mjs) */
var FIXED_LINE = 1.5;
var DOT = 1.8;
var DOT_LARGE = 2.4;
function units(value) {
	return String(Math.round(value * 100) / 100);
}

function escapeHtml(text) {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

var WRAP = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

function svg(inner, cls) {
	return '<svg class="icon' + (cls ? ' ' + cls : '') + '" ' + WRAP + ' aria-hidden="true" focusable="false">' + inner + '</svg>';
}

/* An icon that follows the Size control: with a small drawing, both are embedded and CSS picks one;
   up20 marks a small drawing that is also used at 20 */
function icon(name, extra) {
	var more = extra ? ' ' + extra : '';
	if (SMALL[name]) {
		var up = UP_TO[name] === 20 ? ' up20' : '';
		return svg(GLYPHS[name], 'ic-def hs' + up + more) + svg(SMALL[name], 'ic-sm hs' + up + more);
	}
	return svg(GLYPHS[name], more.trim());
}

var total = Object.keys(GLYPHS).length;
var smallCount = Object.keys(SMALL).length;

var css = [
'*{box-sizing:border-box}',
'html{-webkit-text-size-adjust:100%;scroll-behavior:auto}',
'body{--p:16px;--small:14px;--line:calc(var(--p) * 0.085);--icon-stroke:var(--line);--sz:24px;',
'--font:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
'--bg:#fff;--ink:#141414;--muted:#6b6b6b;--panel:#f4f4f4;--rule:#dcdcdc;--on-ink:#fff;color-scheme:light;',
'margin:0;background:var(--bg);color:var(--ink);font-family:var(--font);font-size:var(--p);line-height:1.4}',
'@media (min-width:1000px){body{--p:14px;--small:12px}}',
'@media (prefers-color-scheme:dark){body:has(#t-sys:checked){--bg:#121212;--ink:#f2f2f2;--muted:#a3a3a3;--panel:#1f1f1f;--rule:#383838;--on-ink:#121212;color-scheme:dark}}',
'body:has(#t-dark:checked){--bg:#121212;--ink:#f2f2f2;--muted:#a3a3a3;--panel:#1f1f1f;--rule:#383838;--on-ink:#121212;color-scheme:dark}',
'body:has(#s-16:checked){--sz:16px}body:has(#s-20:checked){--sz:20px}',
'.ctl{position:absolute;opacity:0;pointer-events:none}',
/* the icon, as the pack does it */
'.icon{display:inline-block;flex:none;vertical-align:middle;width:var(--sz);height:var(--sz)}',
/* Fixed (the default): the line is part of the drawing and scales with the icon */
'.icon *{stroke-width:' + units(FIXED_LINE) + '}',
'.icon .icon-dot{stroke-width:' + units(FIXED_LINE * DOT) + '}',
'.icon .icon-dot-large{stroke-width:' + units(FIXED_LINE * DOT_LARGE) + '}',
/* Matches text: the line in screen pixels, from the text size */
'body:has(#l-auto:checked) .icon *{vector-effect:non-scaling-stroke;stroke-width:var(--icon-stroke)}',
'body:has(#l-auto:checked) .icon .icon-dot{stroke-width:calc(var(--icon-stroke) * var(--icon-dot,1.8))}',
'body:has(#l-auto:checked) .icon .icon-dot-large{stroke-width:calc(var(--icon-stroke) * var(--icon-dot-large,2.4))}',
'.icon.ic-sm{display:none}',
'body:has(#s-16:checked) .icon.ic-sm{display:inline-block}',
'body:has(#s-16:checked) .icon.ic-def.hs{display:none}',
'body:has(#s-20:checked) .icon.ic-sm.up20{display:inline-block}',
'body:has(#s-20:checked) .icon.ic-def.hs.up20{display:none}',
'.icon-spin{animation:icon-spin .9s linear infinite}',
'@keyframes icon-spin{to{transform:rotate(360deg)}}',
'@media (prefers-reduced-motion:reduce){.icon-spin{animation:none}}',
'a{color:inherit}',
/* header */
'header.top{padding:20px 16px 8px;max-width:1400px;margin:0 auto}',
'h1{margin:0 0 4px;font-size:28px;font-weight:300}',
'.lede{margin:0;color:var(--muted);font-size:var(--small)}',
/* control bar */
'.bar{position:sticky;top:0;z-index:20;background:var(--bg);border-bottom:1px solid var(--rule);padding:4px 12px}',
'.bar-in{max-width:1400px;margin:0 auto;display:flex;flex-wrap:wrap;gap:4px 12px}',
'.grp{display:flex;align-items:center;gap:6px;flex:1 1 0;min-width:0}',
'.grp-wide{flex-basis:100%}',
'.grp-label{flex:none;font-size:var(--small);font-weight:600;color:var(--muted)}',
'.seg{display:flex;flex:1;gap:4px;min-width:0}',
'.seg label{flex:1;display:flex;align-items:center;justify-content:center;min-height:44px;min-width:0;padding:0 4px;border:1px solid var(--rule);border-radius:8px;background:var(--bg);font-size:var(--small);font-weight:600;text-align:center;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}',
'body:has(#s-16:checked) label[for=s-16],body:has(#s-20:checked) label[for=s-20],body:has(#s-24:checked) label[for=s-24],',
'body:has(#l-fixed:checked) label[for=l-fixed],body:has(#l-auto:checked) label[for=l-auto],',
'body:has(#t-sys:checked) label[for=t-sys],body:has(#t-light:checked) label[for=t-light],body:has(#t-dark:checked) label[for=t-dark]{background:var(--ink);border-color:var(--ink);color:var(--on-ink)}',
'body:has(.ctl:focus-visible) .bar{outline:2px solid var(--ink);outline-offset:-2px}',
'@media (min-width:700px){.bar-in{flex-wrap:nowrap;gap:24px}.grp-wide{flex-basis:0}}',
/* main */
'main{max-width:1400px;margin:0 auto;padding:8px 16px 48px}',
'h2{margin:32px 0 12px;font-size:20px;font-weight:300}',
/* Use it */
'.how{display:grid;gap:12px;margin-top:16px}',
'@media (min-width:1000px){.how{grid-template-columns:repeat(3,minmax(0,1fr))}}',
'.how-box{min-width:0;background:var(--panel);border-radius:12px;padding:12px}',
'.how-title{display:flex;align-items:center;gap:8px;margin:0 0 4px;font-size:var(--p);font-weight:600}',
'.how-note{margin:0 0 8px;font-size:var(--small);color:var(--muted)}',
'.how-code{display:flex;align-items:flex-start;gap:8px}',
'.how-code pre{flex:1;min-width:0;margin:0;padding:8px;border:1px solid var(--rule);border-radius:8px;background:var(--bg);overflow-x:auto;font:var(--small)/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;-webkit-user-select:all;user-select:all}',
'.copy{flex:none;min-height:44px;min-width:64px;padding:0 12px;border:1px solid var(--rule);border-radius:8px;background:var(--bg);color:var(--ink);font:600 var(--small) var(--font);cursor:pointer}',
'.how a{color:var(--ink)}',
'.use{display:grid;gap:16px}',
'.use-box{background:var(--panel);border-radius:12px;padding:12px}',
'.use-title{margin:0 0 8px;font-size:var(--small);font-weight:600;color:var(--muted)}',
'@media (min-width:700px){.use{grid-template-columns:1fr 1fr}}',
'.side{display:flex;flex-direction:column}',
'.side div{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 8px;border-radius:8px;font-size:var(--p)}',
'.side div.on{background:var(--bg);font-weight:600}',
'.btns{display:flex;flex-wrap:wrap;gap:8px}',
'.btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:8px;border:1px solid var(--rule);background:var(--bg);color:var(--ink);font:600 var(--p) var(--font)}',
'.btn.pri{background:var(--ink);border-color:var(--ink);color:var(--on-ink)}',
'.btn.quiet{border-color:transparent;background:transparent}',
'.chips{display:flex;flex-wrap:wrap;gap:8px}',
'.chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:16px;border:1px solid var(--rule);background:var(--bg);font-size:var(--small);font-weight:600}',
'.tabbar{display:flex;background:var(--bg);border:1px solid var(--rule);border-radius:12px;overflow:hidden}',
'.tabbar div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:56px;padding:6px 2px;font-size:var(--small);font-weight:600;color:var(--muted)}',
'.tabbar div.on{color:var(--ink)}',
'.spin-row{display:flex;align-items:center;gap:12px;min-height:44px;font-size:var(--small)}',
/* pack grid */
'.group-title{margin:32px 0 12px;font-size:20px;font-weight:300}',
'.group-count{font-size:var(--small);color:var(--muted)}',
'.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
'@media (min-width:500px){.grid{grid-template-columns:repeat(5,minmax(0,1fr))}}',
'@media (min-width:1000px){.grid{grid-template-columns:repeat(8,minmax(0,1fr))}}',
'.cell{scroll-margin-top:128px;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:8px;min-height:88px;padding:16px 4px 10px;border-radius:8px;background:var(--panel);text-decoration:none;color:var(--ink);-webkit-tap-highlight-color:transparent}',
'.cell-icon{display:flex;align-items:center;justify-content:center;min-height:28px}',
'.cell-name{font-size:var(--small);color:var(--muted);text-align:center;overflow-wrap:anywhere;line-height:1.25}',
'.tag{position:absolute;top:4px;right:4px;font-size:10px;font-weight:600;line-height:1;padding:3px 4px;border-radius:4px;border:1px solid var(--rule);color:var(--muted);background:var(--bg)}',
'.search{width:100%;min-height:44px;margin:0 0 8px;padding:0 12px;border:1px solid var(--rule);border-radius:8px;background:var(--bg);color:var(--ink);font:var(--p) var(--font)}',
'[hidden]{display:none!important}',
'footer{max-width:1400px;margin:0 auto;padding:16px 16px 48px;font-size:var(--small);color:var(--muted)}',
/* zoom panels */
'.zoom{display:none;position:fixed;inset:0;z-index:100;overflow:auto;background:var(--bg);color:var(--ink);padding:16px;-webkit-overflow-scrolling:touch}',
'.zoom:target{display:block}',
'.zoom-in{max-width:640px;margin:0 auto}',
'.zoom h3{margin:0 0 16px;font-size:24px;font-weight:300;overflow-wrap:anywhere}',
'.zoom h4{margin:24px 0 8px;font-size:var(--small);font-weight:600;color:var(--muted)}',
'.mag{display:flex;flex-wrap:wrap;align-items:center;gap:16px}',
'.mag-box{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px;border-radius:8px;background:var(--panel)}',
'.mag-box span,.row-cell span{font-size:var(--small);color:var(--muted)}',
'.icon.w72{width:72px;height:72px;--icon-stroke:calc(var(--line) * 3)}',
'.icon.w144{width:144px;height:144px;--icon-stroke:calc(var(--line) * 6)}',
'.row{display:flex;flex-wrap:wrap;gap:12px}',
'.row-cell{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;min-width:72px;padding:12px;border-radius:8px;background:var(--panel)}',
'.icon.f16{width:16px;height:16px}.icon.f20{width:20px;height:20px}.icon.f24{width:24px;height:24px}',
'.close{display:flex;align-items:center;justify-content:center;min-height:52px;margin-top:24px;border-radius:8px;background:var(--ink);color:var(--on-ink);font-weight:600;text-decoration:none}'
].join('\n');

var out = [];
out.push('<!DOCTYPE html>');
out.push('<html lang="en"><head><meta charset="utf-8">');
out.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
out.push('<meta name="color-scheme" content="light dark">');
out.push('<title>Mako icons (preview)</title>');
out.push('<style>' + css + '</style></head><body>');

/* the hidden controls come first so every label and body:has() can find them */
out.push('<input class="ctl" type="radio" name="size" id="s-16"><input class="ctl" type="radio" name="size" id="s-20"><input class="ctl" type="radio" name="size" id="s-24" checked>');
out.push('<input class="ctl" type="radio" name="line" id="l-fixed" checked><input class="ctl" type="radio" name="line" id="l-auto">');
out.push('<input class="ctl" type="radio" name="theme" id="t-sys" checked><input class="ctl" type="radio" name="theme" id="t-light"><input class="ctl" type="radio" name="theme" id="t-dark">');

out.push('<header class="top"><h1>Mako icons</h1><p class="lede">' + total + ' icons, ' + smallCount + ' with a simpler drawing for small sizes (the tag says up to which size). Version ' + VERSION + ', 13 Dec 2026. A working draft, not final.</p>');

/* Use it: the three ways, with code to copy. Paths are relative; the script makes them full URLs
   when the page is served, so the code works when pasted into another site. */
var ways = [
	['1. Any site: the stylesheet', 'Link the stylesheet once, then one class per icon. It takes the text colour and size (1.25em; or add mako-icon-16, -20 or -24).',
		'<link rel="stylesheet" href="mako-icons.css">\n<span class="mako-icon mako-icon-house"></span>', 'mako-icons.css'],
	['2. Same site only: the sprite', 'Host mako-icons.svg on your own site; browsers do not load a sprite from another site.',
		'<svg width="24" height="24" aria-hidden="true"><use href="mako-icons.svg#house"/></svg>', 'mako-icons.svg'],
	['3. Copy a file', 'One file per icon in svg/ (svg/16/ for the simpler small drawings). Paste it inline to style it with CSS.',
		'svg/house.svg', 'svg/house.svg']
];
out.push('<div class="how">');
for (var w = 0; w < ways.length; w++) {
	out.push('<div class="how-box"><p class="how-title">' + icon('house') + ways[w][0] + '</p><p class="how-note">' + escapeHtml(ways[w][1]) + ' <a href="' + ways[w][3] + '">' + ways[w][3] + '</a></p>' +
		'<div class="how-code"><pre><code data-relative>' + escapeHtml(ways[w][2]) + '</code></pre></div></div>');
}
out.push('</div></header>');

out.push('<!-- Controls Section -->');
out.push('<div class="bar"><div class="bar-in">');
out.push('<div class="grp"><span class="grp-label">Size</span><div class="seg"><label for="s-16">16</label><label for="s-20">20</label><label for="s-24">24</label></div></div>');
out.push('<div class="grp"><div class="seg" role="group" aria-label="Theme"><label for="t-sys">Auto</label><label for="t-light">Light</label><label for="t-dark">Dark</label></div></div>');
out.push('<div class="grp grp-wide"><span class="grp-label">Line</span><div class="seg"><label for="l-fixed">Fixed</label><label for="l-auto">Matches text</label></div></div>');
out.push('</div></div>');
out.push('<!-- END: Controls Section -->');

out.push('<main>');
out.push('<!-- In Use Section -->');
out.push('<h2>In use</h2><div class="use">');
var side = [['house', 'Home'], ['calendar', 'Schedule'], ['users', 'Clients'], ['file', 'Notes'], ['settings', 'Settings']];
out.push('<div class="use-box"><p class="use-title">Sidebar rows</p><div class="side">');
for (var i = 0; i < side.length; i++) {
	out.push('<div' + (i === 1 ? ' class="on"' : '') + '>' + icon(side[i][0]) + '<span>' + side[i][1] + '</span></div>');
}
out.push('</div></div>');
out.push('<div class="use-box"><p class="use-title">Buttons</p><div class="btns">');
out.push('<span class="btn pri">' + icon('plus') + 'Add Session</span>');
out.push('<span class="btn">' + icon('send') + 'Send</span>');
out.push('<span class="btn quiet">' + icon('sign-out') + 'Sign Out</span>');
out.push('</div></div>');
var chips = [['check', 'Done'], ['clock', 'Scheduled'], ['circle-slash', 'Cancelled'], ['alert-triangle', 'Overdue']];
out.push('<div class="use-box"><p class="use-title">Status chips</p><div class="chips">');
for (var c = 0; c < chips.length; c++) {
	out.push('<span class="chip">' + icon(chips[c][0]) + chips[c][1] + '</span>');
}
out.push('</div></div>');
var tabs = [['house', 'Home'], ['calendar', 'Schedule'], ['users', 'Clients'], ['file', 'Notes'], ['menu', 'Menu']];
out.push('<div class="use-box"><p class="use-title">Bottom tab bar</p><div class="tabbar">');
for (var t = 0; t < tabs.length; t++) {
	out.push('<div' + (t === 0 ? ' class="on"' : '') + '>' + icon(tabs[t][0]) + '<span>' + tabs[t][1] + '</span></div>');
}
out.push('</div></div>');
out.push('<div class="use-box"><p class="use-title">Loader</p><div class="spin-row">' + icon('loader', 'icon-spin') + '<span>Loading</span></div></div>');
out.push('</div>');
out.push('<!-- END: In Use Section -->');

out.push('<!-- Pack Section -->');
out.push('<h2 id="pack">The whole pack</h2>');
out.push('<div id="packlist">');
for (var g = 0; g < GROUPS.length; g++) {
	var grp = GROUPS[g];
	out.push('<section class="group"><h3 class="group-title">' + grp.title + ' <span class="group-count">' + grp.names.length + '</span></h3><div class="grid">');
	for (var n = 0; n < grp.names.length; n++) {
		var name = grp.names[n];
		out.push('<a class="cell" id="cell-' + name + '" data-name="' + name + '" href="#zoom-' + name + '"><span class="cell-icon">' + icon(name) + '</span><span class="cell-name">' + name + '</span>' + (SMALL[name] ? '<span class="tag" title="Has a simpler drawing up to ' + UP_TO[name] + 'px">' + UP_TO[name] + '</span>' : '') + '</a>');
	}
	out.push('</div></section>');
}
out.push('</div>');
out.push('<!-- END: Pack Section -->');
out.push('</main>');

out.push('<footer>Original drawings for Mako SaaS. The WhatsApp mark is a trademark of its owner, shown here as a product button icon.</footer>');

out.push('<!-- Zoom Section -->');
var done = {};
for (var g2 = 0; g2 < GROUPS.length; g2++) {
	for (var n2 = 0; n2 < GROUPS[g2].names.length; n2++) {
		var nm = GROUPS[g2].names[n2];
		if (done[nm]) { continue; }
		done[nm] = true;
		var z = [];
		z.push('<section class="zoom" id="zoom-' + nm + '" aria-label="' + nm + '"><div class="zoom-in"><h3>' + nm + '</h3>');
		z.push('<h4>Magnified (line and dots scaled too)</h4><div class="mag">');
		z.push('<div class="mag-box">' + svg(GLYPHS[nm], 'w72') + '<span>x3</span></div>');
		if (SMALL[nm]) {
			z.push('<div class="mag-box">' + svg(SMALL[nm], 'w72') + '<span>small x3</span></div>');
		}
		z.push('<div class="mag-box">' + svg(GLYPHS[nm], 'w144') + '<span>x6</span></div></div>');
		z.push('<h4>True size, the line as set above</h4><div class="row">');
		var twenty = SMALL[nm] && UP_TO[nm] === 20;
		if (SMALL[nm]) {
			z.push('<div class="row-cell">' + svg(SMALL[nm], 'f16') + '<span>16 (small)</span></div>');
		} else {
			z.push('<div class="row-cell">' + svg(GLYPHS[nm], 'f16') + '<span>16</span></div>');
		}
		z.push('<div class="row-cell">' + svg(twenty ? SMALL[nm] : GLYPHS[nm], 'f20') + '<span>20' + (twenty ? ' (small)' : '') + '</span></div>');
		z.push('<div class="row-cell">' + svg(GLYPHS[nm], 'f24') + '<span>24</span></div>');
		if (SMALL[nm]) {
			z.push('</div><h4>The default drawing at ' + UP_TO[nm] + ', for comparison (not used there)</h4><div class="row"><div class="row-cell">' + svg(GLYPHS[nm], UP_TO[nm] === 20 ? 'f20' : 'f16') + '<span>default</span></div>');
		}
		z.push('</div><a class="close" href="#cell-' + nm + '">Close</a></div></section>');
		out.push(z.join(''));
	}
}
out.push('<!-- END: Zoom Section -->');

/* The only script: a search box, Copy buttons, and full URLs in the Use it code when served over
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
'\t\t\tbutton.type = "button"; button.className = "copy"; button.textContent = "Copy";',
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
'\tvar box = document.createElement("input");',
'\tbox.type = "search"; box.className = "search"; box.placeholder = "Search icons"; box.setAttribute("aria-label", "Search icons");',
'\tlist.parentNode.insertBefore(box, list);',
'\tvar cells = list.querySelectorAll(".cell");',
'\tvar groups = list.querySelectorAll(".group");',
'\tbox.addEventListener("input", function () {',
'\t\tvar q = box.value.trim().toLowerCase();',
'\t\tfor (var i = 0; i < cells.length; i++) {',
'\t\t\tcells[i].hidden = q !== "" && cells[i].getAttribute("data-name").indexOf(q) === -1;',
'\t\t}',
'\t\tfor (var g = 0; g < groups.length; g++) {',
'\t\t\tvar any = groups[g].querySelector(".cell:not([hidden])");',
'\t\t\tgroups[g].hidden = !any;',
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
