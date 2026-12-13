/* ==========================================================================
 * clog.mjs: the clear-space test (round 3, 13 Dec 2026; lines moved to the fixed line 14 Dec).
 * Shared by check.mjs and clog-table.mjs.
 *
 * Per icon, per size (16, 20, 24), at that size's fixed line (sizes.mjs: 1.5 on the 24 grid, so
 * 1px at 16, 1.25px at 20, 1.5px at 24; until 0.2.0 the test used 1.19 and 1.36px at every size),
 * with the drawing actually used at that size (the small drawing up to its switch point), the
 * icon is rasterised at SCALE x twice in a
 * canvas: once with a hairline (0.3 CSS px) and once with the real line (dots at 1.8 / 2.4 x).
 * Ink = alpha above half. Then:
 *   - holes: background regions not reachable from the border (flood fill). Every hole of the
 *     hairline render must still exist at the real line, and its INSCRIBED WIDTH (twice the largest
 *     distance from a hole pixel to ink, a distance transform) must be at least 1 CSS px.
 *   - gaps: ink parts that are separate in the hairline render (two lines, a dot beside an outline)
 *     must stay separate at the real line with at least 1 CSS px of clear space between them
 *     (the closest approach, found by growing every part outwards at once).
 * Parts of one continuous stroke that run close to each other without enclosing anything are not
 * measured (they are neither a hole nor separate parts).
 * 32 and 64 are not run: their line on the grid is the same as 24's (32) or half of it (64) while
 * every distance in px is larger, so a drawing that passes at 24 passes there too.
 * ========================================================================== */

export var SCALE = 8;
export var HAIRLINE = 0.3;
export var MIN_CLEAR = 1; /* CSS px */
import { sizeEntry, linePx } from './sizes.mjs';

export var SIZES = [16, 20, 24];
/* the line in CSS px at a size: the fixed line */
export function lineAt(size) {
	return linePx(sizeEntry(size));
}

/* the markup with the line baked in, as an image the canvas can draw */
function standalone(markup, size, line) {
	var px = size * SCALE;
	var inner = markup.replace(/<(path|circle|line|polyline|ellipse)([ >])/g, function (all, tag, after) {
		return '<' + tag + ' vector-effect="non-scaling-stroke" stroke-width="LINE_' + '"' + after;
	});
	var base = line * SCALE;
	inner = inner.replace(/stroke-width="LINE_"([^>]*?)class="icon-dot-large"/g, 'stroke-width="' + (base * 2.4) + '"$1class="icon-dot-large"')
		.replace(/stroke-width="LINE_"([^>]*?)class="icon-dot"/g, 'stroke-width="' + (base * 1.8) + '"$1class="icon-dot"')
		.replace(/stroke-width="LINE_"/g, 'stroke-width="' + base + '"');
	return '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">' + inner.replace(/currentColor/g, '#000') + '</svg>';
}

