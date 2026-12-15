/* ==========================================================================
 * draw/d.mjs: section D of docs/drawing-brief.md: actions, arrows, lists, layout.
 * Exports ICONS: name -> { medium, small?, large? }. A missing small or large means the medium serves.
 * Glyphs that are only strokes use one drawing for all three unless a size really gains from its own.
 * Check: node check.mjs --file d · Look: node tools/sheet.mjs --file d
 * ========================================================================== */

import {
	num, pt, poly, boxD, path, circle, dots, largeDots, solid, solidExact, cutOut, discD,
	headRight, headLeft, headUp, headDown, headUpRight, ARM, ARM_SMALL, plusD, minusD, crossD,
	TRAY, FRAME_OUT, FRAME_IN
} from './kit.mjs';

/* --- Single strokes: spans tuned to the cap height (about 13.5 of 24 at 1.25em) --- */
/* the chevron: 6.5 wide, 13 tall, box-centred */
var CHEVRON = 6.5;
/* x: a touch longer arm than plus (a diagonal cross looks smaller than an upright one of the same arm) */
var ARM_X = 7.75;

/* --- Rotation about the centre, for drawings laid on the diagonal (done here, not in SVG) --- */
function turn(x, y, degrees) {
	var a = degrees * Math.PI / 180;
	var dx = x - 12;
	var dy = y - 12;
	return [12 + dx * Math.cos(a) - dy * Math.sin(a), 12 + dx * Math.sin(a) + dy * Math.cos(a)];
}
/* a path written upright with M, L, C, Z (absolute, point pairs only), turned by degrees */
function turnD(d, degrees) {
	var out = '';
	var tokens = d.match(/[MLCZ]|-?[0-9.]+/g);
	var numbers = [];
	for (var i = 0; i < tokens.length; i++) {
		var t = tokens[i];
		if (t === 'M' || t === 'L' || t === 'C' || t === 'Z') {
			out += flush(numbers) + t;
			numbers = [];
		} else {
			numbers.push(Number(t));
		}
	}
	out += flush(numbers);
	return out;
	function flush(list) {
		var text = '';
		for (var j = 0; j + 1 < list.length; j += 2) {
			var q = turn(list[j], list[j + 1], degrees);
			text += (j ? ' ' : '') + pt(q[0], q[1]);
		}
		return text;
	}
}

/* the sidebar box shared by all six sidebar icons (wide keyline) and its two dividers */
var SIDEBAR_BOX = boxD(2, 4, 22, 20);
var SIDEBAR_LEFT = 'M9 4V20';
var SIDEBAR_RIGHT = 'M15 4V20';
/* large: two short menu lines in the panel */
var PANEL_LEFT_LINES = 'M4.75 8.5H6.25M4.75 12H6.25';
var PANEL_RIGHT_LINES = 'M17.75 8.5H19.25M17.75 12H19.25';
/* the small chevron in the main area: 3.5 wide, 7 tall, centred on the area */
function smallChevronLeft(cx) { return 'M' + pt(cx + 1.75, 8.5) + 'L' + pt(cx - 1.75, 12) + 'L' + pt(cx + 1.75, 15.5); }
function smallChevronRight(cx) { return 'M' + pt(cx - 1.75, 8.5) + 'L' + pt(cx + 1.75, 12) + 'L' + pt(cx - 1.75, 15.5); }

/* the link: two brackets and a bar, laid on the diagonal */
function linkD() {
	/* each link a short stadium end (r 4.25), a clear 4-unit gap between them, a short bar joining */
	function p(x, y) { var q = turn(x, y, -45); return pt(q[0], q[1]); }
	return 'M' + p(10, 7.75) + 'L' + p(6.25, 7.75) + 'A4.25 4.25 0 0 0 ' + p(6.25, 16.25) + 'L' + p(10, 16.25) +
		'M' + p(14, 7.75) + 'L' + p(17.75, 7.75) + 'A4.25 4.25 0 0 1 ' + p(17.75, 16.25) + 'L' + p(14, 16.25) +
		'M' + p(9.5, 12) + 'L' + p(14.5, 12);
}

