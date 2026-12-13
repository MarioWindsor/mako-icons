/* ==========================================================================
 * Mako icons: builds the contact sheet (index.html) from ICON_GLYPHS and ICON_GROUPS, and wires
 * the view and theme controls.
 * Sizes view: every icon at the five sizes the pack serves, each with the fixed line written on
 * the svg as the hosted files carry it (PACK_SIZES mirrors sizes.mjs; check.mjs measures it).
 * Grid view: 96 over the 24 grid, the line at the 2px cap (0.5 on the grid).
 * Theme: Auto (the system), Light or Dark (the framework's .theme-light / .theme-dark on <html>).
 * ========================================================================== */

var PACK_SIZES = [
	{ size: 16, label: 'small', line: 1.5 },
	{ size: 20, label: 'icon', line: 1.5 },
	{ size: 24, label: 'grid', line: 1.5 },
	{ size: 32, label: 'large', line: 1.5 },
	{ size: 64, label: 'xlarge', line: 0.75 }
];
var PACK_GRID = { size: 96, line: 0.5 };
var PACK_DOT = 1.8;
var PACK_DOT_LARGE = 2.4;

function packUnits(value) {
	return String(Math.round(value * 100) / 100);
}

/* an icon with a small drawing (ICON_GLYPHS_SMALL) uses it up to its switch point (ICON_SMALL_UP_TO, 16 or 20);
   the line and the dots are written on the svg, as in the hosted files */
function packIcon(name, size, line) {
	var markup = ICON_GLYPHS[name];
	if (ICON_GLYPHS_SMALL[name] && size <= (ICON_SMALL_UP_TO[name] || 16)) {
		markup = ICON_GLYPHS_SMALL[name];
	}
	markup = markup
		.replace(/class="icon-dot"/g, 'class="icon-dot" stroke-width="' + packUnits(line * PACK_DOT) + '"')
		.replace(/class="icon-dot-large"/g, 'class="icon-dot-large" stroke-width="' + packUnits(line * PACK_DOT_LARGE) + '"');
	return '<svg class="icon" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="' + packUnits(line) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-name="' + name + '" data-size="' + size + '">' + markup + '</svg>';
}

/* The 24 grid, the four keylines and the 2..22 safe area, drawn under the icon */
function packGuides() {
	var lines = '';
	for (var i = 1; i < 24; i++) {
		lines += 'M' + i + ' 0V24M0 ' + i + 'H24';
	}
	var keys = '<circle class="guide-key" cx="12" cy="12" r="10"/>' +
		'<circle class="guide-key" cx="12" cy="12" r="9"/>' +
		'<rect class="guide-key" x="3" y="3" width="18" height="18"/>' +
		'<rect class="guide-key" x="4" y="2" width="16" height="20"/>' +
		'<rect class="guide-key" x="2" y="4" width="20" height="16"/>';
	return '<svg class="pack-guides" viewBox="0 0 24 24" aria-hidden="true">' +
		'<path class="guide-grid" d="' + lines + '"/>' + keys +
		'<rect class="guide-safe" x="2" y="2" width="20" height="20"/></svg>';
}

function packBuild() {
	var guides = packGuides();
	var html = '';
	var total = 0;
	for (var g = 0; g < ICON_GROUPS.length; g++) {
		var group = ICON_GROUPS[g];
		var sizes = '';
		var tiles = '';
		for (var n = 0; n < group.names.length; n++) {
			var name = group.names[n];
			var icons = '';
			for (var s = 0; s < PACK_SIZES.length; s++) {
				icons += packIcon(name, PACK_SIZES[s].size, PACK_SIZES[s].line);
			}
			sizes += '<div class="pack-cell"><div class="pack-cell-icons">' + icons + '</div><div class="pack-cell-name">' + name + '</div></div>';
			tiles += '<div class="pack-tile"><div class="pack-stage">' + guides + packIcon(name, PACK_GRID.size, PACK_GRID.line) + '</div><div class="pack-cell-name">' + name + '</div></div>';
			total++;
		}
		html += '<section class="pack-group" id="group-' + g + '"><h2>' + group.title + ' <span class="pack-count">' + group.names.length + '</span></h2>' +
			'<div class="pack-sizes">' + sizes + '</div><div class="pack-grid">' + tiles + '</div></section>';
	}
	document.getElementById('pack').innerHTML = html;
	document.getElementById('pack-count').textContent = total + ' icons';
	var legend = [];
	for (var l = 0; l < PACK_SIZES.length; l++) {
		var entry = PACK_SIZES[l];
		legend.push(entry.size + ' ' + entry.label + ' (line ' + packUnits(entry.size * entry.line / 24) + 'px)');
	}
	document.getElementById('pack-lede').textContent = 'Sizes view, left to right: ' + legend.join(' · ') + '. Grid view: 96 over the 24 grid, line 2px (the cap).';
}

function packPick(attribute, value) {
	var buttons = document.querySelectorAll('[' + attribute + ']');
	for (var i = 0; i < buttons.length; i++) {
		buttons[i].setAttribute('aria-pressed', buttons[i].getAttribute(attribute) === value ? 'true' : 'false');
	}
}

function packSetTheme(value) {
	packPick('data-theme-pick', value);
	document.documentElement.classList.toggle('theme-dark', value === 'dark');
	document.documentElement.classList.toggle('theme-light', value === 'light');
}

function packSetView(value) {
	packPick('data-view-pick', value);
	document.body.classList.toggle('view-grid', value === 'grid');
	document.body.classList.toggle('view-sizes', value === 'sizes');
}

function packWire(attribute, apply) {
	var buttons = document.querySelectorAll('[' + attribute + ']');
	for (var i = 0; i < buttons.length; i++) {
		buttons[i].addEventListener('click', function (event) {
			apply(event.currentTarget.getAttribute(attribute));
		});
	}
}

packBuild();
packWire('data-theme-pick', packSetTheme);
packWire('data-view-pick', packSetView);
