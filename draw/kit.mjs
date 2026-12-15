/* ==========================================================================
 * draw/kit.mjs: the shared drawing kit of Mako icons (0.3.0, 15 Dec 2026).
 * Every section file (draw/a.mjs, b.mjs, c.mjs, d.mjs) builds its glyphs from these helpers, so
 * families match by construction (docs/icon-spec.md, section 5). Change a shared shape here only
 * with the owners of every icon that uses it.
 *
 * Contents
 *   Numbers ........ num, pt
 *   Corners ........ cornerSize, unitTowards, poly, cornerMiddle, boxD
 *   Elements ....... path, box, circle, ellipse, ringD
 *   Solids ......... solid, solidExact, solidCircle, discD, cutOut
 *   Dots ........... dotsD, dots, largeDots
 *   Angles ......... polar, handTo, onArc
 *   Arrows ......... HEAD, headRight, headLeft, headUp, headDown, headUpRight
 *   Plus, minus, x . ARM, ARM_RING, ARM_SMALL, ARM_BADGE, plusD, minusD, crossD
 *   Rings, clocks .. RING, MARK_RING, handsD, badgeHandsD
 *   Families ....... calendar (0.2.0 and 0.3.0), file sheet, person, tray, door frames, the slash
 *   Cubics ......... cubicAt, cubicSplit, cubicPart, arcCubics, lineCubic, cubicsD
 * ========================================================================== */

/* --- Numbers: at most 2 decimals, no trailing zeros --- */
export function num(value) {
	var rounded = Math.round(value * 100) / 100;
	if (Object.is(rounded, -0)) {
		rounded = 0;
	}
	return String(rounded);
}

export function pt(x, y) {
	return num(x) + ' ' + num(y);
}

/* --- The squircle corner (spec, Corners): one cubic, controls 0.2 x s from the corner point --- */
export function cornerSize(shorterSide) {
	if (shorterSide >= 14) {
		return 5;
	}
	if (shorterSide >= 10) {
		return 4;
	}
	return 3;
}

export function unitTowards(from, to) {
	var dx = to[0] - from[0];
	var dy = to[1] - from[1];
	var length = Math.sqrt(dx * dx + dy * dy);
	return [dx / length, dy / length];
}

/*
 * poly(points, closed): a path through points; a point [x, y, s] with s > 0
 * gets the squircle corner of size s, a point [x, y] keeps a plain round join.
 */
export function poly(points, closed) {
	var count = points.length;
	var into = [];
	var out = [];
	var curve = [];
	for (var i = 0; i < count; i++) {
		var vertex = points[i];
		var size = vertex[2] || 0;
		var isEnd = !closed && (i === 0 || i === count - 1);
		if (size > 0 && !isEnd) {
			var previous = points[(i - 1 + count) % count];
			var next = points[(i + 1) % count];
			var back = unitTowards(vertex, previous);
			var ahead = unitTowards(vertex, next);
			var c = 0.2 * size;
			into.push([vertex[0] + back[0] * size, vertex[1] + back[1] * size]);
			out.push([vertex[0] + ahead[0] * size, vertex[1] + ahead[1] * size]);
			curve.push('C' + pt(vertex[0] + back[0] * c, vertex[1] + back[1] * c) + ' ' + pt(vertex[0] + ahead[0] * c, vertex[1] + ahead[1] * c) + ' ' + pt(vertex[0] + ahead[0] * size, vertex[1] + ahead[1] * size));
		} else {
			into.push([vertex[0], vertex[1]]);
			out.push([vertex[0], vertex[1]]);
			curve.push('');
		}
	}
	var d = '';
	if (closed) {
		d = 'M' + pt(out[0][0], out[0][1]);
		for (var j = 1; j < count; j++) {
			d += 'L' + pt(into[j][0], into[j][1]) + curve[j];
		}
		d += 'L' + pt(into[0][0], into[0][1]) + curve[0] + 'Z';
	} else {
		d = 'M' + pt(points[0][0], points[0][1]);
		for (var k = 1; k < count; k++) {
			d += 'L' + pt(into[k][0], into[k][1]) + curve[k];
		}
	}
	return d;
}