/*
 * The push pin, drawn upright (head up, needle down) and turned 45 degrees so the head leans right:
 * a cap, a waist, a bell-shaped collar, the needle.
 */
var PIN_HEAD = poly([[8.75, 2.5, 1.5], [15.25, 2.5, 1.5], [14, 5, 1], [14, 9, 2.5], [17.5, 13.5, 1.5], [6.5, 13.5, 1.5], [10, 9, 2.5], [10, 5, 1]], true);
var PIN_NEEDLE = 'M12 13.5L12 21';

/* the bar chart: three columns on one floor, centres 5, 12, 19 */
var BARS = { x: [7, 12, 17], top: [13, 5, 9], floor: 21 };
function barStrokesD() {
	var d = '';
	for (var i = 0; i < 3; i++) {
		d += 'M' + pt(BARS.x[i], BARS.top[i]) + 'V' + num(BARS.floor);
	}
	return d;
}
function barColumnsD() {
	var x = [5, 12, 19];
	var top = [13, 3, 8];
	var d = '';
	for (var i = 0; i < 3; i++) {
		d += boxD(x[i] - 2, top[i], x[i] + 2, 21, 1);
	}
	return d;
}

/* the list family: three rows 6, 12, 18 (two rows 7, 17); large three rows 5, 12, 19 */
function squaresD(cx, rows, half, s) {
	var d = '';
	for (var i = 0; i < rows.length; i++) {
		d += boxD(cx - half, rows[i] - half, cx + half, rows[i] + half, s);
	}
	return d;
}
function rowsD(x0, rows, ends) {
	var d = '';
	for (var i = 0; i < rows.length; i++) {
		d += 'M' + pt(x0, rows[i]) + 'H' + num(ends[i]);
	}
	return d;
}
function checksD(rows) {
	var d = '';
	for (var i = 0; i < rows.length; i++) {
		d += 'M' + pt(3, rows[i]) + 'L' + pt(5, rows[i] + 2) + 'L' + pt(9, rows[i] - 2);
	}
	return d;
}

/* merge: two entries flow down and join in one smooth funnel, then leave as one arrow */
/* drawn as flowing right: two lanes from the left, one line out with the head */
var MERGE = 'M3 5.5H4.5C9.5 5.5 9 12 14 12H21M3 18.5H4.5C9.5 18.5 9 12 14 12';

/* trash (trial): a lid line with a soft handle, a can tapering to soft bottom corners */
var TRASH_LID = 'M3 6.5H21' + poly([[9, 6.5], [9, 3, 2], [15, 3, 2], [15, 6.5]], false);
var TRASH_CAN = poly([[5, 6.5], [6, 21, 3], [18, 21, 3], [19, 6.5]], false);

