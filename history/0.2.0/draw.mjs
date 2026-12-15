/* ==========================================================================
 * draw.mjs: the source of the Mako SaaS icon pack (115 line icons).
 * Round 3 (13 Dec): judged by the clear-space test (clog.mjs); whatsapp follows its owner's shape.
 * Every glyph is built here from shared shapes, then written to glyphs.js.
 * Run: node draw.mjs   (then node make-svg.mjs for svg/<name>.svg)
 * Round 2 (13 Dec): normal round-arrow heads, outline handset, the -off family, loader, audit fixes.
 * Spec: docs/icon-spec.md. All geometry drawn from the spec's keylines.
 * ========================================================================== */

import { writeFileSync } from 'node:fs';

var HERE = new URL('.', import.meta.url).pathname;

/* --- Numbers: at most 2 decimals, no trailing zeros --- */
function num(value) {
	var rounded = Math.round(value * 100) / 100;
	if (Object.is(rounded, -0)) {
		rounded = 0;
	}
	return String(rounded);
}

function pt(x, y) {
	return num(x) + ' ' + num(y);
}

/* --- The squircle corner (spec, Corners): one cubic, controls 0.2 x s from the corner point --- */
function cornerSize(shorterSide) {
	if (shorterSide >= 14) {
		return 5;
	}
	if (shorterSide >= 10) {
		return 4;
	}
	return 3;
}

function unitTowards(from, to) {
	var dx = to[0] - from[0];
	var dy = to[1] - from[1];
	var length = Math.sqrt(dx * dx + dy * dy);
	return [dx / length, dy / length];
}

/*
 * poly(points, closed): a path through points; a point [x, y, s] with s > 0
 * gets the squircle corner of size s, a point [x, y] keeps a plain round join.
 */