/* A whole box from (x0, y0) to (x1, y1); the corner follows the shorter side unless given */
export function boxD(x0, y0, x1, y1, size) {
	var s = size || cornerSize(Math.min(x1 - x0, y1 - y0));
	return poly([[x0, y0, s], [x1, y0, s], [x1, y1, s], [x0, y1, s]], true);
}

export function path(d) {
	return '<path d="' + d + '"/>';
}
export function box(x0, y0, x1, y1, size) {
	return path(boxD(x0, y0, x1, y1, size));
}
export function circle(cx, cy, r) {
	return '<circle cx="' + num(cx) + '" cy="' + num(cy) + '" r="' + num(r) + '"/>';
}
export function ellipse(cx, cy, rx, ry) {
	return '<ellipse cx="' + num(cx) + '" cy="' + num(cy) + '" rx="' + num(rx) + '" ry="' + num(ry) + '"/>';
}
/* A circle as a path subpath, so several rings can share one element */
export function ringD(cx, cy, r) {
	return 'M' + pt(cx - r, cy) + 'A' + num(r) + ' ' + num(r) + ' 0 1 0 ' + pt(cx + r, cy) + 'A' + num(r) + ' ' + num(r) + ' 0 1 0 ' + pt(cx - r, cy);
}

/*
 * Dots (spec, Dots): a dot is a zero-length round-capped stroke, so its size is
 * set by the line, never by the drawing. All dots of an icon share one path.
 * .icon-dot sits with strokes (1.8 x the line); .icon-dot-large is the icon itself (2.4 x).
 */
export function dotsD(points) {
	var d = '';
	for (var i = 0; i < points.length; i++) {
		d += 'M' + pt(points[i][0], points[i][1]) + 'h0.01';
	}
	return d;
}
export function dots(points) {
	return '<path class="icon-dot" d="' + dotsD(points) + '"/>';
}
export function largeDots(points) {
	return '<path class="icon-dot-large" d="' + dotsD(points) + '"/>';
}

/* A point on a circle by clock angle (0 = 12 o'clock, clockwise in degrees) */
export function polar(cx, cy, r, clockDegrees) {
	var a = clockDegrees * Math.PI / 180;
	return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
}
export function handTo(cx, cy, length, clockDegrees) {
	var tip = polar(cx, cy, length, clockDegrees);
	return 'M' + pt(cx, cy) + 'L' + pt(tip[0], tip[1]);
}


/* n points evenly on an arc, clock degrees from a to b */
export function onArc(cx, cy, r, a, b, n) {
	var list = [];
	for (var i = 0; i < n; i++) {
		list.push(polar(cx, cy, r, a + (b - a) * i / (n - 1)));
	}
	return list;
}

/* the middle of a squircle corner's curve (where a line can leave a corner cleanly) */
export function cornerMiddle(previous, vertex, next, size) {
	var back = unitTowards(vertex, previous);
	var ahead = unitTowards(vertex, next);
	var c = 0.2 * size;
	var p0 = [vertex[0] + back[0] * size, vertex[1] + back[1] * size];
	var p1 = [vertex[0] + back[0] * c, vertex[1] + back[1] * c];
	var p2 = [vertex[0] + ahead[0] * c, vertex[1] + ahead[1] * c];
	var p3 = [vertex[0] + ahead[0] * size, vertex[1] + ahead[1] * size];
	return cubicAt([p0, p1, p2, p3], 0.5);
}

/*
 * Solids (spec, section 4): a filled part.
 *   solid(d)        fill with the normal stroke: the round join softens it and it grows by half a line
 *   solidExact(d)   fill with stroke="none": the drawn outline is the ink
 *   solidCircle     a filled disc (exact), as a path so it can share an element
 *   cutOut(d, exact) one path, fill-rule evenodd: every inner subpath is a hole (a mark cut out of a solid)
 */
