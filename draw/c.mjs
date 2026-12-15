/* ==========================================================================
 * draw/c.mjs: section C of docs/drawing-brief.md: status, time, communication, care.
 * Exports ICONS: name -> { medium, small?, large? }. A missing small or large means the medium serves.
 * whatsapp is a brand mark: its 0.2.0 markup serves all three drawings, untouched (spec, section 6).
 * Check: node check.mjs --file c · Look: node tools/sheet.mjs --file c
 * ========================================================================== */

import {
	num, pt, poly, path, circle, ellipse, dots, polar, onArc, solid, solidExact, solidCircle, lerp,
	HEAD, ARM_RING, crossD, RING, MARK_RING, handsD, arcCubics, cubicsD, cubicPart, slashD
} from './kit.mjs';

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

/*
 * bell: a full dome with soft shoulders, straight sides flaring into a rounded lip at 17.25;
 * the clapper a small solid half-moon under the lip, about a quarter of the mouth, the same at every size.
 */
var BELL_BODY = 'M12 4C15.9 4 18.5 6.5 18.5 10.2V12.6C18.5 14.3 19.05 15.2 19.9 15.75C20.75 16.3 20.65 17.25 19.7 17.25H4.3C3.35 17.25 3.25 16.3 4.1 15.75C4.95 15.2 5.5 14.3 5.5 12.6V10.2C5.5 6.5 8.1 4 12 4Z';
var BELL_CLAPPER = 'M13.5 20.4A1.5 1.1 0 0 1 10.5 20.4Z';

/* --- The four-point star (sparkle, moon's companion) --- */
/*
 * star4D(cx, cy, r, waist, soft): four points at 12, 3, 6, 9 o'clock, radius r; concave sides that
 * pass the diagonals at waist x r from the centre (a fat waist never reads as a plus); each point
 * rounded off over `soft` of its side (0..0.3 of the side's curve).
 */
function star4D(cx, cy, r, waist, soft) {
	var tips = [];
	for (var k = 0; k < 4; k++) {
		tips.push(polar(cx, cy, r, 90 * k));
	}
	/* the controls pull to one point on the diagonal, set so the side's middle sits at waist x r */
	var q = (8 * waist - 2 * Math.SQRT1_2) * r / 6;
	var sides = [];
	for (var j = 0; j < 4; j++) {
		var a = tips[j];
		var b = tips[(j + 1) % 4];
		var pull = polar(cx, cy, q, 90 * j + 45);
		sides.push(cubicPart([a, pull, pull, b], soft, 1 - soft));
	}
	var d = 'M' + pt(sides[0][0][0], sides[0][0][1]);
	for (var n = 0; n < 4; n++) {
		var side = sides[n];
		var next = sides[(n + 1) % 4];
		var tip = tips[(n + 1) % 4];
		var c1 = lerp(side[3], tip, 0.6);
		var c2 = lerp(next[0], tip, 0.6);
		d += 'C' + pt(side[1][0], side[1][1]) + ' ' + pt(side[2][0], side[2][1]) + ' ' + pt(side[3][0], side[3][1]);
		d += 'C' + pt(c1[0], c1[1]) + ' ' + pt(c2[0], c2[1]) + ' ' + pt(next[0][0], next[0][1]);
	}
	return d + 'Z';
}

/* --- Shared within this section --- */
var ROUND_R = 8.5;
var ROUND_END = 45; /* the tangent at 45 degrees: the head's strokes run exactly level and upright */
var ROUND_GAP = 62;
var REFRESH = roundArrow(12, 12, ROUND_R, ROUND_END + ROUND_GAP, ROUND_END, 'base', HEAD, false);
var HISTORY = roundArrow(12, 12, ROUND_R, ROUND_END + ROUND_GAP, ROUND_END, 'base', HEAD, true);
var HISTORY_HANDS = path(handsD(12, 12, ROUND_R * 0.7));

/* eye: the almond as four cubics (corners at 2 and 22 on the mid line) */
var EYE = [
	[[2, 12], [4.5, 7.5], [8, 5], [12, 5]],
	[[12, 5], [16, 5], [19.5, 7.5], [22, 12]],
	[[22, 12], [19.5, 16.5], [16, 19], [12, 19]],
	[[12, 19], [8, 19], [4.5, 16.5], [2, 12]]
];
function eyeD() {
	return cubicsD({ pieces: [EYE], whole: true }, true);
}

