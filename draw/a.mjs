/* ==========================================================================
 * draw/a.mjs: section A of docs/drawing-brief.md: navigation, calendar, people, files.
 * Exports ICONS: name -> { medium, small?, large? } (markup inside a 24 grid svg). A missing small or
 * large means the medium serves there. Lines are not written here: the file adds them per drawing
 * (sizes.mjs). Check your own work: node check.mjs --file a; look at it: node tools/sheet.mjs --file a
 * ========================================================================== */

import {
	num, pt, poly, boxD, path, circle, dots, solid, solidExact, solidCircle, cutOut, discD,
	plusD, ARM_BADGE, RING, polar,
	CALENDAR_DAYS, calendarBodyD, calendarMarksD, calendarCutBodyD,
	personHead, personShouldersD,
	FILE_SHEET, FILE_FOLD, shoulders
} from './kit.mjs';

/* --- calendar and calendar-clock (trial, 0.3.0) --- */
var DAY = CALENDAR_DAYS;
var TODAY = [DAY.columns[2], DAY.rows[1]]; /* lower right: the day in medium, the last day in large */
/* the badge of calendar-clock: lower right, r 4.5 (medium, large); a solid disc r 4.6 (small) */
/* today: one solid square, medium only, 1.6 + the line across (a touch over a day dot) */
var TODAY_D = boxD(TODAY[0] - 0.8, TODAY[1] - 0.8, TODAY[0] + 0.8, TODAY[1] + 0.8, 0.7);
var BADGE = { cx: 17.5, cy: 17.5, r: 4.5, disc: 4.6 };
/* the hands: the minute hand to the rim at 12, a short hour hand towards 4 o'clock (it never reaches the rim) */
function badgeHandsD(b) {
	var four = polar(b.cx, b.cy, 2.3, 120);
	return 'M' + pt(b.cx, b.cy - b.r) + 'V' + num(b.cy) + 'L' + pt(four[0], four[1]);
}
function badgeHandsCutD(b) {
	/* the hands cut out of the small disc, as in medium: minute up, hour towards 4 o'clock; each hole 1.9 wide */
	var w = 0.95;
	var minute = 3.1;
	var hour = 2.6;
	var d = [Math.sin(Math.PI * 2 / 3), -Math.cos(Math.PI * 2 / 3)]; /* towards 4 o'clock */
	var n = [d[1], -d[0]]; /* square to it, up and right */
	var k = w * Math.tan(Math.PI / 6); /* where the hour hand's edges meet the minute hand's sides */
	return poly([
		[b.cx - w, b.cy - minute, 0.9],
		[b.cx + w, b.cy - minute, 0.9],
		[b.cx + w, b.cy - k, 0.4],
		[b.cx + n[0] * w + d[0] * hour, b.cy + n[1] * w + d[1] * hour, 0.9],
		[b.cx - n[0] * w + d[0] * hour, b.cy - n[1] * w + d[1] * hour, 0.9],
		[b.cx - w, b.cy + k, 0.6]
	], true);
}

/* --- house: eaves at every size (the roof runs past the walls), soft peak, walls with squircle feet --- */
var HOUSE_ROOF = poly([[2.5, 11.5], [12, 3, 3], [21.5, 11.5]], false);
var HOUSE_WALLS = poly([[5, 9.2], [5, 21, 4], [19, 21, 4], [19, 9.2]], false); /* the walls start on the roof line */
var HOUSE_DOOR = 'M9.75 21V17.25A2.25 2.25 0 0 1 14.25 17.25V21';
/* the chimney on the right slope: 3.6 wide so its opening reads at 40px; each side ends on the roof line */
var HOUSE_CHIMNEY = poly([[15.4, 6.05], [15.4, 4.2, 1], [19, 4.2, 1], [19, 9.26]], false);

/* book: an open book from the front; each page's top and foot dip softly into the spine */
var BOOK_PAGES = 'M12 6.6C9.8 4.8 6.5 4 3.6 4.3A0.7 0.7 0 0 0 3 5V18.6A0.7 0.7 0 0 0 3.6 19.3C6.5 19.1 9.8 19.6 12 21.2' +
	'C14.2 19.6 17.5 19.1 20.4 19.3A0.7 0.7 0 0 0 21 18.6V5A0.7 0.7 0 0 0 20.4 4.3C17.5 4 14.2 4.8 12 6.6Z';
var BOOK_SPINE = 'M12 6.6V21.2';

/* clipboard: the board open under the clip */
var CLIPBOARD_BOARD = poly([[9, 4], [4, 4, 5], [4, 22, 5], [20, 22, 5], [20, 4, 5], [15, 4]], false);
/* small: the board stops inside the clip's edges, so its caps never bump out of the 6-wide solid clip */
var CLIPBOARD_BOARD_SMALL = poly([[9.9, 4], [4, 4, 5], [4, 22, 5], [20, 22, 5], [20, 4, 5], [14.1, 4]], false);