export function solid(d) {
	return '<path fill="currentColor" d="' + d + '"/>';
}
export function solidExact(d) {
	return '<path fill="currentColor" stroke="none" d="' + d + '"/>';
}
export function solidCircle(cx, cy, r) {
	return solidExact(ringD(cx, cy, r));
}
/* a whole disc as a closed path (for a solid or a cut-out) */
export function discD(cx, cy, r) {
	return 'M' + pt(cx - r, cy) + 'A' + num(r) + ' ' + num(r) + ' 0 1 0 ' + pt(cx + r, cy) + 'A' + num(r) + ' ' + num(r) + ' 0 1 0 ' + pt(cx - r, cy) + 'Z';
}
export function cutOut(d, exact) {
	return '<path fill="currentColor"' + (exact ? ' stroke="none"' : '') + ' fill-rule="evenodd" d="' + d + '"/>';
}

/* --- Arrows: two strokes of 5 units at 45 degrees (3.5 x root 2 = 4.95); all arrows share one head --- */
export var HEAD = 3.5;
export function headRight(x, y) { return 'M' + pt(x - HEAD, y - HEAD) + 'L' + pt(x, y) + 'L' + pt(x - HEAD, y + HEAD); }
export function headLeft(x, y) { return 'M' + pt(x + HEAD, y - HEAD) + 'L' + pt(x, y) + 'L' + pt(x + HEAD, y + HEAD); }
export function headUp(x, y) { return 'M' + pt(x - HEAD, y + HEAD) + 'L' + pt(x, y) + 'L' + pt(x + HEAD, y + HEAD); }
export function headDown(x, y) { return 'M' + pt(x - HEAD, y - HEAD) + 'L' + pt(x, y) + 'L' + pt(x + HEAD, y - HEAD); }
/* a head pointing up-right: one stroke left, one stroke down, each 5 */
export function headUpRight(x, y) { return 'M' + pt(x - 5, y) + 'L' + pt(x, y) + 'L' + pt(x, y + 5); }

/*
 * Plus, minus and x share one arm: x is plus turned 45 degrees, same centre, same arm.
 * ARM 7 (plus and x span 14); ARM_RING 4.5 inside a circle; ARM_SMALL 5 for x-small; ARM_BADGE 3 beside a person.
 */
export var ARM = 7;
export var ARM_RING = 4.5;
export var ARM_SMALL = 5;
export var ARM_BADGE = 3;
export function plusD(cx, cy, arm) {
	return 'M' + pt(cx, cy - arm) + 'V' + num(cy + arm) + 'M' + pt(cx - arm, cy) + 'H' + num(cx + arm);
}
export function minusD(cx, cy, arm) {
	return 'M' + pt(cx - arm, cy) + 'H' + num(cx + arm);
}
export function crossD(cx, cy, arm) {
	var o = arm * Math.SQRT1_2;
	return 'M' + pt(cx - o, cy - o) + 'L' + pt(cx + o, cy + o) + 'M' + pt(cx + o, cy - o) + 'L' + pt(cx - o, cy + o);
}

/* --- Rings and clock hands --- */
export var RING = circle(12, 12, 10); /* the plain circle keyline */
export var MARK_RING = circle(12, 12, 9); /* the circle that holds a mark */
/* clock, history: on the r 9 ring the minute hand is 5.5 long to 12 o'clock, the hour hand 3.5 to 4 o'clock */
export var MINUTE = 5.5 / 9;
export var HOUR = 3.5 / 9;
export function handsD(cx, cy, ringRadius) {
	var four = polar(cx, cy, ringRadius * HOUR, 120);
	return 'M' + pt(cx, cy - ringRadius * MINUTE) + 'V' + num(cy) + 'L' + pt(four[0], four[1]);
}
/* hands that reach the rim (12 and 4 o'clock), for a small badge */
export function badgeHandsD(cx, cy, r) {
	var four = polar(cx, cy, r, 120);
	return 'M' + pt(cx, cy - r) + 'V' + num(cy) + 'L' + pt(four[0], four[1]);
}

