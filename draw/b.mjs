/* ==========================================================================
 * draw/b.mjs: section B of docs/drawing-brief.md: objects and money (0.3.0, 15 Dec 2026).
 * Exports ICONS: name -> { medium, small?, large? }. A missing small or large means the medium serves.
 * Check: node check.mjs --file b · Look: node tools/sheet.mjs --file b
 *
 * Contents
 *   Helper .......... outline (a closed shape of lines and arcs with squircle corners)
 *   Shared shapes ... mail, phone, qr-code, image, wallet, bank, package, tag, shield
 *   ICONS
 * ========================================================================== */

import {
	num, pt, poly, boxD, path, circle, dots, largeDots, solid, solidExact, discD, cutOut
} from './kit.mjs';

/* --- Helper ---------------------------------------------------------------------------------------
 * outline(start, segments): a closed path from `start` through segments; each segment is
 *   { to: [x, y], s: corner }                       a straight line
 *   { to: [x, y], r: radius, sweep: 0 | 1, s: c }   a circular arc (SVG sense: sweep 1 = clockwise)
 * `s` is the squircle corner at the END of that segment (the last one's end is `start`), the same
 * construction as the kit's poly: trimmed `s` along each side, controls 0.2 x s from the corner
 * along the tangents. An arc is trimmed by arc length.
 * ------------------------------------------------------------------------------------------------ */
function arcCentre(from, to, r, sweep) {
	var mx = (from[0] + to[0]) / 2;
	var my = (from[1] + to[1]) / 2;
	var dx = to[0] - from[0];
	var dy = to[1] - from[1];
	var half = Math.sqrt(dx * dx + dy * dy) / 2;
	var h = Math.sqrt(Math.max(0, r * r - half * half));
	/* the unit normal to the chord; the small arc's centre lies right of travel for sweep 1 */
	var nx = -dy / (2 * half);
	var ny = dx / (2 * half);
	var sign = sweep ? 1 : -1;
	return [mx + nx * h * sign, my + ny * h * sign];
}
function angleOf(c, p) {
	return Math.atan2(p[1] - c[1], p[0] - c[0]);
}
function onCircle(c, r, a) {
	return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
}
function unit(x, y) {
	var l = Math.sqrt(x * x + y * y);
	return [x / l, y / l];
}
function outline(start, segments) {
	var count = segments.length;
	var pieces = [];
	var from = start;
	/* each segment: its own start and end, and its trimmed start and end with tangents */
	for (var i = 0; i < count; i++) {
		var seg = segments[i];
		var piece = { from: from, to: seg.to, r: seg.r || 0, sweep: seg.sweep || 0 };
		if (piece.r) {
			piece.c = arcCentre(from, seg.to, piece.r, piece.sweep);
			piece.a0 = angleOf(piece.c, from);
			piece.a1 = angleOf(piece.c, seg.to);
			var span = piece.a1 - piece.a0;
			if (piece.sweep) {
				while (span <= 0) { span += 2 * Math.PI; }
			} else {
				while (span >= 0) { span -= 2 * Math.PI; }
			}
			piece.span = span;
		}
		pieces.push(piece);
		from = seg.to;
	}
	/* corner sizes: at the start of piece i is the corner of segment i - 1 */
	function cornerAtEnd(i) { return segments[i].s || 0; }
	function cornerAtStart(i) { return segments[(i - 1 + count) % count].s || 0; }
	function pointAt(piece, distance, fromEnd) {
		if (piece.r) {
			var dir = piece.span > 0 ? 1 : -1;
			var a = fromEnd ? piece.a1 - dir * distance / piece.r : piece.a0 + dir * distance / piece.r;
			return onCircle(piece.c, piece.r, a);
		}
		var u = unit(piece.to[0] - piece.from[0], piece.to[1] - piece.from[1]);
		if (fromEnd) {
			return [piece.to[0] - u[0] * distance, piece.to[1] - u[1] * distance];
		}
		return [piece.from[0] + u[0] * distance, piece.from[1] + u[1] * distance];
	}
	/* the direction of travel at the start (atEnd false) or end of a piece */
	function tangent(piece, atEnd) {
		if (piece.r) {
			var a = atEnd ? piece.a1 : piece.a0;
			var dir = piece.span > 0 ? 1 : -1;
			return [-Math.sin(a) * dir, Math.cos(a) * dir];
		}
		return unit(piece.to[0] - piece.from[0], piece.to[1] - piece.from[1]);
	}
	var d = '';
	for (var k = 0; k < count; k++) {
		var p = pieces[k];
		var s0 = cornerAtStart(k);
		var s1 = cornerAtEnd(k);
		var begin = pointAt(p, s0, false);
		var end = pointAt(p, s1, true);
		if (k === 0) {
			d += 'M' + pt(begin[0], begin[1]);
		}
		if (p.r) {
			var trimmed = Math.abs(p.span) - (s0 + s1) / p.r;
			d += 'A' + num(p.r) + ' ' + num(p.r) + ' 0 ' + (trimmed > Math.PI ? 1 : 0) + ' ' + p.sweep + ' ' + pt(end[0], end[1]);
		} else {
			d += 'L' + pt(end[0], end[1]);
		}
		var next = pieces[(k + 1) % count];
		if (s1 > 0) {
			var vertex = p.to;
			var tIn = tangent(p, true);
			var tOut = tangent(next, false);
			var after = pointAt(next, s1, false);
			d += 'C' + pt(vertex[0] - tIn[0] * 0.2 * s1, vertex[1] - tIn[1] * 0.2 * s1) + ' ' + pt(vertex[0] + tOut[0] * 0.2 * s1, vertex[1] + tOut[1] * 0.2 * s1) + ' ' + pt(after[0], after[1]);
		}
	}
	return d + 'Z';
}