/* alert-triangle: a soft triangle; the mark sits at its optical centre (about 14) */
/* one silhouette at every size: soft corners (s 4) on points set a little out, so it keeps medium's size */
function triangleD() {
	return poly([[12, 2.4, 4], [22.6, 20.9, 4], [1.4, 20.9, 4]], true);
}
function alertMark(top, length, dotGap) { return path('M12 ' + num(top) + 'V' + num(top + length)) + dots([[12, top + length + dotGap]]); }

/* wifi: a dot and arcs about it */
function wifiCubics(radii, spread, cy) {
	var runs = [];
	for (var i = 0; i < radii.length; i++) {
		runs.push(arcCubics(12, cy, radii[i], -spread, spread));
	}
	return runs;
}
function runsD(runs) {
	var d = '';
	for (var i = 0; i < runs.length; i++) {
		d += cubicsD({ pieces: [runs[i]], whole: false }, false);
	}
	return d;
}
var WIFI_S = { runs: wifiCubics([5.5, 11], 45, 18), dot: [12, 18] };
var WIFI_M = { runs: wifiCubics([4.5, 8.5, 12.5], 45, 18.5), dot: [12, 18.5] };
function wifiGlyph(w) { return path(runsD(w.runs)) + dots([w.dot]); }
/* wifi-off: the two-arc wifi at every size (three arcs under a slash tangle), the base kept whole. The slash
   sits left of the middle, where it crosses the arcs; on their right side it would run along them. The inner
   arc ends inside the slash (22 degrees), so no stub shows. */
var WIFI_OFF = path(cubicsD({ pieces: [arcCubics(12, 19, 11, -45, 45)], whole: false }, false)
	+ cubicsD({ pieces: [arcCubics(12, 19, 5, -45, 22)], whole: false }, false)
	+ 'M4 4.5L19.5 20') + dots([[12, 19]]);

/* message: one soft bubble, the tail a soft point */
var BUBBLE_D = poly([[3, 4, 5], [21, 4, 5], [21, 17.5, 5], [12.5, 17.5], [8, 21, 1.5], [8, 17.5], [3, 17.5, 5]], true);

/* send: the paper plane with soft corners */
var PLANE = [[21, 3, 2.5], [2.5, 10.5, 2.5], [10, 14, 1.5], [13.5, 21.5, 2.5]];
function planeD() { return poly(PLANE, true); }

/* map-pin: a round head running down into a soft tip */
function pinD(cy, R, ty) {
	var h = ty - cy;
	var left = [[12, ty], [12 - 0.43 * R, ty - 0.235 * h], [12 - R, cy + 0.39 * h], [12 - R, cy]];
	var right = [[12 + R, cy], [12 + R, cy + 0.39 * h], [12 + 0.43 * R, ty - 0.235 * h], [12, ty]];
	var l = cubicPart(left, 0.07, 1);
	var r = cubicPart(right, 0, 0.93);
	return 'M' + pt(l[0][0], l[0][1]) + 'C' + pt(l[1][0], l[1][1]) + ' ' + pt(l[2][0], l[2][1]) + ' ' + pt(l[3][0], l[3][1]) +
		'A' + num(R) + ' ' + num(R) + ' 0 0 1 ' + pt(12 + R, cy) +
		'C' + pt(r[1][0], r[1][1]) + ' ' + pt(r[2][0], r[2][1]) + ' ' + pt(r[3][0], r[3][1]) +
		'Q' + pt(12, ty) + ' ' + pt(l[0][0], l[0][1]) + 'Z';
}

/* sun: rays from r0 to r1 (long) and r2 (the diagonals) */
function sunRaysD(r0, r1, r2) {
	var d = '';
	for (var a = 0; a < 360; a += 45) {
		var p0 = polar(12, 12, r0, a);
		var p1 = polar(12, 12, a % 90 === 0 ? r1 : r2, a);
		d += 'M' + pt(p0[0], p0[1]) + 'L' + pt(p1[0], p1[1]);
	}
	return d;
}
var MOON_D = 'M20.96 12.9A9 9 0 1 1 11.1 3.04A7 7 0 0 0 20.96 12.9Z';