/* --- Families (0.2.0 shapes still used by the seeded glyphs) --- */
/* the 0.2.0 calendar: one body, one pair of rings, one header line */
export var CALENDAR_BODY = boxD(3, 5, 21, 21);
export var CALENDAR_MARKS = 'M3 10H21M8 3V7M16 3V7';
/*
 * The calendar (0.3.0): one body (square keyline width, 3..21, top 4, bottom 21), two rings 2..6 at
 * x 8 and 16, the header line at y 9. Shared by calendar and calendar-clock; same place at every size.
 * calendarBodyD(): the whole body. calendarCutBodyD(cx, cy, r): the body cut open around a round badge
 * at (cx, cy) whose ink reaches r, so the outline ends a clear space short of it.
 * CALENDAR_DAYS: the day grid of the large drawing (columns 7, 11.6, 16.6; rows 12.25, 16.95).
 */
export var CALENDAR = { x0: 3, x1: 21, top: 4, bottom: 21, header: 9, ringTop: 2, ringBottom: 6, ringX: [8, 16] };
export var CALENDAR_DAYS = { columns: [7, 11.6, 16.6], rows: [12.25, 16.95] };
export function calendarBodyD() {
	return boxD(CALENDAR.x0, CALENDAR.top, CALENDAR.x1, CALENDAR.bottom);
}
export function calendarMarksD() {
	var c = CALENDAR;
	return 'M' + pt(c.x0, c.header) + 'H' + num(c.x1) + 'M' + pt(c.ringX[0], c.ringTop) + 'V' + num(c.ringBottom) + 'M' + pt(c.ringX[1], c.ringTop) + 'V' + num(c.ringBottom);
}
export function calendarCutBodyD(cx, cy, reach) {
	var c = CALENDAR;
	/* the right side ends where it is `reach` from the badge centre; the bottom likewise */
	var rightEnd = cy - Math.sqrt(Math.max(0, reach * reach - (c.x1 - cx) * (c.x1 - cx)));
	var bottomEnd = cx - Math.sqrt(Math.max(0, reach * reach - (c.bottom - cy) * (c.bottom - cy)));
	return poly([[bottomEnd, c.bottom], [c.x0, c.bottom, 5], [c.x0, c.top, 5], [c.x1, c.top, 5], [c.x1, rightEnd]], false);
}

/* the file: one sheet with a folded corner (tall keyline, 4..20 by 2..22) */
export var FILE_SHEET = poly([[13, 2], [4, 2, 5], [4, 22, 5], [20, 22, 5], [20, 9]], false) + 'L13 2';
export var FILE_FOLD = poly([[13, 2], [13, 9, 3], [20, 9]], false);
/*
 * The person: head r 4.4 at (12, 6.8), shoulders one open arc 3.5..20.5 resting on 21 (0.2.0's
 * proportions, a touch larger: a sparse icon looks lighter than its neighbours).
 * personBustD(): the large drawing's shoulders closed into a bust with a squircle base.
 */