/* runs in the page: rasterise two renders and measure */
var MEASURE = async function (job) {
	var SCALE = job.scale;
	async function raster(svgText, px) {
		var img = new Image();
		img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
		await img.decode();
		var canvas = document.createElement('canvas');
		canvas.width = px;
		canvas.height = px;
		var ctx = canvas.getContext('2d');
		ctx.drawImage(img, 0, 0);
		var data = ctx.getImageData(0, 0, px, px).data;
		var ink = new Uint8Array(px * px);
		for (var i = 0; i < px * px; i++) {
			ink[i] = data[i * 4 + 3] > 127 ? 1 : 0;
		}
		return ink;
	}
	/* label 4-connected regions of value v; returns labels (0 = not v) and count */
	function label(grid, px, v) {
		var labels = new Int32Array(px * px);
		var count = 0;
		var stack = [];
		for (var i = 0; i < px * px; i++) {
			if (grid[i] !== v || labels[i]) { continue; }
			count++;
			labels[i] = count;
			stack.push(i);
			while (stack.length) {
				var p = stack.pop();
				var x = p % px;
				var y = (p - x) / px;
				var near = [x > 0 ? p - 1 : -1, x < px - 1 ? p + 1 : -1, y > 0 ? p - px : -1, y < px - 1 ? p + px : -1];
				for (var n = 0; n < 4; n++) {
					var q = near[n];
					if (q >= 0 && grid[q] === v && !labels[q]) {
						labels[q] = count;
						stack.push(q);
					}
				}
			}
		}
		return { labels: labels, count: count };
	}
	/* background regions that do not touch the border */
	function holes(ink, px) {
		var bg = label(ink, px, 0);
		var outside = {};
		for (var i = 0; i < px; i++) {
			outside[bg.labels[i]] = true;
			outside[bg.labels[(px - 1) * px + i]] = true;
			outside[bg.labels[i * px]] = true;
			outside[bg.labels[i * px + px - 1]] = true;
		}
		return { labels: bg.labels, count: bg.count, outside: outside };
	}
	/* Euclidean-ish distance to the nearest ink (two-pass chamfer 3-4, divided by 3) */
	function distance(ink, px) {
		var big = 1e9;
		var d = new Float64Array(px * px);
		for (var i = 0; i < px * px; i++) { d[i] = ink[i] ? 0 : big; }
		for (var y = 0; y < px; y++) {
			for (var x = 0; x < px; x++) {
				var p = y * px + x;
				if (!d[p]) { continue; }
				var m = d[p];
				if (x > 0) { m = Math.min(m, d[p - 1] + 3); }
				if (y > 0) { m = Math.min(m, d[p - px] + 3); }
				if (x > 0 && y > 0) { m = Math.min(m, d[p - px - 1] + 4); }
				if (x < px - 1 && y > 0) { m = Math.min(m, d[p - px + 1] + 4); }
				d[p] = m;
			}
		}
		for (var y2 = px - 1; y2 >= 0; y2--) {
			for (var x2 = px - 1; x2 >= 0; x2--) {
				var q = y2 * px + x2;
				if (!d[q]) { continue; }
				var k = d[q];
				if (x2 < px - 1) { k = Math.min(k, d[q + 1] + 3); }
				if (y2 < px - 1) { k = Math.min(k, d[q + px] + 3); }
				if (x2 < px - 1 && y2 < px - 1) { k = Math.min(k, d[q + px + 1] + 4); }
				if (x2 > 0 && y2 < px - 1) { k = Math.min(k, d[q + px - 1] + 4); }
				d[q] = k;
			}
		}
		for (var j = 0; j < px * px; j++) { d[j] = d[j] / 3; }
		return d;
	}
	/* closest approach between separate ink parts: grow all parts at once; where two fronts meet,
	   the clear space is the sum of their distances */
	function gaps(ink, parts, px) {
		var owner = new Int32Array(px * px);
		var dist = new Int32Array(px * px);
		var queue = new Int32Array(px * px);
		var head = 0;
		var tail = 0;
		for (var i = 0; i < px * px; i++) {
			if (ink[i]) { owner[i] = parts[i]; queue[tail++] = i; }
		}
		var best = {};
		while (head < tail) {
			var p = queue[head++];
			var x = p % px;
			var y = (p - x) / px;
			var near = [x > 0 ? p - 1 : -1, x < px - 1 ? p + 1 : -1, y > 0 ? p - px : -1, y < px - 1 ? p + px : -1];
			for (var n = 0; n < 4; n++) {
				var q = near[n];
				if (q < 0) { continue; }
				if (!owner[q]) {
					owner[q] = owner[p];
					dist[q] = dist[p] + 1;
					queue[tail++] = q;
				} else if (owner[q] !== owner[p]) {
					var a = Math.min(owner[p], owner[q]);
					var b = Math.max(owner[p], owner[q]);
					var gap = dist[p] + dist[q] + 1;
					var key = a + '-' + b;
					if (best[key] === undefined || gap < best[key]) { best[key] = gap; }
				}
			}
		}
		return best;
	}

	var px = job.size * SCALE;
	var thin = await raster(job.hair, px);
	var real = await raster(job.real, px);
	var found = [];

	/* holes */
	var thinHoles = holes(thin, px);
	var realHoles = holes(real, px);
	var realDistance = distance(real, px);
	var thinArea = {};
	for (var i = 0; i < px * px; i++) {
		var l = thinHoles.labels[i];
		if (l && !thinHoles.outside[l]) { thinArea[l] = (thinArea[l] || 0) + 1; }
	}
	var minArea = Math.pow(0.5 * SCALE, 2); /* below a quarter of a CSS px square: drawing noise, not a hole */
	for (var h in thinArea) {
		if (thinArea[h] < minArea) { continue; }
		var widest = 0;
		var survives = false;
		for (var j = 0; j < px * px; j++) {
			if (thinHoles.labels[j] !== Number(h)) { continue; }
			var rl = realHoles.labels[j];
			if (rl && !realHoles.outside[rl]) {
				survives = true;
				if (realDistance[j] > widest) { widest = realDistance[j]; }
			}
		}
		var width = survives ? (2 * widest) / SCALE : 0;
		if (width < job.min) {
			found.push({ what: 'hole', px: Math.round(width * 100) / 100 });
		}
	}

	/* gaps between parts that are separate in the hairline render */
	var thinParts = label(thin, px, 1);
	if (thinParts.count > 1) {
		/* each real ink pixel belongs to the hairline part nearest to it: carry the labels outwards */
		var carried = new Int32Array(px * px);
		var queue = [];
		for (var k = 0; k < px * px; k++) {
			if (thinParts.labels[k]) { carried[k] = thinParts.labels[k]; queue.push(k); }
		}
		for (var qh = 0; qh < queue.length; qh++) {
			var p = queue[qh];
			var x = p % px;
			var y = (p - x) / px;
			var near = [x > 0 ? p - 1 : -1, x < px - 1 ? p + 1 : -1, y > 0 ? p - px : -1, y < px - 1 ? p + px : -1];
			for (var n = 0; n < 4; n++) {
				var q = near[n];
				if (q >= 0 && !carried[q] && real[q]) { carried[q] = carried[p]; queue.push(q); }
			}
		}
		/* parts that touch at the real line */
		var realParts = label(real, px, 1);
		var partOf = {};
		var merged = {};
		for (var m = 0; m < px * px; m++) {
			if (!real[m] || !carried[m]) { continue; }
			var rp = realParts.labels[m];
			if (partOf[rp] === undefined) { partOf[rp] = carried[m]; }
			else if (partOf[rp] !== carried[m]) { merged[Math.min(partOf[rp], carried[m]) + '-' + Math.max(partOf[rp], carried[m])] = true; }
		}
		var mergedKeys = Object.keys(merged);
		for (var mk = 0; mk < mergedKeys.length; mk++) {
			found.push({ what: 'gap', px: 0 });
		}
		if (!mergedKeys.length) {
			var owners = new Int32Array(px * px);
			for (var o = 0; o < px * px; o++) { owners[o] = real[o] ? carried[o] : 0; }
			var best = gaps(real, owners, px);
			var smallest = Infinity;
			for (var key in best) {
				if (best[key] < smallest) { smallest = best[key]; }
			}
			if (smallest !== Infinity && smallest / SCALE < job.min) {
				found.push({ what: 'gap', px: Math.round(smallest / SCALE * 100) / 100 });
			}
		}
	}
	/* one line per kind: the worst */
	var worst = {};
	for (var f = 0; f < found.length; f++) {
		if (worst[found[f].what] === undefined || found[f].px < worst[found[f].what]) { worst[found[f].what] = found[f].px; }
	}
	var out = [];
	for (var w in worst) { out.push({ what: w, px: worst[w] }); }
	return out;
};

/* which drawing is used at a size */
export function drawingAt(name, size, glyphs, small, upTo) {
	if (small && small[name] && size <= ((upTo && upTo[name]) || 16)) {
		return { markup: small[name], small: true };
	}
	return { markup: glyphs[name], small: false };
}

/* run the test on every icon; returns [{ name, size, line, what, px, small }] */
export async function clogTest(page, glyphs, small, upTo) {
	await page.setContent('<!DOCTYPE html><html><body></body></html>');
	var results = [];
	var names = Object.keys(glyphs);
	for (var i = 0; i < names.length; i++) {
		for (var s = 0; s < SIZES.length; s++) {
			var used = drawingAt(names[i], SIZES[s], glyphs, small, upTo);
			var line = lineAt(SIZES[s]);
			var job = { scale: SCALE, size: SIZES[s], min: MIN_CLEAR, hair: standalone(used.markup, SIZES[s], HAIRLINE), real: standalone(used.markup, SIZES[s], line) };
			var found = await page.evaluate(MEASURE, job);
			for (var f = 0; f < found.length; f++) {
				results.push({ name: names[i], size: SIZES[s], line: line, what: found[f].what, px: found[f].px, small: used.small });
			}
		}
	}
	return results;
}