/* sparkle: one big star low left; its companion a small star high right */
var SPARK_ALONE = star4D(12, 12, 9.5, 0.37, 0.03); /* small: alone, centred, filling 2.5..21.5 */
var SPARK_BIG = star4D(10.5, 13.5, 8.5, 0.37, 0.03);
var SPARK_COMPANION = star4D(18.75, 5.25, 3.5, 0.4, 0.03); /* an exact solid, 7 tall */
var SPARK_TINY = star4D(20.25, 19.75, 1.75, 0.42, 0.03);

/* star: five soft points */
function starD(tip, inner) {
	var points = [];
	for (var i = 0; i < 10; i++) {
		var angle = (-90 + i * 36) * Math.PI / 180;
		var radius = i % 2 === 0 ? 10 : 4.7;
		points.push([12 + radius * Math.cos(angle), 12.6 + radius * Math.sin(angle), i % 2 === 0 ? tip : inner]);
	}
	return poly(points, true);
}

/* thumbs: a cuff, and a hand whose thumb rises from a soft fist; flip = thumbs-down */
function flipD(d, flip) {
	if (!flip) {
		return d;
	}
	/* mirror y about 12 in a path of absolute M L H V C Q Z commands */
	var out = '';
	var tokens = d.match(/[A-Za-z]|-?\d*\.?\d+/g);
	var command = '';
	var index = 0;
	for (var i = 0; i < tokens.length; i++) {
		var tk = tokens[i];
		if (/[A-Za-z]/.test(tk)) {
			command = tk;
			index = 0;
			out += tk;
			continue;
		}
		var value = Number(tk);
		var isY = false;
		if (command === 'V') {
			isY = true;
		} else if (command !== 'H') {
			isY = index % 2 === 1;
		}
		if (isY) {
			value = 24 - value;
		}
		out += (index > 0 && command !== 'V' && command !== 'H' && index % 2 === 0 ? ' ' : (index % 2 === 1 ? ' ' : '')) + num(value);
		index++;
	}
	return out;
}
var HAND_D = 'M7.5 11.5L10.7 4.6C11.2 3.6 12 3 13 3C14.6 3 15.6 4.35 15.35 5.9L14.9 8.3C14.8 8.9 15.2 9.25 15.8 9.25H17.6C20 9.25 21.25 10.85 20.95 13L20.35 17.4C20.05 19.55 18.5 21 16.4 21H7.5';
var CUFF_D = poly([[7.5, 10.5], [3, 10.5, 2], [3, 21, 2], [7.5, 21]], true);

/* palette: a wide, slightly oval body; its lower right a shallow thumb scoop that flows out into a full lobe */
var PALETTE_D = 'M21.6 10.2C21.6 5.4 17.3 2.75 12 2.75C6.3 2.75 2 6.7 2 12C2 17.5 6.4 21.25 12.5 21.25C16 21.25 19.6 20.2 19.9 18.3C20.1 16.9 18.9 16.6 18 16.1C16.8 15.4 16.7 13.6 18 12.9C19 12.4 21.6 12.6 21.6 10.2Z';

