/* ==========================================================================
 * Mako SaaS icon pack: builds the contact sheet from ICON_GLYPHS and ICON_GROUPS,
 * and wires the line, mode and view controls.
 * ========================================================================== */

var PACK_SIZES = [16, 20, 24];

/* an icon with a small drawing (ICON_GLYPHS_SMALL) uses it up to its switch point (ICON_SMALL_UP_TO, 16 or 20) */
function packIcon(name, size) {
	var markup = ICON_GLYPHS[name];
	if (ICON_GLYPHS_SMALL[name] && size <= (ICON_SMALL_UP_TO[name] || 16)) {
		markup = ICON_GLYPHS_SMALL[name];
	}
	return '<svg class="icon" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-name="' + name + '">' + markup + '</svg>';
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
	return '<svg class="pack-guides" viewBox="0 0 24 24" width="96" height="96" aria-hidden="true">' +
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
				icons += packIcon(name, PACK_SIZES[s]);
			}
			sizes += '<div class="pack-cell"><div class="pack-cell-icons">' + icons + '</div><div class="pack-cell-name">' + name + '</div></div>';
			tiles += '<div class="pack-tile"><div class="pack-stage">' + guides + packIcon(name, 96) + '</div><div class="pack-cell-name">' + name + '</div></div>';
			total++;
		}
		html += '<section class="pack-group" id="group-' + g + '"><h2>' + group.title + ' <span class="pack-count">' + group.names.length + '</span></h2>' +
			'<div class="pack-sizes">' + sizes + '</div><div class="pack-grid">' + tiles + '</div></section>';
	}
	document.getElementById('pack').innerHTML = html;
	document.getElementById('pack-count').textContent = total + ' icons';
}

function packPick(attribute, value) {
	var buttons = document.querySelectorAll('[' + attribute + ']');
	for (var i = 0; i < buttons.length; i++) {
		buttons[i].setAttribute('aria-pressed', buttons[i].getAttribute(attribute) === value ? 'true' : 'false');
	}
}

function packSetLine(value) {
	packPick('data-line-pick', value);
	document.documentElement.style.setProperty('--icon-stroke', value + 'px');
}

function packSetMode(value) {
	packPick('data-mode-pick', value);
	document.body.classList.toggle('mode-dark', value === 'dark');
	document.body.classList.toggle('mode-light', value === 'light');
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
packWire('data-line-pick', packSetLine);
packWire('data-mode-pick', packSetMode);
packWire('data-view-pick', packSetView);
packSetLine('1.36');