/* briefcase: wide body, handle */
var BRIEFCASE = path(boxD(2, 8, 22, 20)) + path(poly([[8, 8], [8, 4, 3], [16, 4, 3], [16, 8]], false));

/* building: tower and wing on a ground line, which keep it from reading as a document; windows are short dashes */
var BUILDING_SHELL = poly([[3, 21], [3, 3, 4], [15, 3, 4], [15, 21]], false) + poly([[15, 9], [21, 9, 3], [21, 21]], false) + 'M2 21H22';

/* folder: soft turns at the tab too */
var FOLDER = poly([[2, 21, 5], [2, 3, 5], [9.6, 3, 1.5], [12, 6, 1.5], [22, 6, 5], [22, 21, 5]], true);

/*
 * users: the front person whole; the one behind a touch smaller, at the same neck distance, its shoulders
 * one ellipse (centre 17.4, rx 4.6, the front one's rise) on the same ground line. The arc starts where it
 * comes out from behind the front shoulder, 3.4 clear of it (1px at 15px), and ends on the ground at 22.
 */
var USERS = circle(7.6, 7.7, 3.25) + path(shoulders(2, 13.6, 21, 5.9)) + circle(17.4, 8.2, 2.9) + path('M15.38 15.7A4.6 5.9 0 0 1 22 21');

/* archive */
var ARCHIVE = path(boxD(2, 3, 22, 9)) + path(poly([[4, 9], [4, 21, 4], [20, 21, 4], [20, 9]], false));