export var PERSON = { cx: 12, headY: 6.8, headR: 4.4, x0: 3.5, x1: 20.5, base: 21, rise: 6.4 };
export function personHead() {
	return circle(PERSON.cx, PERSON.headY, PERSON.headR);
}
export function personShouldersD() {
	return shoulders(PERSON.x0, PERSON.x1, PERSON.base, PERSON.rise);
}
export function personBustD() {
	/* the medium's shoulder arc, closed above the base with squircle corners */
	var p = PERSON;
	var foot = p.base - 1.75;
	var rx = (p.x1 - p.x0) / 2;
	return 'M' + pt(p.x0, foot) + 'A' + num(rx) + ' 5.5 0 0 1 ' + pt(p.x1, foot) +
		'C' + pt(p.x1, p.base - 0.35) + ' ' + pt(p.x1 - 0.35, p.base) + ' ' + pt(p.x1 - 1.75, p.base) +
		'H' + num(p.x0 + 1.75) + 'C' + pt(p.x0 + 0.35, p.base) + ' ' + pt(p.x0, p.base - 0.35) + ' ' + pt(p.x0, foot) + 'Z';
}
/* the person (0.2.0): head r 4 (r 3 in a group), shoulders one open arc */
export function shoulders(x0, x1, baseY, height) {
	return 'M' + pt(x0, baseY) + 'A' + num((x1 - x0) / 2) + ' ' + num(height) + ' 0 0 1 ' + pt(x1, baseY);
}
/* the tray under download and upload */
export var TRAY = poly([[4, 15], [4, 21, 3], [20, 21, 3], [20, 15]], false);
/* the door frames of sign-out and sign-in */
export var FRAME_OUT = poly([[13, 3], [4, 3, 3], [4, 21, 3], [13, 21]], false);
export var FRAME_IN = poly([[11, 3], [20, 3, 3], [20, 21, 3], [11, 21]], false);
/* the "-off" family: the whole base and one slash at 45 degrees, top left to bottom right */
export function slashD(x0, y0, length) {
	return 'M' + pt(x0, y0) + 'L' + pt(x0 + length, y0 + length);
}

/* --- Cubic segments (a segment is [p0, p1, p2, p3]), for outlines cut or sampled along a curve --- */
export function cubicAt(c, t) {
	var u = 1 - t;
	return [
		u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0],
		u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1]
	];
}
export function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
export function cubicSplit(c, t) {
	var a = lerp(c[0], c[1], t);
	var b = lerp(c[1], c[2], t);
	var d = lerp(c[2], c[3], t);
	var e = lerp(a, b, t);
	var f = lerp(b, d, t);
	var g = lerp(e, f, t);
	return [[c[0], a, e, g], [g, f, d, c[3]]];
}
export function cubicPart(c, t0, t1) {
	var right = cubicSplit(c, t0)[1];
	if (t0 >= 1) {
		return [c[3], c[3], c[3], c[3]];
	}
	return cubicSplit(right, (t1 - t0) / (1 - t0))[0];
}
/* a circular arc as cubics, clock degrees, clockwise from a to b */
export function arcCubics(cx, cy, r, a, b) {
	var list = [];
	var pieces = Math.max(1, Math.ceil((b - a) / 90));
	var step = (b - a) / pieces;
	for (var i = 0; i < pieces; i++) {
		var a0 = (a + step * i) * Math.PI / 180;
		var a1 = (a + step * (i + 1)) * Math.PI / 180;
		var k = 4 / 3 * Math.tan((a1 - a0) / 4) * r;
		var p0 = [cx + r * Math.sin(a0), cy - r * Math.cos(a0)];
		var p3 = [cx + r * Math.sin(a1), cy - r * Math.cos(a1)];
		/* clockwise tangent at clock angle a is (cos a, sin a) */
		list.push([p0, [p0[0] + k * Math.cos(a0), p0[1] + k * Math.sin(a0)], [p3[0] - k * Math.cos(a1), p3[1] - k * Math.sin(a1)], p3]);
	}
	return list;
}
export function lineCubic(a, b) {
}
export function cubicsD(result, closed) {
	var d = '';
	for (var i = 0; i < result.pieces.length; i++) {
		var run = result.pieces[i];
		d += 'M' + pt(run[0][0][0], run[0][0][1]);
		for (var j = 0; j < run.length; j++) {
			d += 'C' + pt(run[j][1][0], run[j][1][1]) + ' ' + pt(run[j][2][0], run[j][2][1]) + ' ' + pt(run[j][3][0], run[j][3][1]);
		}
		if (closed && result.whole) {
			d += 'Z';
		}
	}
	return d;
}