function poly(points, closed) {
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
function boxD(x0, y0, x1, y1, size) {
	var s = size || cornerSize(Math.min(x1 - x0, y1 - y0));
	return poly([[x0, y0, s], [x1, y0, s], [x1, y1, s], [x0, y1, s]], true);
}

function path(d) {
	return '<path d="' + d + '"/>';
}
function box(x0, y0, x1, y1, size) {
	return path(boxD(x0, y0, x1, y1, size));
}
function circle(cx, cy, r) {
	return '<circle cx="' + num(cx) + '" cy="' + num(cy) + '" r="' + num(r) + '"/>';
}
function ellipse(cx, cy, rx, ry) {
	return '<ellipse cx="' + num(cx) + '" cy="' + num(cy) + '" rx="' + num(rx) + '" ry="' + num(ry) + '"/>';
}
/* A circle as a path subpath, so several rings can share one element */
function ringD(cx, cy, r) {
	return 'M' + pt(cx - r, cy) + 'A' + num(r) + ' ' + num(r) + ' 0 1 0 ' + pt(cx + r, cy) + 'A' + num(r) + ' ' + num(r) + ' 0 1 0 ' + pt(cx - r, cy);
}

/*
 * Dots (spec, Dots): a dot is a zero-length round-capped stroke, so its size is
 * set by the line, never by the drawing. All dots of an icon share one path.
 * .icon-dot sits with strokes (1.6 x the line); .icon-dot-large is the icon itself (2.4 x).
 */
function dotsD(points) {
	var d = '';
	for (var i = 0; i < points.length; i++) {
		d += 'M' + pt(points[i][0], points[i][1]) + 'h0.01';
	}
	return d;
}
function dots(points) {
	return '<path class="icon-dot" d="' + dotsD(points) + '"/>';
}
function largeDots(points) {
	return '<path class="icon-dot-large" d="' + dotsD(points) + '"/>';
}

/* A point on a circle by clock angle (0 = 12 o'clock, clockwise in degrees) */
function polar(cx, cy, r, clockDegrees) {
	var a = clockDegrees * Math.PI / 180;
	return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
}
function handTo(cx, cy, length, clockDegrees) {
	var tip = polar(cx, cy, length, clockDegrees);
	return 'M' + pt(cx, cy) + 'L' + pt(tip[0], tip[1]);
}

/* --- Shared shapes, so families match by construction --- */
var RING = circle(12, 12, 10); /* the plain circle keyline */
var MARK_RING = circle(12, 12, 9); /* the circle that holds a mark */
var HEAD = 3.5; /* arrow head: two strokes of 5 units at 45 degrees (3.5 x root 2 = 4.95) */

function headRight(x, y) { return 'M' + pt(x - HEAD, y - HEAD) + 'L' + pt(x, y) + 'L' + pt(x - HEAD, y + HEAD); }
function headLeft(x, y) { return 'M' + pt(x + HEAD, y - HEAD) + 'L' + pt(x, y) + 'L' + pt(x + HEAD, y + HEAD); }
function headUp(x, y) { return 'M' + pt(x - HEAD, y + HEAD) + 'L' + pt(x, y) + 'L' + pt(x + HEAD, y + HEAD); }
function headDown(x, y) { return 'M' + pt(x - HEAD, y - HEAD) + 'L' + pt(x, y) + 'L' + pt(x + HEAD, y - HEAD); }
/* a head pointing up-right: one stroke left, one stroke down, each 5 */
function headUpRight(x, y) { return 'M' + pt(x - 5, y) + 'L' + pt(x, y) + 'L' + pt(x, y + 5); }

/*
 * Plus, minus and x share one arm (spec, Plus, minus and x): x is plus turned 45 degrees,
 * same centre, same arm length. ARM = 7 (plus and x span 14 along their arms);
 * ARM_RING = 4.5 inside a circle; ARM_SMALL = 5 for x-small; ARM_BADGE = 3 beside a person (round 3: 3.5 failed the clear-space test at 16).
 */
var ARM = 7;
var ARM_RING = 4.5;
var ARM_SMALL = 5;
var ARM_BADGE = 3;
function plusD(cx, cy, arm) {
	return 'M' + pt(cx, cy - arm) + 'V' + num(cy + arm) + 'M' + pt(cx - arm, cy) + 'H' + num(cx + arm);
}
function minusD(cx, cy, arm) {
	return 'M' + pt(cx - arm, cy) + 'H' + num(cx + arm);
}
function crossD(cx, cy, arm) {
	var o = arm * Math.SQRT1_2;
	return 'M' + pt(cx - o, cy - o) + 'L' + pt(cx + o, cy + o) + 'M' + pt(cx + o, cy - o) + 'L' + pt(cx - o, cy + o);
}

/*
 * The clock hands, shared by clock, history and calendar-clock (scaled to the ring).
 * On the r 9 ring: minute hand 5.5 to 12 o'clock, hour hand 3.5 to 4 o'clock (120 degrees).
 */
var MINUTE = 5.5 / 9;
var HOUR = 3.5 / 9;
function handsD(cx, cy, ringRadius) {
	return 'M' + pt(cx, cy - ringRadius * MINUTE) + 'V' + num(cy) + 'L' + pt(polar(cx, cy, ringRadius * HOUR, 120)[0], polar(cx, cy, ringRadius * HOUR, 120)[1]);
}

/* The calendar: one body, one pair of rings, one header line */
var CALENDAR_BODY = boxD(3, 5, 21, 21);
var CALENDAR_MARKS = 'M3 10H21M8 3V7M16 3V7';

/* The file: one sheet with a folded corner (tall keyline, 4..20 by 2..22) */
var FILE_SHEET = poly([[13, 2], [4, 2, 5], [4, 22, 5], [20, 22, 5], [20, 9]], false) + 'L13 2';
var FILE_FOLD = poly([[13, 2], [13, 9, 3], [20, 9]], false);

/* The person: head r 4 (r 3 in a group), shoulders one open arc */
function shoulders(x0, x1, baseY, height) {
	return 'M' + pt(x0, baseY) + 'A' + num((x1 - x0) / 2) + ' ' + num(height) + ' 0 0 1 ' + pt(x1, baseY);
}

/* The tray under download and upload */
var TRAY = poly([[4, 15], [4, 21, 3], [20, 21, 3], [20, 15]], false);

/* The door frame of sign-out and sign-in */
var FRAME_OUT = poly([[13, 3], [4, 3, 3], [4, 21, 3], [13, 21]], false);
var FRAME_IN = poly([[11, 3], [20, 3, 3], [20, 21, 3], [11, 21]], false);

/* The sidebar box shared by all six sidebar icons (wide keyline) and its two dividers */
var SIDEBAR_BOX = boxD(2, 4, 22, 20);
var SIDEBAR_LEFT = 'M9 4V20';
var SIDEBAR_RIGHT = 'M15 4V20';
/* the small chevron in the main area: 3.5 wide, 7 tall (half a chevron), centred on the area */
function smallChevronLeft(cx) { return 'M' + pt(cx + 1.75, 8.5) + 'L' + pt(cx - 1.75, 12) + 'L' + pt(cx + 1.75, 15.5); }
function smallChevronRight(cx) { return 'M' + pt(cx - 1.75, 8.5) + 'L' + pt(cx + 1.75, 12) + 'L' + pt(cx - 1.75, 15.5); }

/*
 * The round arrow of refresh, mirrored for history (spec, Round arrows).
 * Ring r 8 centred at (12, ROUND_Y); the arc travels clockwise and ends at 45 degrees
 * up-right of the centre, where it is moving down-right. The head is an axis-aligned
 * corner whose vertex is that end: one leg up, one leg left, each ROUND_LEG long, so the
 * corner points the way the arc travels. The ring opens from the end to ROUND_GAP_END.
 */
var ROUND_R = 8.5;
var ROUND_Y = 13;
var ROUND_LEG = 4.5;
var ROUND_START = 120; /* clock degrees: where the arc starts (4 o clock), leaving a 75 degree opening */
function roundArrowD(mirror) {
	var end = polar(12, ROUND_Y, ROUND_R, 45);
	var start = polar(12, ROUND_Y, ROUND_R, ROUND_START);
	function x(value) { return mirror ? 24 - value : value; }
	var sweep = mirror ? 0 : 1;
	/* the arc runs from start, round the bottom and the left, over the top, to end: 300 degrees */
	return 'M' + pt(x(start[0]), start[1]) + 'A' + num(ROUND_R) + ' ' + num(ROUND_R) + ' 0 1 ' + sweep + ' ' + pt(x(end[0]), end[1]) +
		'M' + pt(x(end[0]), end[1] - ROUND_LEG) + 'L' + pt(x(end[0]), end[1]) + 'L' + pt(x(end[0] - ROUND_LEG), end[1]);
}

/* --- The star, computed (outer r 10, inner r 5.2, centre 12, 12.8); points softened with the same corner curve --- */
function starD() {
	var points = [];
	for (var i = 0; i < 10; i++) {
		var angle = (-90 + i * 36) * Math.PI / 180;
		var radius = i % 2 === 0 ? 10 : 5.2;
		points.push([12 + radius * Math.cos(angle), 12.6 + radius * Math.sin(angle), i % 2 === 0 ? 2.5 : 1]);
	}
	return poly(points, true);
}

/* --- The link: two brackets and a bar, laid on the diagonal (rotation done here, not in SVG) --- */
function onDiagonal(x, y) {
	var c = Math.SQRT1_2;
	var dx = x - 12;
	var dy = y - 12;
	return [12 + (dx + dy) * c, 12 - dx * c + dy * c];
}
function linkD() {
	function p(x, y) { var q = onDiagonal(x, y); return pt(q[0], q[1]); }
	return 'M' + p(10.5, 8) + 'L' + p(6, 8) + 'A4 4 0 0 0 ' + p(6, 16) + 'L' + p(10.5, 16) +
		'M' + p(13.5, 8) + 'L' + p(18, 8) + 'A4 4 0 0 1 ' + p(18, 16) + 'L' + p(13.5, 16) +
		'M' + p(8.5, 12) + 'L' + p(15.5, 12);
}

/*
 * A disc with a round bite taken out, both cusps softened by a fillet circle
 * (used by palette). Disc centre (cx, cy) radius R; bite centre (bx, by) radius rb; fillet f.
 */
function screenAngle(px, py, cx, cy) {
	var a = Math.atan2(py - cy, px - cx) * 180 / Math.PI;
	return (a + 360) % 360;
}
function spanClockwise(from, to) {
	return (to - from + 360) % 360;
}
function circleMeet(ax, ay, ar, bx, by, br) {
	var dx = bx - ax;
	var dy = by - ay;
	var d = Math.sqrt(dx * dx + dy * dy);
	var a = (ar * ar - br * br + d * d) / (2 * d);
	var h = Math.sqrt(Math.max(0, ar * ar - a * a));
	var mx = ax + a * dx / d;
	var my = ay + a * dy / d;
	return [[mx + h * dy / d, my - h * dx / d], [mx - h * dy / d, my + h * dx / d]];
}
function bittenDiscD(cx, cy, R, bx, by, rb, f) {
	var centres = circleMeet(cx, cy, R - f, bx, by, rb + f);
	var touches = [];
	for (var i = 0; i < 2; i++) {
		var F = centres[i];
		var dc = Math.hypot(F[0] - cx, F[1] - cy);
		var db = Math.hypot(F[0] - bx, F[1] - by);
		touches.push({
			disc: [cx + (F[0] - cx) / dc * R, cy + (F[1] - cy) / dc * R],
			bite: [bx + (F[0] - bx) / db * rb, by + (F[1] - by) / db * rb]
		});
	}
	/* go round the disc clockwise, the long way, so the bite is not on the way */
	var biteAngle = screenAngle(bx, by, cx, cy);
	var a0 = screenAngle(touches[0].disc[0], touches[0].disc[1], cx, cy);
	var a1 = screenAngle(touches[1].disc[0], touches[1].disc[1], cx, cy);
	var first = touches[0];
	var second = touches[1];
	if (spanClockwise(a0, biteAngle) < spanClockwise(a0, a1)) {
		first = touches[1];
		second = touches[0];
		var swap = a0; a0 = a1; a1 = swap;
	}
	var discLarge = spanClockwise(a0, a1) > 180 ? 1 : 0;
	var b0 = screenAngle(second.bite[0], second.bite[1], bx, by);
	var b1 = screenAngle(first.bite[0], first.bite[1], bx, by);
	var biteLarge = (360 - spanClockwise(b0, b1)) > 180 ? 1 : 0;
	return 'M' + pt(first.disc[0], first.disc[1]) +
		'A' + num(R) + ' ' + num(R) + ' 0 ' + discLarge + ' 1 ' + pt(second.disc[0], second.disc[1]) +
		'A' + num(f) + ' ' + num(f) + ' 0 0 1 ' + pt(second.bite[0], second.bite[1]) +
		'A' + num(rb) + ' ' + num(rb) + ' 0 ' + biteLarge + ' 0 ' + pt(first.bite[0], first.bite[1]) +
		'A' + num(f) + ' ' + num(f) + ' 0 0 1 ' + pt(first.disc[0], first.disc[1]) + 'Z';
}
/* n points evenly on an arc, clock degrees from a to b */
function onArc(cx, cy, r, a, b, n) {
	var list = [];
	for (var i = 0; i < n; i++) {
		list.push(polar(cx, cy, r, a + (b - a) * i / (n - 1)));
	}
	return list;
}

/* The telephone handset of whatsapp, drawn from the pack's own phone, scaled k about (12, 12) and moved to (ox, oy) */
function handsetD(k, ox, oy) {
	function p(x, y) { return pt(ox + (x - 12) * k, oy + (y - 12) * k); }
	function r(v) { return num(v * k); }
	return 'M' + p(3, 6) + 'C' + p(3, 4.2) + ' ' + p(4.2, 3) + ' ' + p(6, 3) + 'L' + p(8.5, 3) + 'L' + p(10.5, 8) + 'L' + p(8, 9.5) +
		'A' + r(11) + ' ' + r(11) + ' 0 0 0 ' + p(14.5, 16) + 'L' + p(16, 13.5) + 'L' + p(21, 15.5) + 'L' + p(21, 18) +
		'C' + p(21, 19.8) + ' ' + p(19.8, 21) + ' ' + p(18, 21) + 'A' + r(15) + ' ' + r(15) + ' 0 0 1 ' + p(3, 6) + 'Z';
}
/* The round bubble with a small tail at lower left (whatsapp) */
function roundBubbleD(cx, cy, r, tipX, tipY, fromDegrees, toDegrees) {
	var a = polar(cx, cy, r, fromDegrees);
	var b = polar(cx, cy, r, toDegrees);
	return 'M' + pt(a[0], a[1]) + 'L' + pt(tipX, tipY) + 'L' + pt(b[0], b[1]) + 'A' + num(r) + ' ' + num(r) + ' 0 1 1 ' + pt(a[0], a[1]) + 'Z';
}

/* ==========================================================================
 * Round 2 (13 Dec): the handset, the "-off" family's cut, the round arrow's
 * normal head, the loader.
 * ========================================================================== */

/*
 * The handset (phone, and inside whatsapp): one band bent a quarter turn round
 * a centre at its upper right, with a pad at each end that reaches further in.
 * Outer radius ro, body inner radius ri (the narrowest inside is ro - ri),
 * pad inner radius rp, pad length padDegrees, corner sizes.
 * Ear at the top left (clock 270), mouth at the bottom right (clock 180).
 * Drawn as straight-segment polygon samples so poly() can give each turn the
 * squircle corner; arcs are sampled every few degrees, never closer to a corner than its size.
 */
function arcSamples(cx, cy, r, from, to, skipFrom, skipTo) {
	var list = [];
	var steps = Math.max(2, Math.ceil(Math.abs(to - from) / 6));
	var skipA = skipFrom / r * 180 / Math.PI;
	var skipB = skipTo / r * 180 / Math.PI;
	var direction = to > from ? 1 : -1;
	for (var i = 1; i < steps; i++) {
		var a = from + (to - from) * i / steps;
		if (Math.abs(a - from) < skipA || Math.abs(to - a) < skipB) {
			continue;
		}
		list.push(polar(cx, cy, r, a));
	}
	if (direction < 0) {
		return list;
	}
	return list;
}
function handsetPoints(cx, cy, ro, ri, rp, padDegrees, outerCorner, innerCorner, earAngle, mouthAngle) {
	var ear = earAngle === undefined ? 270 : earAngle;
	var mouth = mouthAngle === undefined ? 180 : mouthAngle;
	var points = [];
	function push(p, size) { points.push([p[0], p[1], size || 0]); }
	/* outer edge, ear end to mouth end, going anticlockwise (270 down to 180) */
	push(polar(cx, cy, ro, ear), outerCorner);
	var outer = arcSamples(cx, cy, ro, ear, mouth, outerCorner * 1.2, outerCorner * 1.2);
	for (var i = 0; i < outer.length; i++) { push(outer[i]); }
	push(polar(cx, cy, ro, mouth), outerCorner);
	/* the mouth pad's inner edge */
	push(polar(cx, cy, rp, mouth), outerCorner);
	var mouthPad = arcSamples(cx, cy, rp, mouth, mouth + padDegrees, outerCorner * 1.2, innerCorner * 1.2);
	for (var j = 0; j < mouthPad.length; j++) { push(mouthPad[j]); }
	push(polar(cx, cy, rp, mouth + padDegrees), innerCorner);
	/* the body's inner edge */
	push(polar(cx, cy, ri, mouth + padDegrees), innerCorner);
	var body = arcSamples(cx, cy, ri, mouth + padDegrees, ear - padDegrees, innerCorner * 1.2, innerCorner * 1.2);
	for (var k = 0; k < body.length; k++) { push(body[k]); }
	push(polar(cx, cy, ri, ear - padDegrees), innerCorner);
	/* the ear pad's inner edge */
	push(polar(cx, cy, rp, ear - padDegrees), innerCorner);
	var earPad = arcSamples(cx, cy, rp, ear - padDegrees, ear, innerCorner * 1.2, outerCorner * 1.2);
	for (var m = 0; m < earPad.length; m++) { push(earPad[m]); }
	push(polar(cx, cy, rp, ear), outerCorner);
	return points;
}
function handsetBandD(cx, cy, ro, ri, rp, padDegrees, outerCorner, innerCorner) {
	return poly(handsetPoints(cx, cy, ro, ri, rp, padDegrees, outerCorner, innerCorner), true);
}

/*
 * Cubic segments, so any outline can be cut along a band beside the slash
 * (the "-off" family's gap variant). A segment is [p0, p1, p2, p3].
 */
function cubicAt(c, t) {
	var u = 1 - t;
	return [
		u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0],
		u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1]
	];
}
function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
function cubicSplit(c, t) {
	var a = lerp(c[0], c[1], t);
	var b = lerp(c[1], c[2], t);
	var d = lerp(c[2], c[3], t);
	var e = lerp(a, b, t);
	var f = lerp(b, d, t);
	var g = lerp(e, f, t);
	return [[c[0], a, e, g], [g, f, d, c[3]]];
}
function cubicPart(c, t0, t1) {
	var right = cubicSplit(c, t0)[1];
	if (t0 >= 1) {
		return [c[3], c[3], c[3], c[3]];
	}
	return cubicSplit(right, (t1 - t0) / (1 - t0))[0];
}
/* a circular arc as cubics, clock degrees, clockwise from a to b */
function arcCubics(cx, cy, r, a, b) {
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
function lineCubic(a, b) {
	return [a, lerp(a, b, 1 / 3), lerp(a, b, 2 / 3), b];
}
function cubicsD(result, closed) {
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
/* one family slash for every "-off" icon: the direction of circle-slash, ends (4, 4) and (20, 20) */
/*
 * The "-off" family (round 3): the whole base icon, nothing removed, with one slash across it at 45 degrees
 * (top left to bottom right, the direction of circle-slash), fitted to the base's ink corner to corner.
 */
function slashD(x0, y0, length) {
	return 'M' + pt(x0, y0) + 'L' + pt(x0 + length, y0 + length);
}

/*
 * The round arrow of refresh / history with a normal head (two legs symmetric about an axis,
 * legs HEAD x root 2 = 4.95 long at 45 degrees, like the straight arrows).
 * mode 'base': the arc ends at B; the axis is the tangent at B; the line runs on to the tip T;
 *   the base of the head (between the leg ends) passes through B, square to the arc.
 * mode 'balance': B and T both on the circle, the axis is the chord BT (the tangent at the head's middle).
 * The arc travels clockwise from clock angle start to clock angle end (B). mirror flips x about cx.
 */
function roundArrow(cx, cy, r, start, end, mode, head, mirror) {
	function p(a) { return polar(cx, cy, r, a); }
	var B = p(end);
	var tip;
	var axis;
	var arcEnd = end;
	if (mode === 'base') {
		var a = end * Math.PI / 180;
		axis = [Math.cos(a), Math.sin(a)];
		tip = [B[0] + axis[0] * head, B[1] + axis[1] * head];
	} else {
		var delta = 2 * Math.asin(head / (2 * r)) * 180 / Math.PI;
		arcEnd = end + delta;
		tip = p(arcEnd);
		axis = [(tip[0] - B[0]) / head, (tip[1] - B[1]) / head];
	}
	var normal = [-axis[1], axis[0]];
	var legA = [B[0] + normal[0] * head, B[1] + normal[1] * head];
	var legB = [B[0] - normal[0] * head, B[1] - normal[1] * head];
	var from = p(start);
	var span = ((arcEnd - start) % 360 + 360) % 360;
	function x(point) { return [mirror ? 2 * cx - point[0] : point[0], point[1]]; }
	var sweep = mirror ? 0 : 1;
	var f = x(from);
	var e = x(p(arcEnd));
	var d = 'M' + pt(f[0], f[1]) + 'A' + num(r) + ' ' + num(r) + ' 0 ' + (span > 180 ? 1 : 0) + ' ' + sweep + ' ' + pt(e[0], e[1]);
	if (mode === 'base') {
		var t = x(tip);
		d += 'L' + pt(t[0], t[1]);
	}
	var la = x(legA);
	var lb = x(legB);
	var tt = x(tip);
	d += 'M' + pt(la[0], la[1]) + 'L' + pt(tt[0], tt[1]) + 'L' + pt(lb[0], lb[1]);
	/* the clearance from the start of the arc to the head (logged by draw.mjs) */
	var clear = Math.min(Math.hypot(from[0] - legA[0], from[1] - legA[1]), Math.hypot(from[0] - legB[0], from[1] - legB[1]), Math.hypot(from[0] - tip[0], from[1] - tip[1]));
	return { d: d, clear: clear };
}


/* --- The glyphs, in the spec's groups --- */
var GROUPS = [];
var GLYPHS = {};
var CANDIDATES = {}; /* name -> [{ label, markup }]: the drawings compared in the review; the pack takes the one added */
function group(title) {
	GROUPS.push({ title: title, names: [] });
}
function add(name, markup) {
	if (GLYPHS[name]) {
		throw new Error('twice: ' + name);
	}
	GLYPHS[name] = markup;
	GROUPS[GROUPS.length - 1].names.push(name);
}
/*
 * Small drawings (round 2): an optional second drawing used at 16px only, when the
 * default cannot stay clear there. Same silhouette, keylines and position; only the
 * inside is simplified (fewer parts, a dot for a tiny square, a solid shape for an
 * outline too narrow to stay open). Written to ICON_GLYPHS_SMALL (same keys).
 */
var SMALL = {};
var SMALL_UP_TO = {}; /* round 3: the largest size a small drawing is used at, 16 (default) or 20 */
function small(name, markup, upTo) {
	if (SMALL[name]) {
		throw new Error('small twice: ' + name);
	}
	SMALL[name] = markup;
	SMALL_UP_TO[name] = upTo || 16;
}
function candidate(name, label, markup) {
	if (!CANDIDATES[name]) {
		CANDIDATES[name] = [];
	}
	CANDIDATES[name].push({ label: label, markup: markup });
	return markup;
}

/* --- Candidates (drawn first, so the glyphs below can pick one) --- */

/* clock: A hands only; B with four ticks; C 10:10 with a 12 o'clock tick */
var CLOCK_A = candidate('clock', 'A', MARK_RING + path(handsD(12, 12, 9)));
var CLOCK_B = candidate('clock', 'B', MARK_RING + path(handsD(12, 12, 9)) + path('M12 3V4.5M21 12H19.5M12 21V19.5M3 12H4.5'));
var CLOCK_C = candidate('clock', 'C', MARK_RING + path(handTo(12, 12, 3.75, 305) + handTo(12, 12, 5.5, 60)) + path('M12 3V4.5'));

/* qr-code: three square finders (corner 1.5, not the usual 3), each with a centre mark, and a quadrant of modules */
var QR_FINDERS = boxD(3, 3, 10, 10, 1.5) + boxD(14, 3, 21, 10, 1.5) + boxD(3, 14, 10, 21, 1.5);
var QR_MODULES = path('M14 14H17V17M21 17.5V21H17.5') + dots([[21, 14], [14, 21]]);
var QR_A = (path(QR_FINDERS) + path(boxD(5.5, 5.5, 7.5, 7.5, 0.5) + boxD(16.5, 5.5, 18.5, 7.5, 0.5) + boxD(5.5, 16.5, 7.5, 18.5, 0.5)) + QR_MODULES);
var QR_B = (path(QR_FINDERS) + largeDots([[6.5, 6.5], [17.5, 6.5], [6.5, 17.5]]) + QR_MODULES);

/* key: A diagonal; B horizontal */
var KEY_A = (circle(7.5, 16.5, 4.5) + path('M10.68 13.32L20 4M17.5 6.5L20 9M14.5 9.5L16.5 11.5'));
var KEY_B = (circle(7, 12, 5) + path('M12 12H21V15.5M17 12V15'));

/* palette: A dots in the wells, a deep round scoop; B open rings, a shallower scoop */
var PALETTE_A = (path(bittenDiscD(12, 12, 10, 18.75, 18.75, 4, 2)) + dots(onArc(11.5, 11.5, 5.5, 195, 375, 4)));
var PALETTE_B = (path(bittenDiscD(12, 12, 10, 21.5, 15, 5, 1.5)) + path((function () {
	var wells = onArc(11.25, 11.75, 5.5, 195, 375, 4);
	var d = '';
	for (var i = 0; i < wells.length; i++) {
		d += ringD(wells[i][0], wells[i][1], 1.25);
	}
	return d;
})()));

/* whatsapp: A handset as an outline; B handset solid */
var BUBBLE = roundBubbleD(12.5, 11.5, 9, 3, 21, 215, 245);
var WHATSAPP_A = (path(BUBBLE) + path(handsetD(0.5, 12.5, 11.5)));
var WHATSAPP_B = (path(BUBBLE) + '<path fill="currentColor" d="' + handsetD(0.42, 12.5, 11.5) + '"/>');

/* --- Round 2 candidates --- */

/* whatsapp: the bubble uses the full 20 circle; the handset is the phone's band, as an outline */
var WHATSAPP_BUBBLE = roundBubbleD(12, 12, 10, 2.6, 21.4, 207, 236);
var WHATSAPP_R2_A = (path(WHATSAPP_BUBBLE) + path(handsetBandD(17, 7, 10, 6, 4.25, 34, 1.5, 1)));
var WHATSAPP_R2_B = (path(WHATSAPP_BUBBLE) + path(handsetBandD(17.5, 6.5, 11, 7, 5, 30, 1.75, 1)));
/* phone: the same band at full size */
var PHONE = path(handsetBandD(21, 3, 18, 12, 9, 28, 3, 2));

/* refresh / history: a normal head; 'base' and 'balance' */
var ROUND2_R = 8.5;
var ROUND2_END = 48;
var ROUND2_GAP = 62;
var REFRESH_BASE = roundArrow(12, 12, ROUND2_R, ROUND2_END + ROUND2_GAP, ROUND2_END, 'base', HEAD, false);
var REFRESH_BALANCE = roundArrow(12, 12, ROUND2_R, ROUND2_END + ROUND2_GAP, ROUND2_END - 12, 'balance', HEAD, false);
var HISTORY_BASE = roundArrow(12, 12, ROUND2_R, ROUND2_END + ROUND2_GAP, ROUND2_END, 'base', HEAD, true);
var HISTORY_BALANCE = roundArrow(12, 12, ROUND2_R, ROUND2_END + ROUND2_GAP, ROUND2_END - 12, 'balance', HEAD, true);
console.log('round arrow clearance from the arc start: base', num(REFRESH_BASE.clear), '| balance', num(REFRESH_BALANCE.clear));
var HISTORY_HANDS = path(handsD(12, 12, ROUND2_R * 0.7));
candidate('refresh', 'base', path(REFRESH_BASE.d));
candidate('refresh', 'balance', path(REFRESH_BALANCE.d));
candidate('history', 'base', path(HISTORY_BASE.d) + HISTORY_HANDS);
candidate('history', 'balance', path(HISTORY_BALANCE.d) + HISTORY_HANDS);

/* wifi: dot and arcs about it; 2 arcs or 3 */
function wifiCubics(radii, spread, cy) {
	var runs = [];
	for (var i = 0; i < radii.length; i++) {
		runs.push(arcCubics(12, cy, radii[i], -spread, spread));
	}
	return runs;
}
var WIFI3 = { runs: wifiCubics([4.5, 9, 13.5], 45, 18.5), dot: [12, 18.5] };
var WIFI2 = { runs: wifiCubics([6, 12], 45, 17.5), dot: [12, 17.5] }; /* ink 5.5 to 18.7: centred */
function runsD(runs) {
	var d = '';
	for (var i = 0; i < runs.length; i++) {
		d += cubicsD({ pieces: [runs[i]], whole: false }, false);
	}
	return d;
}
function wifiGlyph(w) { return path(runsD(w.runs)) + dots([w.dot]); }
var WIFI_3 = candidate('wifi', '3 arcs', wifiGlyph(WIFI3));
var WIFI_2 = candidate('wifi', '2 arcs', wifiGlyph(WIFI2));
var WIFI_CHOSEN = WIFI2;
/* wifi-off: the slash spans the wifi's height, moved 0.75 up-right of the centre line so it clears the dot */
var WIFI_OFF = path(runsD(WIFI_CHOSEN.runs)) + dots([WIFI_CHOSEN.dot]) + path(slashD(6.25, 5.5, 13));
var EYE_D = 'M2 12C4.5 7.5 8 5 12 5S19.5 7.5 22 12C19.5 16.5 16 19 12 19S4.5 16.5 2 12Z';
/* eye-off: the whole eye with its pupil, and the slash from corner to corner of the eye's ink */
var EYE_OFF = path(EYE_D) + circle(12, 12, 3) + path(slashD(5, 5, 14));

/* loader: A track + quarter; B eight spokes fading in three steps; C a comet in three steps */
var LOADER_A = candidate('loader', 'A', '<circle cx="12" cy="12" r="9" opacity="0.25"/>' + path('M12 3A9 9 0 0 1 21 12'));
function spokesD(list) {
	var d = '';
	for (var i = 0; i < list.length; i++) {
		var a = polar(12, 12, 4.5, list[i]);
		var b = polar(12, 12, 9, list[i]);
		d += 'M' + pt(a[0], a[1]) + 'L' + pt(b[0], b[1]);
	}
	return d;
}
var LOADER_B = candidate('loader', 'B', path(spokesD([0, 45])) + '<path opacity="0.55" d="' + spokesD([270, 315]) + '"/>' + '<path opacity="0.25" d="' + spokesD([90, 135, 180, 225]) + '"/>');
function arcPathD(r, a, b) {
	var p0 = polar(12, 12, r, a);
	var p1 = polar(12, 12, r, b);
	return 'M' + pt(p0[0], p0[1]) + 'A' + num(r) + ' ' + num(r) + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + pt(p1[0], p1[1]);
}
var LOADER_C = candidate('loader', 'C', path(arcPathD(9, 0, 90)) + '<path opacity="0.55" d="' + arcPathD(9, 278, 346) + '"/>' + '<path opacity="0.25" d="' + arcPathD(9, 196, 264) + '"/>');


/* alert-triangle: the mark (stem 4, gap 3.5 to the dot) at three heights, to judge by eye */
var TRIANGLE_D = 'M10.27 4L2.47 17.5A2 2 0 0 0 4.2 20.5H19.8A2 2 0 0 0 21.53 17.5L13.73 4A2 2 0 0 0 10.27 4Z';
function alertMark(top) { return path('M12 ' + num(top) + 'V' + num(top + 4)) + dots([[12, top + 7.5]]); }
var ALERT_0 = candidate('alert-triangle', 'round 1 (stem 9.75)', path(TRIANGLE_D) + alertMark(9.75));
var ALERT_1 = candidate('alert-triangle', 'up 0.5 (stem 9.25)', path(TRIANGLE_D) + alertMark(9.25));
var ALERT_2 = candidate('alert-triangle', 'up 1 (stem 8.75)', path(TRIANGLE_D) + alertMark(8.75));

/* key: a larger bow with a hole, the shaft and teeth on whole units */
var KEY_R2 = candidate('key', 'round 2', circle(8, 12, 6) + circle(8, 12, 2.25) + path('M14 12H21.5V16.5M17.5 12V15.5'));

/* book: two pages as straight-sided quads; every turn has the squircle corner; the spine ends on the corner curves */
function cornerMiddle(previous, vertex, next, size) {
	var back = unitTowards(vertex, previous);
	var ahead = unitTowards(vertex, next);
	var c = 0.2 * size;
	var p0 = [vertex[0] + back[0] * size, vertex[1] + back[1] * size];
	var p1 = [vertex[0] + back[0] * c, vertex[1] + back[1] * c];
	var p2 = [vertex[0] + ahead[0] * c, vertex[1] + ahead[1] * c];
	var p3 = [vertex[0] + ahead[0] * size, vertex[1] + ahead[1] * size];
	return cubicAt([p0, p1, p2, p3], 0.5);
}
var BOOK_POINTS = [[12, 6, 2.5], [21, 4, 2.5], [21, 19, 2.5], [12, 21, 2.5], [3, 19, 2.5], [3, 4, 2.5]];
var BOOK_TOP = cornerMiddle([3, 4], [12, 6], [21, 4], 2.5);
var BOOK_FOOT = cornerMiddle([21, 19], [12, 21], [3, 19], 2.5);
var BOOK = path(poly(BOOK_POINTS, true)) + path('M12 ' + num(BOOK_TOP[1]) + 'V' + num(BOOK_FOOT[1]));

/* calendar-clock: a smaller badge (r 4 at 18, 18) with a clear 4-unit gap to the header and the cut outline */
var CALENDAR_CLOCK = path(poly([[10.5, 21], [3, 21, 5], [3, 5, 5], [21, 5, 5], [21, 10.5]], false) + 'M3 10H21M8 3V7M16 3V7') + circle(18, 18, 4) + path(handsD(18, 18, 4));

/* thumbs: a straight wrist-to-thumb line, one round thumb tip, squircle palm corners */
function thumbD(flip) {
	function y(v) { return flip ? 24 - v : v; }
	var hand = poly([[14.3, y(5.4)], [13.6, y(9), 1.5], [19.5, y(9), 3], [18.3, y(21), 3], [7, y(21)]], false).replace(/^M[^L]+/, '');
	return 'M7 ' + num(y(10)) + 'L10.4 ' + num(y(3.9)) + 'A2.1 2.1 0 0 ' + (flip ? 0 : 1) + ' 14.3 ' + num(y(5.4)) + hand;
}
function cuffD(flip) {
	function y(v) { return flip ? 24 - v : v; }
	return poly([[7, y(10)], [3, y(10), 2.5], [3, y(21), 2.5], [7, y(21)]], true);
}

/* list: the records list (navigation): a small open square per row, so it is not list-bullet */
var LIST = path(boxD(3.5, 4.5, 6.5, 7.5, 1) + boxD(3.5, 10.5, 6.5, 13.5, 1) + boxD(3.5, 16.5, 6.5, 19.5, 1)) + path('M10 6H21M10 12H21M10 18H21');

/* ==========================================================================
 * Round 3 (13 Dec): judged by the clear-space test (clog.mjs) and pixel-true renders.
 * ========================================================================== */

/*
 * whatsapp is a brand mark: it follows its owner's shape. Fitted to the public mark (13 Dec, fix round):
 * - the ring is our line on a circle of centre-line radius 9.4 (the mark's ring centre-line mapped to 9.4);
 * - the tail leaves the circle at clock 239.5 (upper edge) and meets it again at 209.5 (lower edge), so the
 *   lower edge rises from the tip to the circle and leaves a notch above the circle's bottom; tip (2.3, 21.6);
 * - the receiver is one closed solid path (stroke="none"): a band round a centre at its upper right with an
 *   earpiece pad and a mouthpiece pad stepping in on the hollow side. Its numbers were tuned against the
 *   mark's handset (overlap 0.90 intersection over union on the 24 grid), not traced.
 */
var WA_RING = 9.4;
var WA_TAIL_UPPER = 239.5;
var WA_TAIL_LOWER = 209.5;
var WA_TIP = [2.3, 21.6];
var WA_RECEIVER = { cx: 14.82, cy: 9.27, ro: 7.71, tn: 2.06, te: 3.02, tm: 3.05, ear: 290.25, mouth: 160.22, de: 36.57, dm: 35.81, oc: 2.16, ic: 0.79 };
function whatsappBubbleD() {
	var a = polar(12, 12, WA_RING, WA_TAIL_UPPER);
	var b = polar(12, 12, WA_RING, WA_TAIL_LOWER);
	return 'M' + pt(a[0], a[1]) + 'A' + num(WA_RING) + ' ' + num(WA_RING) + ' 0 1 1 ' + pt(b[0], b[1]) + 'L' + pt(WA_TIP[0], WA_TIP[1]) + 'Z';
}
/* arc samples for the receiver, every 5 degrees, never nearer a corner than its size */
function receiverArc(cx, cy, r, from, to, skipFrom, skipTo) {
	var list = [];
	var steps = Math.max(2, Math.ceil(Math.abs(to - from) / 5));
	var skipA = skipFrom / r * 180 / Math.PI;
	var skipB = skipTo / r * 180 / Math.PI;
	for (var i = 1; i < steps; i++) {
		var a = from + (to - from) * i / steps;
		if (Math.abs(a - from) < skipA || Math.abs(to - a) < skipB) {
			continue;
		}
		list.push(polar(cx, cy, r, a));
	}
	return list;
}
/*
 * The receiver: a band round (cx, cy); its outer edge radius ro runs from the ear end (clock ear) to the
 * mouth end (clock mouth); the neck is tn thick; the ear pad te thick and de degrees long; the mouth pad
 * tm thick and dm degrees long; outer corners oc, the steps ic (squircle corners by poly()).
 */
function receiverD(p) {
	var points = [];
	function push(q, size) { points.push([q[0], q[1], size || 0]); }
	function run(list) { for (var i = 0; i < list.length; i++) { push(list[i]); } }
	var rn = p.ro - p.tn;
	var re = p.ro - p.te;
	var rm = p.ro - p.tm;
	push(polar(p.cx, p.cy, p.ro, p.ear), p.oc);
	run(receiverArc(p.cx, p.cy, p.ro, p.ear, p.mouth, p.oc * 1.2, p.oc * 1.2));
	push(polar(p.cx, p.cy, p.ro, p.mouth), p.oc);
	push(polar(p.cx, p.cy, rm, p.mouth), p.oc);
	run(receiverArc(p.cx, p.cy, rm, p.mouth, p.mouth + p.dm, p.oc * 1.2, p.ic * 1.2));
	push(polar(p.cx, p.cy, rm, p.mouth + p.dm), p.ic);
	push(polar(p.cx, p.cy, rn, p.mouth + p.dm), p.ic);
	run(receiverArc(p.cx, p.cy, rn, p.mouth + p.dm, p.ear - p.de, p.ic * 1.2, p.ic * 1.2));
	push(polar(p.cx, p.cy, rn, p.ear - p.de), p.ic);
	push(polar(p.cx, p.cy, re, p.ear - p.de), p.ic);
	run(receiverArc(p.cx, p.cy, re, p.ear - p.de, p.ear, p.ic * 1.2, p.oc * 1.2));
	push(polar(p.cx, p.cy, re, p.ear), p.oc);
	return poly(points, true);
}
var WHATSAPP_R3 = candidate('whatsapp', 'brand shape', path(whatsappBubbleD()) + '<path fill="currentColor" stroke="none" d="' + receiverD(WA_RECEIVER) + '"/>');
candidate('whatsapp', 'outline (comparison only)', path(whatsappBubbleD()) + path(receiverD(WA_RECEIVER)));

/* phone: round 1's receiver (pads and a thinner neck), the generic phone */
var PHONE_R1 = path('M3 6C3 4.2 4.2 3 6 3H8.5L10.5 8L8 9.5A11 11 0 0 0 14.5 16L16 13.5L21 15.5V18C21 19.8 19.8 21 18 21A15 15 0 0 1 3 6Z');

/* qr-code default: finders 7.5 wide with a line-sized centre dot; modules two Ls and a dot */
var QR3_FINDERS = boxD(2.5, 2.5, 10, 10, 1.5) + boxD(14, 2.5, 21.5, 10, 1.5) + boxD(2.5, 14, 10, 21.5, 1.5);
var QR3_DEFAULT = path(QR3_FINDERS) + dots([[6.25, 6.25], [17.75, 6.25], [6.25, 17.75]]) + path('M14 14H17.5V17.5M21.5 17.5V21.5H18') + dots([[21.5, 14]]);
/* qr-code small (16): (a) solid finders; (b) hollow finders, no centre */
var QR3_SMALL_SOLID = ('<path fill="currentColor" d="' + QR3_FINDERS + '"/>' + path('M14 14H17.5V17.5M21.5 17.5V21.5H18'));
var QR3_SMALL_HOLLOW = (path(QR3_FINDERS) + path('M14 14H17.5V17.5M21.5 17.5V21.5H18'));

/* palette: wells moved in (arc r 4.25 about the body's centre), dots; four by default, three small */
var PALETTE_BODY = bittenDiscD(12, 12, 10, 21.5, 15, 5, 1.5);
var PALETTE_R3 = path(PALETTE_BODY) + dots(onArc(10.75, 11.5, 4.25, 200, 380, 4));
var PALETTE_R3_SMALL = path(PALETTE_BODY) + dots(onArc(10.75, 11.5, 4.25, 210, 370, 3));

/* calendar-clock: both hands reach the rim (12 and 4 o'clock), so nothing floats inside the small badge */
function badgeHandsD(cx, cy, r) {
	var four = polar(cx, cy, r, 120);
	return 'M' + pt(cx, cy - r) + 'V' + num(cy) + 'L' + pt(four[0], four[1]);
}
var CALENDAR_CLOCK_R3 = path(poly([[10.5, 21], [3, 21, 5], [3, 5, 5], [21, 5, 5], [21, 10.5]], false) + 'M3 10H21M8 3V7M16 3V7') + circle(18, 18, 4) + path(badgeHandsD(18, 18, 4));

/* punctuation at 16: the dot 4.5 from the stem's end (not 3.5), stem 1 shorter, same centre */
function alertMarkSmall(top) { return path('M12 ' + num(top) + 'V' + num(top + 3)) + dots([[12, top + 7.5]]); }

group('Navigation');
add('list', LIST);
add('calendar', path(CALENDAR_BODY) + path(CALENDAR_MARKS));
add('user', circle(12, 7, 4) + path(shoulders(4, 20, 21, 6.25)));
add('users', circle(7, 7.5, 3) + path(shoulders(2, 12, 20, 5)) + circle(17, 6.5, 3) + path('M17 13.25A5 6.75 0 0 1 22 20'));
add('user-plus', circle(9, 7, 4) + path(shoulders(2, 16, 21, 6.25)) + path(plusD(19, 10, ARM_BADGE)));
add('bar-chart', path('M3 21H21') + path('M7 21V13M12 21V5M17 21V9'));
add('file', path(FILE_SHEET) + path(FILE_FOLD) + path('M8 13H16M8 17H13'));
add('house', path('M2.5 11L12 3L21.5 11') + path(poly([[5, 9], [5, 21, 4], [19, 21, 4], [19, 9]], false)) + path('M10 21V17A2 2 0 0 1 14 17V21'));
add('sign-out', path(FRAME_OUT) + path('M9 12H21' + headRight(21, 12)));
add('settings', path('M3 6H7M11 6H21M3 12H13M17 12H21M3 18H5M9 18H21') + circle(9, 6, 2) + circle(15, 12, 2) + circle(7, 18, 2));
add('briefcase', path(boxD(2, 8, 22, 20)) + path(poly([[8, 8], [8, 4, 3], [16, 4, 3], [16, 8]], false)) + path('M2 13.5H22'));
add('rupee', path('M7 4H18M7 9H18M7 4H9.5A5 5 0 0 1 9.5 14H7L14.5 21'));
add('menu', path('M4 6H20M4 12H20M4 18H20'));
add('menu-two-lines', path('M4 9H20M4 15H20'));
add('menu-two-lines-short', path('M4 9H20M4 15H14'));
add('menu-staggered', path('M4 6H20M4 12H16M4 18H12'));
add('book', BOOK);
/* the hook, the stem and the dot read as one character, centred on the ring: mark 6.15..17.75 */
add('help-circle', MARK_RING + path('M9.5 9.25A2.5 2.5 0 1 1 13 11.54C12.4 11.8 12 12.4 12 13.05V13.25') + dots([[12, 16.75]]));

group('Actions');
add('pencil', path('M4 20L6 15L17 4A2.12 2.12 0 0 1 20 7L9 18Z') + path('M6 15L9 18'));
add('check', path('M4 12.5L9 17.5L20 6.5'));
add('plus', path(plusD(12, 12, ARM)));
add('x', path(crossD(12, 12, ARM)));
add('x-small', path(crossD(12, 12, ARM_SMALL)));
add('download', path('M12 3V15' + headDown(12, 15)) + path(TRAY));
add('trash', path('M3 7H21') + path(poly([[9, 7], [9, 3, 3], [15, 3, 3], [15, 7]], false)) + path(poly([[5, 7], [6, 21, 3], [18, 21, 3], [19, 7]], false)) + path('M10 11V17M14 11V17'));
add('copy', path(boxD(8, 8, 21, 21)) + path(poly([[16, 8], [16, 3, 4], [3, 3, 4], [3, 16, 4], [8, 16]], false)));
add('undo', path('M4 8H15A5.5 5.5 0 0 1 15 19H11' + headLeft(4, 8)));
/* two entries come straight down, turn 45 degrees with the squircle corner, meet, and leave as one arrow */
add('merge', path(poly([[6, 3], [6, 5.5, 3], [12, 11.5], [12, 21]], false) + poly([[18, 3], [18, 5.5, 3], [12, 11.5]], false) + headDown(12, 21)));
add('archive', path(boxD(2, 3, 22, 9)) + path(poly([[4, 9], [4, 21, 4], [20, 21, 4], [20, 9]], false)) + path('M10 13H14'));
/* the flap leaves each top corner from the middle of its curve (3, 5) and (21, 5), and turns with a squircle corner */
add('mail', path(boxD(2, 4, 22, 20)) + path(poly([[3, 5], [12, 12.5, 4], [21, 5]], false)));
add('whatsapp', WHATSAPP_R3);
add('search', circle(11, 11, 7) + path('M16 16L20 20'));

group('Chevrons and arrows');
add('chevron-right', path('M9 6L15 12L9 18'));
add('chevron-down', path('M6 9L12 15L18 9'));
add('chevron-left', path('M15 6L9 12L15 18'));
add('chevron-up', path('M6 15L12 9L18 15'));
add('more-vertical', largeDots([[12, 5], [12, 12], [12, 19]]));
add('more-horizontal', largeDots([[5, 12], [12, 12], [19, 12]]));
add('arrow-left', path('M5 12H19' + headLeft(5, 12)));
add('arrow-right', path('M5 12H19' + headRight(19, 12)));
add('arrow-up', path('M12 5V19' + headUp(12, 5)));
add('arrow-down', path('M12 5V19' + headDown(12, 19)));
add('external-link', path(poly([[11, 5], [3, 5, 5], [3, 21, 5], [19, 21, 5], [19, 13]], false)) + path('M10 14L21 3' + headUpRight(21, 3)));
add('grip', largeDots([[9, 6], [15, 6], [9, 12], [15, 12], [9, 18], [15, 18]]));

group('Status');
add('clock', CLOCK_A);
add('circle-slash', MARK_RING + path('M5.64 5.64L18.36 18.36'));
/* the mark sits at the triangle's optical centre (about 14), lower than its box centre */
add('alert-triangle', ALERT_2);
add('info', MARK_RING + path('M12 11.5V16.5') + dots([[12, 8]]));
add('lock', path(boxD(5, 10, 19, 21)) + path('M8 10V7A4 4 0 0 1 16 7V10') + path('M12 14.5V16.5'));
add('eye', path('M2 12C4.5 7.5 8 5 12 5S19.5 7.5 22 12C19.5 16.5 16 19 12 19S4.5 16.5 2 12Z') + circle(12, 12, 3));
add('eye-off', EYE_OFF);
add('wifi', WIFI_2);
add('wifi-off', WIFI_OFF);
add('check-circle', MARK_RING + path('M8 12.5L10.5 15L16 9.5'));
add('x-circle', MARK_RING + path(crossD(12, 12, ARM_RING)));
add('loader', LOADER_A);

group('Scheduling and place');
add('calendar-clock', CALENDAR_CLOCK_R3);
add('repeat', path(poly([[4, 11], [4, 6, 4], [20, 6]], false) + headRight(20, 6)) + path(poly([[20, 13], [20, 18, 4], [4, 18]], false) + headLeft(4, 18)));
add('map-pin', path('M12 21.5C9 18.8 5 14.5 5 10A7 7 0 0 1 19 10C19 14.5 15 18.8 12 21.5Z') + circle(12, 10, 2.5));
add('video', path(boxD(2, 6, 16, 18)) + path(poly([[16, 10], [22, 6.5, 2.5], [22, 17.5, 2.5], [16, 14]], false)));
add('phone', PHONE_R1);

group('Money');
add('receipt', path(poly([[5, 21], [5, 3, 5], [19, 3, 5], [19, 21], [15.5, 19], [12, 21], [8.5, 19]], true)) + path('M9 8H15M9 12H15'));
add('printer', path(poly([[6, 17], [2, 17, 3], [2, 8, 3], [22, 8, 3], [22, 17, 3], [18, 17]], false)) + path(poly([[6, 8], [6, 3, 3], [18, 3, 3], [18, 8]], false)) + path(boxD(6, 13, 18, 21)));
add('wallet', path(boxD(2, 4.5, 22, 19.5)) + path('M22 9.5H18A2.5 2.5 0 0 0 18 14.5H22'));
add('bank', path('M3 9L12 3L21 9Z') + path('M6 12.75V17.25M12 12.75V17.25M18 12.75V17.25') + path('M3 21H21'));
/* the owner's decision (fix round): round 1's square in square at 20 and 24 */
add('qr-code', QR_A);
add('credit-card', path(boxD(2, 5, 22, 19)) + path('M2 10H22M6 15H10'));
add('percent', path('M19 5L5 19') + circle(7, 7, 2.5) + circle(17, 17, 2.5));

group('Messages and care');
add('send', path('M21 3L2.5 10.5L10 14L13.5 21.5Z') + path('M10 14L21 3'));
add('message', path(poly([[3, 3, 5], [21, 3, 5], [21, 17, 5], [12.5, 17], [8, 21], [8, 17], [3, 17, 5]], true)));
add('bell', path('M4 16H20C18.5 14.5 18 13 18 11V10A6 6 0 0 0 6 10V11C6 13 5.5 14.5 4 16Z') + path('M10 19.75A2 2 0 0 0 14 19.75') + path('M12 2.5V4'));
add('target', RING + circle(12, 12, 6) + dots([[12, 12]]));
add('clipboard', path(poly([[9, 4], [4, 4, 5], [4, 22, 5], [20, 22, 5], [20, 4, 5], [15, 4]], false)) + path(boxD(9, 2, 15, 8)) + path('M8.5 13H15.5M8.5 17H13'));
add('package', path('M12 2L21 7V17L12 22L3 17V7Z') + path('M3 7L12 12L21 7M12 12V22M7.5 4.5L16.5 9.5'));

group('Account and settings');
add('shield', path(poly([[4, 11], [4, 5, 3], [12, 2], [20, 5, 3], [20, 11]], false) + 'C20 16 16.5 20 12 22C7.5 20 4 16 4 11'));
add('key', KEY_R2);
add('globe', RING + ellipse(12, 12, 4, 10) + path('M2 12H22'));
/* a short home bar instead of a dot */
add('smartphone', path(boxD(6, 2, 18, 22)) + path('M10 18.5H14'));
add('palette', PALETTE_R3);
add('building', path(poly([[3, 21], [3, 3, 4], [15, 3, 4], [15, 21]], false) + poly([[15, 9], [21, 9, 3], [21, 21]], false) + 'M2 21H22M7 8H11M7 12H11M7 16H11'));
add('sidebar-left', path(SIDEBAR_BOX) + path(SIDEBAR_LEFT));
add('sidebar-right', path(SIDEBAR_BOX) + path(SIDEBAR_RIGHT));
add('sidebar-left-close', path(SIDEBAR_BOX) + path(SIDEBAR_LEFT) + path(smallChevronLeft(15.5)));
add('sidebar-left-open', path(SIDEBAR_BOX) + path(SIDEBAR_LEFT) + path(smallChevronRight(15.5)));
add('sidebar-right-close', path(SIDEBAR_BOX) + path(SIDEBAR_RIGHT) + path(smallChevronRight(8.5)));
add('sidebar-right-open', path(SIDEBAR_BOX) + path(SIDEBAR_RIGHT) + path(smallChevronLeft(8.5)));
add('user-circle', RING + circle(12, 9, 3.5) + path('M5.4 19.5A7 5 0 0 1 18.6 19.5'));

group('Files and things');
add('image', path(boxD(3, 3, 21, 21)) + circle(16, 7.5, 1.5) + path('M3 16L7 12L16 21M12 17L17 12L21 16'));
add('upload', path('M12 15V3' + headUp(12, 3)) + path(TRAY));
add('folder', path(poly([[2, 21, 5], [2, 3, 5], [10, 3], [12, 6], [22, 6, 5], [22, 21, 5]], true)));
add('paperclip', path('M18 8V16A6 6 0 0 1 6 16V6A4 4 0 0 1 14 6V16A2 2 0 0 1 10 16V8'));
add('share', circle(18, 5, 3) + circle(6, 12, 3) + circle(18, 19, 3) + path('M8.59 10.49L15.41 6.51M8.59 13.51L15.41 17.49'));
add('tag', path(poly([[3, 12], [3, 3, 4], [12, 3], [21, 12, 4], [12, 21]], true)) + dots([[7.5, 7.5]]));
add('pin', path('M8 3H16M10 3V8.5L7 13H17L14 8.5V3M12 13V21'));
add('star', path(starD()));
add('camera', path(poly([[2, 6, 5], [7.5, 6], [9, 3.5], [15, 3.5], [16.5, 6], [22, 6, 5], [22, 21, 5], [2, 21, 5]], true)) + circle(12, 13.5, 4));

group('Lists and editor');
add('list-bullet', path('M10 6H20M10 12H20M10 18H16') + dots([[5, 6], [5, 12], [5, 18]]));
add('list-numbered', path('M11 7H21M11 17H21') + path('M4.5 5.5L6.5 4V10M4 15.5A2 2 0 0 1 8 15.5C8 17 4 18.5 4 20H8'));
add('checklist', path('M3 7L5 9L9 5M3 17L5 19L9 15') + path('M13 7H21M13 17H21'));
add('minus', path(minusD(12, 12, ARM)));
add('link', path(linkD()));
add('filter', path('M4 7H20M7 12H17M10 17H14'));
add('sort', path('M8 20V4' + headUp(8, 4)) + path('M16 4V20' + headDown(16, 20)));
add('history', path(HISTORY_BASE.d) + HISTORY_HANDS);

group('Theme');
add('monitor', path(boxD(2, 3, 22, 17)) + path('M8 21H16M12 17V21'));
add('sun', circle(12, 12, 3.5) + path((function () { var d = ''; for (var a = 0; a < 360; a += 45) { var p0 = polar(12, 12, 7.25, a); var p1 = polar(12, 12, 9.75, a); d += 'M' + pt(p0[0], p0[1]) + 'L' + pt(p1[0], p1[1]); } return d; })()));
add('moon', path('M20.96 12.9A9 9 0 1 1 11.1 3.04A7 7 0 0 0 20.96 12.9Z'));

group('From the usage references');
add('compose', path(poly([[11, 4], [4, 4, 5], [4, 20, 5], [20, 20, 5], [20, 13]], false)) + path('M9 15V12L17.5 3.5A2.12 2.12 0 0 1 20.5 6.5L12 15Z'));
add('sparkle', path('M10 5Q11 12 18 13Q11 14 10 21Q9 14 2 13Q9 12 10 5Z') + path(plusD(18.5, 5.5, 2.5)));
add('mic', path(boxD(9, 3, 15, 14)) + path('M5 11A7 7 0 0 0 19 11M12 18V21M9 21H15'));
add('thumbs-up', path(cuffD(false)) + path(thumbD(false)));
add('thumbs-down', path(cuffD(true)) + path(thumbD(true)));
add('expand', path('M3 21L21 3' + headUpRight(21, 3) + 'M3 16V21H8'));
add('refresh', path(REFRESH_BASE.d));
add('sign-in', path(FRAME_IN) + path('M3 12H15' + headRight(15, 12)));

/* --- Small drawings (16px), found by looking at every icon at 16 with a 1.36 line --- */
/* qr-code: the owner's decision (fix round): round 1's option B, a dot in each finder, at 16 */
small('qr-code', QR_B);
/* palette: three wells */
small('palette', PALETTE_R3_SMALL);
/* list: the tiny squares are solid (a dot for a tiny square) */
small('list', '<path fill="currentColor" d="' + boxD(4, 5, 6, 7, 0.4) + boxD(4, 11, 6, 13, 0.4) + boxD(4, 17, 6, 19, 0.4) + '"/>' + path('M10 6H21M10 12H21M10 18H21'));
/* key: the bow without its hole */
small('key', circle(8, 12, 6) + path('M14 12H21.5V16.5M17.5 12V15.5'));
/* building: two windows instead of three */
small('building', path(poly([[3, 21], [3, 3, 4], [15, 3, 4], [15, 21]], false) + poly([[15, 9], [21, 9, 3], [21, 21]], false) + 'M2 21H22M7 9H11M7 15H11'));
/* eye-off: without its pupil at 16 */
small('eye-off', path(EYE_D) + path(slashD(5, 5, 14)));
/* punctuation: the dot further from the stem */
small('alert-triangle', path(TRIANGLE_D) + alertMarkSmall(8.75));
small('info', MARK_RING + path('M12 12.5V16.5') + dots([[12, 8]]));
small('help-circle', MARK_RING + path('M9.75 9A2.25 2.25 0 1 1 12.92 11.06C12.35 11.3 12 11.7 12 12.15') + dots([[12, 16.65]]));
/* grip: the dots at the line's small size */
small('grip', dots([[9, 6], [15, 6], [9, 12], [15, 12], [9, 18], [15, 18]]));
/* pencil: no line across the tip (the tip reads solid) */
small('pencil', path('M4 20L6 15L17 4A2.12 2.12 0 0 1 20 7L9 18Z'));
/* image: the sun a dot, clear of the frame and the hills */
small('image', path(boxD(3, 3, 21, 21)) + dots([[15, 8]]) + path('M3 16L7 12L16 21M12 17L17 12L21 16'));
var smallNames = Object.keys(SMALL);
for (var sn = 0; sn < smallNames.length; sn++) {
	if (!GLYPHS[smallNames[sn]]) {
		throw new Error('small drawing without a glyph: ' + smallNames[sn]);
	}
}

/* --- Write glyphs.js: one line an icon, in group order --- */
var lines = [];
lines.push('/* ==========================================================================');
lines.push(' * Mako SaaS icon pack: 115 line icons on a 24 grid. Generated by draw.mjs; do not edit by hand.');
lines.push(' * Wrapper: <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">');
lines.push(' * Dots: <path class="icon-dot"> (1.6 x the line) and <path class="icon-dot-large"> (2.4 x), zero-length round caps.');
lines.push(' * ========================================================================== */');
lines.push('var ICON_GLYPHS = {');
var total = 0;
for (var g = 0; g < GROUPS.length; g++) {
	lines.push('\t/* ' + GROUPS[g].title + ' */');
	for (var n = 0; n < GROUPS[g].names.length; n++) {
		var name = GROUPS[g].names[n];
		total++;
		lines.push('\t\'' + name + '\': \'' + GLYPHS[name] + '\',');
	}
}
lines[lines.length - 1] = lines[lines.length - 1].replace(/,$/, '');
lines.push('};');
lines.push('');
lines.push('');
lines.push('/* Small drawings: used at 16px only (same keys as ICON_GLYPHS; see the spec, Small drawings) */');
lines.push('var ICON_GLYPHS_SMALL = {');
for (var sm = 0; sm < GROUPS.length; sm++) {
	for (var sk = 0; sk < GROUPS[sm].names.length; sk++) {
		if (SMALL[GROUPS[sm].names[sk]]) {
			lines.push('\t\'' + GROUPS[sm].names[sk] + '\': \'' + SMALL[GROUPS[sm].names[sk]] + '\',');
		}
	}
}
lines[lines.length - 1] = lines[lines.length - 1].replace(/,$/, '');
lines.push('};');
lines.push('');
lines.push('/* The largest size each small drawing is used at: 16 (the default) or 20 (round 3; set by the clear-space test) */');
lines.push('var ICON_SMALL_UP_TO = ' + JSON.stringify(SMALL_UP_TO) + ';');
lines.push('');
lines.push('var ICON_GROUPS = ' + JSON.stringify(GROUPS.map(function (item) { return { title: item.title, names: item.names }; })) + ';');
lines.push('');
writeFileSync(HERE + 'glyphs.js', lines.join('\n'));

/* --- Write candidates.js: every candidate drawing, the chosen one marked (for the review pictures) --- */
var chosen = {};
var candidateNames = Object.keys(CANDIDATES);
for (var c = 0; c < candidateNames.length; c++) {
	var list = CANDIDATES[candidateNames[c]];
	for (var l = 0; l < list.length; l++) {
		/* chosen = the default drawing, or the small drawing (then used up to its switch point) */
		list[l].chosen = list[l].markup === GLYPHS[candidateNames[c]] || list[l].markup === SMALL[candidateNames[c]];
	}
}
writeFileSync(HERE + 'candidates.js', '/* Generated by draw.mjs: candidate drawings for the review pictures (the chosen one is in glyphs.js). */\nvar ICON_CANDIDATES = ' + JSON.stringify(CANDIDATES, null, '\t') + ';\n');
console.log('glyphs.js written:', total, 'icons in', GROUPS.length, 'groups;', candidateNames.length, 'icons with candidates');