/* --- Shared shapes ------------------------------------------------------------------------------- */

/* mail (approved trial): the wide keyline body; the flap leaves from the corners' curves */
var MAIL_BODY = boxD(2, 4, 22, 20);

/*
 * phone: the handset, from the owner's review ("meaning before style"): two chunky ends that STEP OUT
 * from a thinner grip, soft corners, one drawing for all sizes. The earpiece half is written once and
 * mirrored across the diagonal, (x, y) to (24 - y, 24 - x), for the mouthpiece half.
 * PHONE_HALF: from the back's top end (3, 6.4) round the earpiece to the start of the grip (8.12, 11.05);
 * each step is [command, control points..., end point].
 */
var PHONE_START = [3, 6.4];
var PHONE_HALF = [
	['C', [3, 3.85], [3.85, 3], [6.4, 3]],
	['L', [7.7, 3]],
	['Q', [9.2, 3], [9.74, 4.4]],
	['L', [10.66, 6.8]],
	['Q', [11.2, 8.2], [9.91, 8.96]],
	['L', [8.58, 9.74]],
	['Q', [7.8, 10.2], [8.12, 11.05]]
];
function mirrorDiagonal(p) {
	return [24 - p[1], 24 - p[0]];
}
function phoneD() {
	var d = 'M' + pt(PHONE_START[0], PHONE_START[1]);
	var ends = [PHONE_START];
	for (var i = 0; i < PHONE_HALF.length; i++) {
		var step = PHONE_HALF[i];
		d += step[0];
		for (var j = 1; j < step.length; j++) {
			d += (j > 1 ? ' ' : '') + pt(step[j][0], step[j][1]);
		}
		ends.push(step[step.length - 1]);
	}
	/* the grip: one arc to the mirror of where it began */
	var gripEnd = mirrorDiagonal(ends[ends.length - 1]);
	d += 'A9.5 9.5 0 0 0 ' + pt(gripEnd[0], gripEnd[1]);
	/* the mouthpiece: the same steps mirrored and walked backwards */
	for (var k = PHONE_HALF.length - 1; k >= 0; k--) {
		var back = PHONE_HALF[k];
		var to = mirrorDiagonal(ends[k]);
		d += back[0];
		for (var c = back.length - 2; c >= 1; c--) {
			var m = mirrorDiagonal(back[c]);
			d += pt(m[0], m[1]) + ' ';
		}
		d += pt(to[0], to[1]);
	}
	/* the back: one arc home */
	return d + 'A15.5 15.5 0 0 1 ' + pt(PHONE_START[0], PHONE_START[1]) + 'Z';
}

/*
 * qr-code (the owner's decisions): three square finders (corner 1.5, centres 6.5 / 17.5) and a quadrant
 * of modules. The centre of each finder: small a dot; medium (16 to 24) a SOLID small squircle, no
 * pinhole (it grows and shrinks with the line); large an outlined square 2.4 on the centre line, its
 * hole open at 40px with the 1.32 line and clear of the finder ring (16 Dec 2026).
 */