export var ICONS = {
	'plus': { medium: path(plusD(12, 12, ARM)) },
	'minus': { medium: path(minusD(12, 12, ARM)) },
	'x': { medium: path(crossD(12, 12, ARM_X)) },
	'x-small': { medium: path(crossD(12, 12, ARM_SMALL)) },
	'check': { medium: path('M5 12.5L9.5 17L19 7.5') },
	'chevron-right': { medium: path('M' + pt(12 - CHEVRON / 2, 12 - CHEVRON) + 'L' + pt(12 + CHEVRON / 2, 12) + 'L' + pt(12 - CHEVRON / 2, 12 + CHEVRON)) },
	'chevron-down': { medium: path('M' + pt(12 - CHEVRON, 12 - CHEVRON / 2) + 'L' + pt(12, 12 + CHEVRON / 2) + 'L' + pt(12 + CHEVRON, 12 - CHEVRON / 2)) },
	'chevron-left': { medium: path('M' + pt(12 + CHEVRON / 2, 12 - CHEVRON) + 'L' + pt(12 - CHEVRON / 2, 12) + 'L' + pt(12 + CHEVRON / 2, 12 + CHEVRON)) },
	'chevron-up': { medium: path('M' + pt(12 - CHEVRON, 12 + CHEVRON / 2) + 'L' + pt(12, 12 - CHEVRON / 2) + 'L' + pt(12 + CHEVRON, 12 + CHEVRON / 2)) },
	'arrow-left': { medium: path('M5 12H19' + headLeft(5, 12)) },
	'arrow-right': { medium: path('M5 12H19' + headRight(19, 12)) },
	'arrow-up': { medium: path('M12 5V19' + headUp(12, 5)) },
	'arrow-down': { medium: path('M12 5V19' + headDown(12, 19)) },
	'more-vertical': { medium: largeDots([[12, 5], [12, 12], [12, 19]]) },
	'more-horizontal': { medium: largeDots([[5, 12], [12, 12], [19, 12]]) },
	'menu': { medium: path('M4 6H20M4 12H20M4 18H20') },
	'menu-two-lines': { medium: path('M4 9H20M4 15H20') },
	'menu-two-lines-short': { medium: path('M4 9H20M4 15H14') },
	'menu-staggered': { medium: path('M4 6H20M4 12H16M4 18H12') },
	'download': { medium: path('M12 3V15' + headDown(12, 15)) + path(TRAY) },
	'upload': { medium: path('M12 15V3' + headUp(12, 3)) + path(TRAY) },
	'external-link': { medium: path(poly([[11, 5], [3, 5, 5], [3, 21, 5], [19, 21, 5], [19, 13]], false)) + path('M10 14L21 3' + headUpRight(21, 3)) },
	/* one continuous diagonal with a head at each end */
	'expand': { medium: path('M4 20L20 4' + headUpRight(20, 4) + 'M4 15V20H9') },
	'sign-in': { medium: path(FRAME_IN) + path('M3 12H15' + headRight(15, 12)) },
	'sign-out': { medium: path(FRAME_OUT) + path('M9 12H21' + headRight(21, 12)) },
	'undo': { medium: path('M4 8H15A5.5 5.5 0 0 1 15 19H11' + headLeft(4, 8)) },
	'repeat': { medium: path(poly([[4, 11], [4, 6, 4], [20, 6]], false) + headRight(20, 6)) + path(poly([[20, 13], [20, 18, 4], [4, 18]], false) + headLeft(4, 18)) },
	'sort': { medium: path('M8 20V4' + headUp(8, 4)) + path('M16 4V20' + headDown(16, 20)) },
	'merge': { medium: path(MERGE + headRight(21, 12)) },
	'trash': {
		/* lid, handle and can, one rib (an empty can reads as a cup) */
		small: path(TRASH_LID) + path(TRASH_CAN) + path('M12 10.5V17'),
		medium: path(TRASH_LID) + path(TRASH_CAN) + path('M10 10.5V17M14 10.5V17'),
		/* the lid a soft slab (its rim), the handle a soft arch on it, two ribs (three were too dark) */
		large: path(boxD(2.5, 5.2, 21.5, 7.8, 1.3)) + path(poly([[9, 5.2], [9, 2.6, 1.75], [15, 2.6, 1.75], [15, 5.2]], false)) + path(poly([[4.75, 7.8], [5.75, 21, 3], [18.25, 21, 3], [19.25, 7.8]], false)) + path('M10 11.5V17.5M14 11.5V17.5')
	},
	'search': {
		/* one glass (r 7.5) at every size, a short handle */
		medium: circle(10.5, 10.5, 7.5) + path('M15.8 15.8L21 21'),
		/* large: + a glint arc in the glass, upper left */
		large: circle(10.5, 10.5, 7.5) + path('M15.8 15.8L21 21') + path('M' + pt(6.5, 10.5) + 'A4 4 0 0 1 ' + pt(10.5, 6.5))
	},
	'link': { medium: path(linkD()) },
	'paperclip': { medium: path('M18 8V16A6 6 0 0 1 6 16V6A4 4 0 0 1 14 6V16A2 2 0 0 1 10 16V8') },
	'share': {
		/* small: the three nodes solid */
		small: solidExact(discD(18, 5, 2.9) + discD(6, 12, 2.9) + discD(18, 19, 2.9)) + path('M8.59 10.49L15.41 6.51M8.59 13.51L15.41 17.49'),
		medium: circle(18, 5, 3) + circle(6, 12, 3) + circle(18, 19, 3) + path('M8.59 10.49L15.41 6.51M8.59 13.51L15.41 17.49')
	},
	'pin': {
		/* one drawing: the head outlined (a solid head was the darkest icon of the sheet) */
		medium: path(turnD(PIN_HEAD, 45)) + path(turnD(PIN_NEEDLE, 45))
	},
	'filter': { medium: path('M4 7H20M7 12H17M10 17H14') },
	'settings': {
		/* two sliders, the knobs solid */
		small: path('M3 7.5H21M3 16.5H21') + solid(discD(8, 7.5, 2.1) + discD(16, 16.5, 2.1)),
		/* three sliders, the knobs outlined, the track broken round each */
		medium: path('M3 6H7M11 6H21M3 12H13M17 12H21M3 18H5M9 18H21') + circle(9, 6, 2) + circle(15, 12, 2) + circle(7, 18, 2),
		/* three sliders, larger knobs */
		large: path('M3 6H6.75M11.25 6H21M3 12H13.25M17.75 12H21M3 18H5.25M9.75 18H21') + circle(9, 6, 2.25) + circle(15.5, 12, 2.25) + circle(7.5, 18, 2.25)
	},
	'bar-chart': {
		/* three bars as strokes on a floor, the middle tallest; one drawing (outlined columns
		   either pinch to slivers or read as 0 0 0 at this width) */
		medium: path('M3 21H21') + path(barStrokesD()),
		/* large: three soft outlined columns (4 wide, hole 2.4) of heights 8, 18, 13 on one base, no floor */
		large: path(barColumnsD())
	},
	/* the line's dots at every size: large dots made a dark block beside the words */
	'grip': { medium: dots([[9, 6], [15, 6], [9, 12], [15, 12], [9, 18], [15, 18]]) },
	'list': {
		/* the records list, one idea at every size: two rows, each a square with a long and a shorter line */
		small: solidExact(squaresD(5.75, [6.5, 17.5], 2.75, 1.5)) + path(rowsD(11.5, [5, 8.5, 16, 19.5], [21, 17, 21, 17])),
		medium: path(squaresD(5.75, [6.5, 17.5], 2.75, 1.75)) + path(rowsD(11.5, [5, 8.5, 16, 19.5], [21, 17, 21, 17]))
	},
	'list-bullet': {
		medium: dots([[5, 6], [5, 12], [5, 18]]) + path(rowsD(10, [6, 12, 18], [20, 20, 16]))
	},
	/* digits 5 tall, centred on their lines (7 and 17): the 1 a stem with a short flag, the 2 one curve and a flat foot */
	'list-numbered': { medium: path('M10.5 7H21M10.5 17H21') + path('M4.4 5.6L5.75 4.5V9.5M4.1 15.8A1.6 1.6 0 1 1 6.83 16.93L4.1 19.5H7.4') },
	'checklist': {
		medium: path(checksD([7, 17])) + path(rowsD(13, [7, 17], [21, 21])),
		/* large: three rows */
		large: path(checksD([5, 12, 19])) + path(rowsD(13, [5, 12, 19], [21, 21, 18]))
	},
	'sidebar-left': { medium: path(SIDEBAR_BOX) + path(SIDEBAR_LEFT), large: path(SIDEBAR_BOX) + path(SIDEBAR_LEFT) + path(PANEL_LEFT_LINES) },
	'sidebar-right': { medium: path(SIDEBAR_BOX) + path(SIDEBAR_RIGHT), large: path(SIDEBAR_BOX) + path(SIDEBAR_RIGHT) + path(PANEL_RIGHT_LINES) },
	'sidebar-left-close': { medium: path(SIDEBAR_BOX) + path(SIDEBAR_LEFT) + path(smallChevronLeft(15.5)) },
	'sidebar-left-open': { medium: path(SIDEBAR_BOX) + path(SIDEBAR_LEFT) + path(smallChevronRight(15.5)) },
	'sidebar-right-close': { medium: path(SIDEBAR_BOX) + path(SIDEBAR_RIGHT) + path(smallChevronRight(8.5)) },
	'sidebar-right-open': { medium: path(SIDEBAR_BOX) + path(SIDEBAR_RIGHT) + path(smallChevronLeft(8.5)) }
};