export var ICONS = {
	'calendar': {
		small: path(calendarBodyD()) + path(calendarMarksD()),
		/* the day: a small solid squircle, lower right */
		medium: path(calendarBodyD()) + path(calendarMarksD()) + solid(TODAY_D),
		/* a month on one even grid (columns 7.4, 12, 16.6; rows 12.4, 16.95): it starts on the second day, so
		   two days in the first row, three in the second, all equal dots. Two blind readers took a square
		   chosen day among round ones for a mistake; a full 3 + 3 was darker than the words */
		large: path(calendarBodyD()) + path(calendarMarksD()) +
			dots([[12, 12.4], [TODAY[0], 12.4], [7.4, TODAY[1]], [12, TODAY[1]], [TODAY[0], TODAY[1]]])
	},
	'calendar-clock': {
		/* the body cut open round a solid disc; the hands cut out of it */
		small: path(calendarCutBodyD(BADGE.cx, BADGE.cy, BADGE.disc + 2.5) + calendarMarksD()) + cutOut(discD(BADGE.cx, BADGE.cy, BADGE.disc) + badgeHandsCutD(BADGE), true),
		/* an outline badge; the minute hand reaches the rim, the hour hand stays short (medium serves large: lighter) */
		medium: path(calendarCutBodyD(BADGE.cx, BADGE.cy, BADGE.r + 2.9) + calendarMarksD()) + circle(BADGE.cx, BADGE.cy, BADGE.r) + path(badgeHandsD(BADGE))
	},
	'user': {
		/* one drawing: a closed bust read as a dome, not a person; the open shoulders are the prototype */
		medium: personHead() + path(personShouldersD())
	},
	'users': {
		medium: USERS
	},
	'user-plus': {
		/* a slimmer person and the plus level with the neck, the same clear gap to head and shoulder; the
		   group is centred on the grid */
		medium: circle(8.2, 7.4, 3.6) + path(shoulders(2, 14.4, 21, 6.2)) + path(plusD(18.8, 11, ARM_BADGE))
	},
	'user-circle': {
		/* a solid head (6.8 across) */
		/* the shoulders end on the ring, as in medium (at 16px a near-touch read as a gap; 16 Dec 2026) */
		small: RING + solidCircle(12, 9.2, 3.4) + path('M5.4 19.5A7 4.8 0 0 1 18.6 19.5'),
		medium: RING + circle(12, 9, 3.5) + path('M5.4 19.5A7 5 0 0 1 18.6 19.5')
	},
	'file': {
		/* two lines at every size from 16px: without them the sheet read as a blank page beside "Notes" (Pomello's
		   sidebar, 16 Dec 2026); the even sizes (16 and 18, not 15) leave them room */
		medium: path(FILE_SHEET) + path(FILE_FOLD) + path('M8 13H16M8 17H13'),
		/* three lines, each shorter */
		large: path(FILE_SHEET) + path(FILE_FOLD) + path('M8 12.5H16M8 15.75H14.5M8 19H12')
	},
	'clipboard': {
		/* the clip solid, exactly 6 x 4 (no line around it); two lines kept: without them the board read as a jar or a phone at 15px */
		small: path(CLIPBOARD_BOARD_SMALL) + solidExact(boxD(9, 2.5, 15, 6.5, 1.8)) + path('M8.5 12H15.5M8.5 16.5H13'),
		medium: path(CLIPBOARD_BOARD) + path(boxD(9, 2, 15, 7, 2)) + path('M8.5 12.5H15.5M8.5 16.5H13'),
		/* a ticked row and a plain one */
		large: path(CLIPBOARD_BOARD) + path(boxD(9, 2, 15, 7, 2)) + path('M8 12.6L9.3 13.9L11.6 11.6M13.5 12.8H16M8.5 17.5H15.5')
	},
	'book': {
		medium: path(BOOK_PAGES) + path(BOOK_SPINE),
		/* two text lines a page */
		large: path(BOOK_PAGES) + path(BOOK_SPINE + 'M6 9.5H9M15 9.5H18M6 13H9M15 13H18')
	},
	'briefcase': {
		/* the belt (without it the case read as a handbag) */
		small: BRIEFCASE + path('M2 13.5H22'),
		/* + the clasp: a short tick hanging from the belt (crossing it made a plus; a box made a toolbox) */
		medium: BRIEFCASE + path('M2 13.5H22M12 13.5V15.5')
	},
	'house': {
		/* the door solid */
		small: path(HOUSE_ROOF) + path(HOUSE_WALLS) + solid('M10.25 21V18.25A1.75 1.75 0 0 1 13.75 18.25V21Z'),
		medium: path(HOUSE_ROOF) + path(HOUSE_WALLS) + path(HOUSE_DOOR),
		/* + an open chimney */
		large: path(HOUSE_ROOF) + path(HOUSE_WALLS) + path(HOUSE_DOOR) + path(HOUSE_CHIMNEY)
	},
	'building': {
		/* one off-centre column of short window dashes and a tall window in the wing; no door (a pair of dots
		   over a centred door was a face), and the dashes stay short so the tower never reads as a document */
		/* small: no wing window; at 16px with the small line it sits closer than 1px to the wing's walls (16 Dec 2026) */
		small: path(BUILDING_SHELL + 'M6.5 7.5H8.5M6.5 11.5H8.5M6.5 15.5H8.5'),
		medium: path(BUILDING_SHELL + 'M6.5 7.5H8.5M6.5 11.5H8.5M6.5 15.5H8.5M18 13.5V16.5'),
		/* a facade: two columns of window dashes on three floors, the same wing window */
		large: path(BUILDING_SHELL + 'M6 7H7.6M10.4 7H12M6 10.5H7.6M10.4 10.5H12M6 14H7.6M10.4 14H12M18 13.5V16.5')
	},
	'folder': {
		/* one drawing: a front-flap line across made it read as a window or a card */
		medium: path(FOLDER)
	},
	'archive': {
		/* the handle a solid slot, no wider than the medium's handle line */
		small: ARCHIVE + solid(boxD(10.25, 12.75, 13.75, 13.75, 0.5)),
		medium: ARCHIVE + path('M10 13H14')
	},
	'copy': {
		medium: path(boxD(8, 8, 21, 21)) + path(poly([[16, 8], [16, 3, 4], [3, 3, 4], [3, 16, 4], [8, 16]], false)),
		/* + two lines on the front sheet */
		large: path(boxD(8, 8, 21, 21)) + path(poly([[16, 8], [16, 3, 4], [3, 3, 4], [3, 16, 4], [8, 16]], false)) + path('M11.5 13H17.5M11.5 16.5H15.5')
	},
	'compose': {
		medium: path(poly([[11, 4], [4, 4, 5], [4, 20, 5], [20, 20, 5], [20, 13]], false)) + path('M9 15V12L17.5 3.5A2.12 2.12 0 0 1 20.5 6.5L12 15Z'),
		/* + the ferrule */
		large: path(poly([[11, 4], [4, 4, 5], [4, 20, 5], [20, 20, 5], [20, 13]], false)) + path('M9 15V12L17.5 3.5A2.12 2.12 0 0 1 20.5 6.5L12 15Z') + path('M15.5 5.5L18.5 8.5')
	},
	'pencil': {
		/* no line across the tip (the tip reads solid) */
		small: path('M4 20L6 15L17 4A2.12 2.12 0 0 1 20 7L9 18Z'),
		/* the tip line */
		medium: path('M4 20L6 15L17 4A2.12 2.12 0 0 1 20 7L9 18Z') + path('M6 15L9 18'),
		/* the tip line and the ferrule */
		large: path('M4 20L6 15L17 4A2.12 2.12 0 0 1 20 7L9 18Z') + path('M6 15L9 18M14.5 6.5L17.5 9.5')
	}
};