var QR_FINDERS = boxD(3, 3, 10, 10, 1.5) + boxD(14, 3, 21, 10, 1.5) + boxD(3, 14, 10, 21, 1.5);
var QR_MODULES = path('M14 14H17V17M21 17.5V21H17.5') + dots([[21, 14], [14, 21]]);
var QR_CENTRES = [[6.5, 6.5], [17.5, 6.5], [6.5, 17.5]];
function qrCentres(half, corner) {
	var d = '';
	for (var i = 0; i < QR_CENTRES.length; i++) {
		d += boxD(QR_CENTRES[i][0] - half, QR_CENTRES[i][1] - half, QR_CENTRES[i][0] + half, QR_CENTRES[i][1] + half, corner);
	}
	return d;
}

/* image: the square frame; the hills soft-peaked */
var IMAGE_FRAME = boxD(3, 3, 21, 21);
var IMAGE_HILLS = poly([[3, 17.5], [7, 13.5, 2], [14.5, 21]], false) + poly([[11.25, 17.75], [17, 12, 2], [21, 16]], false);
var IMAGE_RIDGE = poly([[3, 17.5], [7, 13.5, 2], [11.25, 17.75, 1.5], [17, 12, 2], [21, 16]], false);

/* wallet: the flap rises behind the body from its left to a soft top right corner */
var WALLET_FLAP = 'M6.5 7.5L15.6 3.05C16.9 2.4 18.5 3.3 18.5 4.8V7.5';

/* lock: body and shackle */
var LOCK_BODY = boxD(5, 10, 19, 21);
var LOCK_SHACKLE = 'M8 10V7A4 4 0 0 1 16 7V10';

/* shield: its features are the peak at the top centre, the straight sides and the point at the bottom;
   the corners soft but small, so the peak and the point stay a peak and a point */
var SHIELD = outline([12, 2], [
	{ to: [20, 5], s: 2.5 },
	{ to: [20, 11.5], s: 3.5 }, /* the side flows into the curve: no kink */
	{ to: [12, 22], r: 15, sweep: 1, s: 1.5 },
	{ to: [4, 11.5], r: 15, sweep: 1, s: 3.5 },
	{ to: [4, 5], s: 2.5 },
	{ to: [12, 2], s: 1.5 }
]);

/* package: the box seen from a corner, every vertex soft; the inner Y */
var PACKAGE_BOX = poly([[12, 2.5, 2], [20.5, 7, 2], [20.5, 17, 2], [12, 21.5, 2], [3.5, 17, 2], [3.5, 7, 2]], true);
var PACKAGE_Y = 'M3.9 7.2L12 11.5L20.1 7.2M12 11.5V21.2';

/* key: the bow at the lower left, the blade rising at 45 degrees to the upper right, teeth hanging right */
var KEY_BLADE = 'M10.01 13.99L20.75 3.25';

/* tag: the point top left, the flat end bottom right */
var TAG = poly([[3, 12, 2], [3, 3, 4], [12, 3, 2], [21, 12, 3], [12, 21, 3]], true);