export var ICONS = {
	'clock': {
		medium: MARK_RING + path(handsD(12, 12, 9))
	},
	'history': {
		medium: path(HISTORY.d) + HISTORY_HANDS
	},
	'refresh': {
		medium: path(REFRESH.d)
	},
	'info': {
		small: MARK_RING + path('M12 12.5V16.5') + dots([[12, 8]]),
		medium: MARK_RING + path('M12 11.5V16.5') + dots([[12, 8]])
	},
	'help-circle': {
		/* the hook, the stem and the dot read as one character, centred on the ring */
		small: MARK_RING + path('M9.75 9A2.25 2.25 0 1 1 12.92 11.06C12.35 11.3 12 11.7 12 12.15') + dots([[12, 16.65]]),
		medium: MARK_RING + path('M9.5 9.25A2.5 2.5 0 1 1 13 11.54C12.4 11.8 12 12.4 12 13.05V13.25') + dots([[12, 16.75]])
	},
	'alert-triangle': {
		small: path(triangleD()) + alertMark(9, 3.5, 4.25),
		medium: path(triangleD()) + alertMark(9, 4.25, 3.5)
	},
	'check-circle': {
		medium: MARK_RING + path('M8 12.5L10.5 15L16 9.5')
	},
	'x-circle': {
		medium: MARK_RING + path(crossD(12, 12, ARM_RING))
	},
	'circle-slash': {
		medium: MARK_RING + path('M5.64 5.64L18.36 18.36')
	},
	'loader': {
		/* a faint track and a quarter; the one opacity in the pack */
		medium: '<circle cx="12" cy="12" r="9" opacity="0.25"/>' + path('M12 3A9 9 0 0 1 21 12')
	},
	'eye': {
		small: path(eyeD()) + solidCircle(12, 12, 2.75),
		medium: path(eyeD()) + circle(12, 12, 3.5)
	},
	'eye-off': {
		/* meaning first: the whole eye, then the slash laid across it; cutting it left crumbs (variants judged 15 Dec) */
		small: path(eyeD()) + path(slashD(4, 4, 16)),
		medium: path(eyeD()) + circle(12, 12, 3.5) + path(slashD(4, 4, 16))
	},
	'wifi': {
		small: wifiGlyph(WIFI_S),
		medium: wifiGlyph(WIFI_M)
	},
	'wifi-off': {
		medium: WIFI_OFF
	},
	'bell': {
		/* one proportion at every size: the clapper a quarter of the mouth, solid (an open arc reads as a smile) */
		small: path(BELL_BODY + 'M12 2V4') + solid(BELL_CLAPPER),
		medium: path(BELL_BODY + 'M12 2V4') + solid(BELL_CLAPPER),
		large: path(BELL_BODY + 'M12 2V4') + path('M8.6 9.8A3.6 3.6 0 0 1 10.7 7.1') + solid(BELL_CLAPPER)
	},
	'message': {
		medium: path(BUBBLE_D),
		large: path(BUBBLE_D) + path('M7.5 9H16.5M7.5 12.5H13.5')
	},
	'send': {
		medium: path(planeD()) + path('M10 14L13.75 10.25'),
		large: path(planeD()) + path('M10 14L19.25 4.75')
	},
	'target': {
		/* r 9.5 outside: the full r 10 ring with a second ring inside reads darker and bigger than its neighbours */
		medium: circle(12, 12, 9.5) + circle(12, 12, 5.5) + dots([[12, 12]])
	},
	'map-pin': {
		small: path(pinD(10, 7, 21.5)) + solidCircle(12, 10, 2.25),
		medium: path(pinD(10, 7, 21.5)) + circle(12, 10, 2.5)
	},
	'globe': {
		/* large = medium: two latitude lines made it the darkest icon in the row */
		medium: RING + ellipse(12, 12, 4, 10) + path('M2 12H22')
	},
	'sun': {
		medium: circle(12, 12, 4) + path(sunRaysD(7.25, 9.75, 9.75)),
		large: circle(12, 12, 4) + path(sunRaysD(7, 10, 9))
	},
	'moon': {
		medium: path(MOON_D),
		large: path(MOON_D) + solidExact(star4D(17, 7, 2.6, 0.4, 0.03))
	},
	'sparkle': {
		small: path(SPARK_ALONE),
		medium: path(SPARK_BIG) + solidExact(SPARK_COMPANION),
		large: path(SPARK_BIG) + solidExact(SPARK_COMPANION + SPARK_TINY)
		/* large = medium: an outlined companion needs a hole, and then it is no longer secondary */
	},
	'star': {
		medium: path(starD(1.75, 0.5))
	},
	'thumbs-up': {
		/* one drawing: the closed cuff keeps an open hole at 15px */
		medium: path(CUFF_D) + path(HAND_D)
	},
	'thumbs-down': {
		/* thumbs-up turned over */
		medium: path(flipD(CUFF_D, true)) + path(flipD(HAND_D, true))
	},
	'palette': {
		/* a wide, slightly oval body; a shallow thumb scoop flowing into a full lobe; solid wells along the upper
		   left; from medium a thumb hole by the scoop (it would close at 15px) */
		small: path(PALETTE_D) + dots(onArc(11.25, 12, 5, 235, 355, 3)),
		medium: path(PALETTE_D) + dots(onArc(11.25, 11.75, 5.25, 225, 375, 4)) + circle(12.75, 16.75, 1.85)
	},
	'whatsapp': {
		/* the brand mark, 0.2.0, untouched: serves all three drawings */
		medium: path(whatsappBubbleD()) + '<path fill="currentColor" stroke="none" d="' + receiverD(WA_RECEIVER) + '"/>'
	}
};
