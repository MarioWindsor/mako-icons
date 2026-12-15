/* ==========================================================================
 * draw/sections.mjs: reads the four section files fresh and the pack's group order.
 * Used by draw.mjs (to write glyphs.js), check.mjs --file / --only and tools/sheet.mjs, so an artist
 * can check and look at a section without writing glyphs.js.
 * ========================================================================== */

import { pathToFileURL } from 'node:url';

export var SECTION_FILES = ['a', 'b', 'c', 'd'];
export var DRAWING_KEYS = ['medium', 'small', 'large'];

/* the pack's groups and order (ICON_GROUPS): unchanged from 0.2.0 */
export var GROUPS = [
	{ title: 'Navigation', names: ['list', 'calendar', 'user', 'users', 'user-plus', 'bar-chart', 'file', 'house', 'sign-out', 'settings', 'briefcase', 'rupee', 'menu', 'menu-two-lines', 'menu-two-lines-short', 'menu-staggered', 'book', 'help-circle'] },
	{ title: 'Actions', names: ['pencil', 'check', 'plus', 'x', 'x-small', 'download', 'trash', 'copy', 'undo', 'merge', 'archive', 'mail', 'whatsapp', 'search'] },
	{ title: 'Chevrons and arrows', names: ['chevron-right', 'chevron-down', 'chevron-left', 'chevron-up', 'more-vertical', 'more-horizontal', 'arrow-left', 'arrow-right', 'arrow-up', 'arrow-down', 'external-link', 'grip'] },
	{ title: 'Status', names: ['clock', 'circle-slash', 'alert-triangle', 'info', 'lock', 'eye', 'eye-off', 'wifi', 'wifi-off', 'check-circle', 'x-circle', 'loader'] },
	{ title: 'Scheduling and place', names: ['calendar-clock', 'repeat', 'map-pin', 'video', 'phone'] },
	{ title: 'Money', names: ['receipt', 'printer', 'wallet', 'bank', 'qr-code', 'credit-card', 'percent'] },
	{ title: 'Messages and care', names: ['send', 'message', 'bell', 'target', 'clipboard', 'package'] },
	{ title: 'Account and settings', names: ['shield', 'key', 'globe', 'smartphone', 'palette', 'building', 'sidebar-left', 'sidebar-right', 'sidebar-left-close', 'sidebar-left-open', 'sidebar-right-close', 'sidebar-right-open', 'user-circle'] },
	{ title: 'Files and things', names: ['image', 'upload', 'folder', 'paperclip', 'share', 'tag', 'pin', 'star', 'camera'] },
	{ title: 'Lists and editor', names: ['list-bullet', 'list-numbered', 'checklist', 'minus', 'link', 'filter', 'sort', 'history'] },
	{ title: 'Theme', names: ['monitor', 'sun', 'moon'] },
	{ title: 'From the usage references', names: ['compose', 'sparkle', 'mic', 'thumbs-up', 'thumbs-down', 'expand', 'refresh', 'sign-in'] }
];

/* every name in group order */
export function allNames() {
	var list = [];
	for (var g = 0; g < GROUPS.length; g++) {
		for (var n = 0; n < GROUPS[g].names.length; n++) {
			list.push(GROUPS[g].names[n]);
		}
	}
	return list;
}

/*
 * loadSections(): { icons: name -> { medium, small?, large?, section }, problems: [text] }
 * A cache-busting query makes each call read the files as they are now.
 */
export async function loadSections() {
	var here = new URL('.', import.meta.url).pathname;
	var icons = {};
	var problems = [];
	var stamp = Date.now();
	for (var s = 0; s < SECTION_FILES.length; s++) {
		var letter = SECTION_FILES[s];
		var module = await import(pathToFileURL(here + letter + '.mjs').href + '?t=' + stamp);
		var section = module.ICONS;
		if (!section) {
			problems.push(letter + '.mjs: exports no ICONS');
			continue;
		}
		var names = Object.keys(section);
		for (var i = 0; i < names.length; i++) {
			var name = names[i];
			var entry = section[name];
			if (icons[name]) {
				problems.push(name + ': in ' + icons[name].section + '.mjs and ' + letter + '.mjs');
				continue;
			}
			var keys = Object.keys(entry);
			for (var k = 0; k < keys.length; k++) {
				if (DRAWING_KEYS.indexOf(keys[k]) === -1) {
					problems.push(name + ': unknown drawing "' + keys[k] + '" (use medium, small, large)');
				} else if (typeof entry[keys[k]] !== 'string' || !entry[keys[k]]) {
					problems.push(name + ': ' + keys[k] + ' is not markup');
				}
			}
			if (!entry.medium) {
				problems.push(name + ': no medium drawing');
			}
			icons[name] = { medium: entry.medium, small: entry.small || null, large: entry.large || null, section: letter };
		}
	}
	var expected = allNames();
	for (var e = 0; e < expected.length; e++) {
		if (!icons[expected[e]]) {
			problems.push(expected[e] + ': in ICON_GROUPS but in no section file');
		}
	}
	var drawn = Object.keys(icons);
	for (var d = 0; d < drawn.length; d++) {
		if (expected.indexOf(drawn[d]) === -1) {
			problems.push(drawn[d] + ': drawn in ' + icons[drawn[d]].section + '.mjs but not in ICON_GROUPS');
		}
	}
	return { icons: icons, problems: problems };
}

/* the drawing used for a drawing slot: its own, or the medium */
export function drawingOf(icon, drawing) {
	return icon[drawing] || icon.medium;
}

/* names picked by --only a,b and --file a (both may be given); null when neither */
export function pickNames(argv, icons) {
	var only = null;
	var files = null;
	for (var i = 0; i < argv.length; i++) {
		if (argv[i] === '--only' && argv[i + 1]) {
			only = argv[i + 1].split(',').map(function (s) { return s.trim(); }).filter(Boolean);
		}
		if (argv[i] === '--file' && argv[i + 1]) {
			files = argv[i + 1].split(',').map(function (s) { return s.trim().replace(/\.mjs$/, '').replace(/^draw\//, ''); });
		}
	}
	if (!only && !files) {
		return null;
	}
	var order = Object.keys(icons); /* section file order */
	var picked = [];
	if (only) {
		for (var o = 0; o < only.length; o++) {
			if (!icons[only[o]]) {
				throw new Error('unknown icon: ' + only[o]);
			}
			picked.push(only[o]);
		}
	}
	if (files) {
		for (var n = 0; n < order.length; n++) {
			if (icons[order[n]] && files.indexOf(icons[order[n]].section) !== -1 && picked.indexOf(order[n]) === -1) {
				picked.push(order[n]);
			}
		}
	}
	return picked;
}