export var ICONS = {
	'mail': {
		/* one crisp V at every size, soft only at its point (the curved flap drooped like a pouch) */
		medium: path(MAIL_BODY) + path(poly([[3, 5], [12, 12.25, 3], [21, 5]], false))
	},
	'phone': {
		medium: path(phoneD())
	},
	'smartphone': {
		small: path(boxD(6, 2, 18, 22)) + path('M10.5 18.5H13.5'),
		medium: path(boxD(6, 2, 18, 22)) + path('M10 18.5H14'),
		large: path(boxD(6, 2, 18, 22)) + path('M10.5 5.25H13.5M10 18.5H14')
	},
	'monitor': {
		medium: path(boxD(2, 3, 22, 17)) + path('M8 21H16M12 17V21'),
		large: path(boxD(2, 3, 22, 17)) + path('M2 13.5H22') + path('M8 21H16M12 17V21')
	},
	'printer': {
		medium: path(poly([[6, 17], [2, 17, 3], [2, 8, 3], [22, 8, 3], [22, 17, 3], [18, 17]], false)) + path(poly([[6, 8], [6, 3, 3], [18, 3, 3], [18, 8]], false)) + path(boxD(6, 13, 18, 21)),
		large: path(poly([[6, 17], [2, 17, 3], [2, 8, 3], [22, 8, 3], [22, 17, 3], [18, 17]], false)) + path(poly([[6, 8], [6, 3, 3], [18, 3, 3], [18, 8]], false)) + path(boxD(6, 13, 18, 21)) + path('M9 17H15')
	},
	'camera': {
		medium: path(poly([[2, 6, 5], [7.5, 6], [9, 3.5], [15, 3.5], [16.5, 6], [22, 6, 5], [22, 21, 5], [2, 21, 5]], true)) + circle(12, 13.5, 4),
		/* a viewfinder dash at the upper right, level with the lens top */
		large: path(poly([[2, 6, 5], [7.5, 6], [9, 3.5], [15, 3.5], [16.5, 6], [22, 6, 5], [22, 21, 5], [2, 21, 5]], true)) + circle(12, 13.5, 4) + path('M17.5 9.5H19')
	},
	'video': {
		medium: path(boxD(2, 6, 16, 18)) + path(poly([[16, 10], [22, 6.5, 2.5], [22, 17.5, 2.5], [16, 14]], false))
	},
	'image': {
		small: path(IMAGE_FRAME) + dots([[16, 7.25]]) + path(IMAGE_RIDGE),
		medium: path(IMAGE_FRAME) + dots([[16, 7.25]]) + path(IMAGE_HILLS)
	},
	'mic': {
		medium: path(boxD(9, 3, 15, 14)) + path('M5 11A7 7 0 0 0 19 11M12 18V21M9 21H15')
	},
	'receipt': {
		medium: path(poly([[5, 21], [5, 3, 3], [19, 3, 3], [19, 21], [15.5, 19], [12, 21], [8.5, 19]], true)) + path('M9 8H15M9 12H15'),
		large: path(poly([[5, 21], [5, 3, 3], [19, 3, 3], [19, 21], [15.5, 19], [12, 21], [8.5, 19]], true)) + path('M9 7.5H15M9 11H15') + path('M12 15H15')
	},
	'wallet': {
		small: path(boxD(2, 7.5, 22, 21)) + path(WALLET_FLAP) + dots([[17.5, 14.25]]),
		medium: path(boxD(2, 7.5, 22, 21)) + path(WALLET_FLAP) + path('M22 11.75H18.5A2.5 2.5 0 0 0 18.5 16.75H22')
	},
	'bank': {
		medium: path(poly([[3, 9.5, 1.5], [12, 3.5, 2], [21, 9.5, 1.5]], true)) + path('M6 13V17.5M12 13V17.5M18 13V17.5') + path('M3 21H21')
	},
	'credit-card': {
		medium: path(boxD(2, 5, 22, 19)) + path('M2 10H22M6 15H10'),
		/* the number in two groups */
		large: path(boxD(2, 5, 22, 19)) + path('M2 10H22M6 15H10M13 15H15')
	},
	'qr-code': {
		small: path(QR_FINDERS) + largeDots(QR_CENTRES) + QR_MODULES,
		medium: path(QR_FINDERS) + solid(qrCentres(0.65, 0.4)) + QR_MODULES,
		large: path(QR_FINDERS) + path(qrCentres(1.2, 0.6)) + QR_MODULES
	},
	'percent': {
		medium: path('M19 5L5 19') + circle(6.75, 6.75, 2.75) + circle(17.25, 17.25, 2.75)
	},
	'rupee': {
		medium: path('M6.5 3.5H18M6.5 8.75H18M6.5 3.5H9.5A5.25 5.25 0 0 1 9.5 14H6.5L14 21')
	},
	'key': {
		/* the bow is the hole (an inner ring made a target, a dot an eye); the teeth long and clear, they are its meaning */
		medium: circle(7, 17, 4.25) + path(KEY_BLADE + 'M18.5 5.5L21.25 8.25M15 9L17.75 11.75')
	},
	'lock': {
		small: path(LOCK_BODY) + path(LOCK_SHACKLE) + dots([[12, 15.5]]),
		medium: path(LOCK_BODY) + path(LOCK_SHACKLE) + path('M12 14.5V16.5'),
		/* the keyhole one solid: a round head and the slot below it */
		large: path(LOCK_BODY) + path(LOCK_SHACKLE) + solid(discD(12, 14.75, 0.55) + 'M12 15V16.75')
	},
	'shield': {
		medium: path(SHIELD)
	},
	'package': {
		medium: path(PACKAGE_BOX) + path(PACKAGE_Y) + path('M7.75 4.75L16.25 9.25'),
		/* two label dashes on the right face, following its slant */
		large: path(PACKAGE_BOX) + path(PACKAGE_Y) + path('M7.75 4.75L16.25 9.25') + path('M14.75 14.1L17.25 12.78M14.75 17L16.25 16.21')
	},
	'tag': {
		small: path(TAG) + dots([[7.75, 7.75]]),
		/* the hole never grows: a dot at small and medium, a ring about 4.6 wide (with its line) at large */
		medium: path(TAG) + dots([[7.75, 7.75]]),
		large: path(TAG) + circle(7.75, 7.75, 1.5)
	}
};
