/* ==========================================================================
 * page/page.js: the public page's script (0.3.0, 16 Dec 2026). Inlined at the end of the body.
 * Without it the page still works: the theme and the sizes are radio inputs read by CSS, the scale
 * shows the default icon, the grid's icons link to their files, the code can be selected.
 * With it: the theme is remembered, the picker, the search, the icon dialog, copy buttons.
 * ========================================================================== */
(function () {
	var data = JSON.parse(document.getElementById('page-data').textContent);
	var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

	/* ---------- theme: remembered, applied as a class (early.js applies it before the first paint) ---------- */

	function setupTheme() {
		var saved = null;
		try {
			saved = window.localStorage.getItem('mako-icons-theme');
		} catch (error) {
			saved = null;
		}
		if (saved === 'light' || saved === 'dark') {
			document.getElementById('theme-' + saved).checked = true;
		}
		var inputs = document.querySelectorAll('input[name="theme"]');
		for (var i = 0; i < inputs.length; i++) {
			inputs[i].addEventListener('change', applyTheme);
		}
	}

	function applyTheme(event) {
		var value = event.currentTarget.value;
		var root = document.documentElement;
		root.classList.remove('theme-light');
		root.classList.remove('theme-dark');
		if (value === 'light' || value === 'dark') {
			root.classList.add('theme-' + value);
		}
		try {
			if (value === 'auto') {
				window.localStorage.removeItem('mako-icons-theme');
			} else {
				window.localStorage.setItem('mako-icons-theme', value);
			}
		} catch (error) {
			/* private mode: the choice lasts for this visit only */
		}
	}

	/* ---------- the picker: one icon in the nine rows and the three drawings ---------- */

	function findPick(name) {
		for (var i = 0; i < data.picks.length; i++) {
			if (data.picks[i].name === name) {
				return data.picks[i];
			}
		}
		return null;
	}

	function setupPicker() {
		var picker = document.getElementById('picker');
		if (!picker) {
			return;
		}
		picker.hidden = false;
		alignDrawings();
		var buttons = picker.querySelectorAll('.picker-button');
		for (var i = 0; i < buttons.length; i++) {
			buttons[i].addEventListener('click', function (event) {
				choosePick(event.currentTarget.getAttribute('data-pick'));
			});
		}
	}

	function choosePick(name) {
		var pick = findPick(name);
		if (!pick) {
			return;
		}
		var buttons = document.querySelectorAll('.picker-button');
		for (var i = 0; i < buttons.length; i++) {
			buttons[i].setAttribute('aria-pressed', buttons[i].getAttribute('data-pick') === name ? 'true' : 'false');
		}
		var rows = document.querySelectorAll('.scale-row');
		for (var r = 0; r < rows.length; r++) {
			var drawing = rows[r].getAttribute('data-drawing');
			rows[r].querySelector('svg').innerHTML = pick.drawings[drawing].markup;
			rows[r].querySelector('.scale-word').textContent = pick.word;
			rows[r].querySelector('.scale-rest').textContent = pick.rest;
		}
		var drawings = document.getElementById('drawings');
		if (reducedMotion.matches) {
			showDrawings(drawings, pick);
			return;
		}
		drawings.classList.add('is-changing');
		window.setTimeout(function () {
			showDrawings(drawings, pick);
			drawings.classList.remove('is-changing');
		}, 150);
	}

	/* the ink of the three drawings starts on the left edge of their hairline: the viewBox starts
	   where the leftmost ink does (the same shift for all three, so they keep one place) */
	function alignDrawings() {
		var drawings = document.getElementById('drawings');
		var icons = drawings.querySelectorAll('.drawing-icon');
		var left = 24;
		for (var i = 0; i < icons.length; i++) {
			icons[i].setAttribute('viewBox', '0 0 24 24');
			var box = icons[i].getBBox();
			var line = data.lines[icons[i].parentNode.getAttribute('data-drawing')];
			if (box.width > 0) {
				left = Math.min(left, box.x - line / 2);
			}
		}
		if (left <= 0 || left >= 12) {
			return;
		}
		for (var j = 0; j < icons.length; j++) {
			icons[j].setAttribute('viewBox', round(left) + ' 0 24 24');
		}
	}

	function showDrawings(drawings, pick) {
		drawings.setAttribute('data-pick', pick.name);
		var figures = drawings.querySelectorAll('.drawing');
		for (var i = 0; i < figures.length; i++) {
			var shown = pick.drawings[figures[i].getAttribute('data-drawing')];
			figures[i].querySelector('svg').innerHTML = shown.markup;
			var change = figures[i].querySelector('.drawing-change');
			change.textContent = shown.caption;
			change.classList.toggle('is-same', !shown.own);
		}
		alignDrawings();
	}

	/* ---------- search: names and everyday words ---------- */

	var cells = document.querySelectorAll('.icon-cell');
	var count = document.getElementById('icons-count');

	function normalise(text) {
		return text.toLowerCase().replace(/[\s_]+/g, '-').replace(/^-+|-+$/g, '');
	}

	function matches(cell, query) {
		if (query === '') {
			return true;
		}
		var name = cell.getAttribute('data-name');
		if (name.indexOf(query) !== -1) {
			return true;
		}
		var words = (cell.getAttribute('data-keywords') || '').split(',');
		for (var i = 0; i < words.length; i++) {
			if (words[i] !== '' && normalise(words[i]).indexOf(query) === 0) {
				return true;
			}
		}
		return false;
	}

	function setupSearch() {
		var wrap = document.getElementById('icons-search');
		var field = document.getElementById('icons-search-field');
		var clear = document.getElementById('icons-empty-clear');
		wrap.hidden = false;
		field.addEventListener('input', function () {
			filter(field.value);
		});
		clear.addEventListener('click', function () {
			field.value = '';
			filter('');
			field.focus();
		});
	}

	function filter(value) {
		var query = normalise(value);
		var shown = 0;
		for (var i = 0; i < cells.length; i++) {
			var visible = matches(cells[i], query);
			cells[i].parentNode.hidden = !visible;
			if (visible) {
				shown++;
			}
		}
		count.textContent = query === '' ? data.total + ' icons' : shown + ' of ' + data.total;
		var empty = document.getElementById('icons-empty');
		empty.hidden = shown !== 0;
		document.getElementById('icons-empty-query').textContent = value.trim();
	}

	/* ---------- copy ---------- */

	function copyText(text, button) {
		function done() {
			var label = button.getAttribute('data-label') || button.textContent;
			button.setAttribute('data-label', label);
			button.textContent = 'Copied';
			button.classList.add('is-copied');
			var status = document.getElementById('detail-status');
			if (status) {
				status.textContent = 'Copied';
			}
			window.setTimeout(function () {
				button.textContent = label;
				button.classList.remove('is-copied');
				if (status) {
					status.textContent = '';
				}
			}, 1600);
		}
		if (navigator.clipboard && window.isSecureContext) {
			navigator.clipboard.writeText(text).then(done, function () {
				fallbackCopy(text);
				done();
			});
			return;
		}
		fallbackCopy(text);
		done();
	}

	function fallbackCopy(text) {
		var area = document.createElement('textarea');
		area.value = text;
		area.setAttribute('readonly', '');
		area.className = 'visually-hidden';
		document.body.appendChild(area);
		area.select();
		try {
			document.execCommand('copy');
		} catch (error) {
			/* nothing more to try: the text is still selectable on the page */
		}
		document.body.removeChild(area);
	}

	function setupCodeLines() {
		var buttons = document.querySelectorAll('.copy-button');
		for (var b = 0; b < buttons.length; b++) {
			buttons[b].hidden = false;
			buttons[b].addEventListener('click', function (event) {
				var button = event.currentTarget;
				copyText(button.parentNode.querySelector('code').textContent, button);
			});
		}
	}

	/* ---------- the icon dialog ---------- */

	var dialog = document.getElementById('detail');
	var current = null;
	var opener = null;

	function currentSize() {
		var checked = document.querySelector('input[name="size"]:checked');
		var text = checked ? Number(checked.value) : 16;
		for (var i = 0; i < data.sizes.length; i++) {
			if (data.sizes[i].text === text) {
				return data.sizes[i];
			}
		}
		return data.sizes[2];
	}

	/* the markup of a drawing, read from the cell's svgs (each says which drawings it serves) */
	function markupIn(cell, drawing) {
		var list = cell.querySelectorAll('svg[data-serves]');
		for (var i = 0; i < list.length; i++) {
			if (list[i].getAttribute('data-serves').split(' ').indexOf(drawing) !== -1) {
				return list[i].innerHTML;
			}
		}
		return list[0].innerHTML;
	}

	function servesOwn(cell, drawing) {
		var list = cell.querySelectorAll('svg[data-serves]');
		for (var i = 0; i < list.length; i++) {
			var serves = list[i].getAttribute('data-serves').split(' ');
			if (serves.indexOf(drawing) !== -1) {
				return drawing === 'medium' || serves.indexOf('medium') === -1;
			}
		}
		return false;
	}

	/* the stand-alone file, as svg-file.mjs writes it */
	function fileText(inner, drawing) {
		var line = data.lines[drawing];
		var body = inner
			.replace(/<(path|circle|line|polyline|ellipse)([^>]*)><\/\1>/g, '<$1$2/>')
			.replace(/class="icon-dot"/g, 'class="icon-dot" stroke-width="' + round(line * data.dot) + '"')
			.replace(/class="icon-dot-large"/g, 'class="icon-dot-large" stroke-width="' + round(line * data.dotLarge) + '"');
		return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + round(line) + '" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
	}

	function round(value) {
		return String(Math.round(value * 1000) / 1000);
	}

	function iconSvg(inner, classes) {
		return '<svg class="icon ' + classes + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
	}

	function humanName(name) {
		var words = name.replace(/-/g, ' ');
		return words.charAt(0).toUpperCase() + words.slice(1);
	}

	function visibleCells() {
		var list = [];
		for (var i = 0; i < cells.length; i++) {
			if (!cells[i].parentNode.hidden) {
				list.push(cells[i]);
			}
		}
		return list;
	}

	function render(cell) {
		current = cell;
		var name = cell.getAttribute('data-name');
		var size = currentSize();
		var list = visibleCells();
		document.getElementById('detail-name').textContent = name;
		var sample = document.getElementById('detail-sample');
		sample.className = 'detail-sample text-' + size.text;
		sample.innerHTML = iconSvg(markupIn(cell, size.drawing), 'icon-inline icon-text-' + size.text + ' drawing-' + size.drawing + ' line-' + size.set) + '<span>' + humanName(name) + '</span>';
		document.getElementById('detail-sample-figures').textContent = size.text + ' px text · ' + size.icon + ' px icon · ' + size.line + ' px line · ' + size.label;
		var drawings = ['small', 'medium', 'large'];
		var html = '';
		for (var d = 0; d < drawings.length; d++) {
			var own = servesOwn(cell, drawings[d]);
			html += '<figure class="detail-drawing" data-drawing="' + drawings[d] + '">' +
				iconSvg(markupIn(cell, drawings[d]), 'detail-drawing-icon drawing-' + drawings[d]) +
				'<figcaption><span class="detail-drawing-name">' + humanName(drawings[d]) + '</span>' +
				'<span class="detail-drawing-serves">' + data.serves[drawings[d]] + (own ? '' : ' · same as medium') + '</span></figcaption>' +
				'<button class="button button-outline detail-copy-svg" type="button" data-drawing="' + drawings[d] + '">Copy SVG</button></figure>';
		}
		document.getElementById('detail-drawings').innerHTML = html;
		var copies = dialog.querySelectorAll('.detail-copy-svg');
		for (var c = 0; c < copies.length; c++) {
			copies[c].setAttribute('aria-label', 'Copy the ' + copies[c].getAttribute('data-drawing') + ' SVG of ' + name);
			copies[c].addEventListener('click', copySvg);
		}
		document.getElementById('detail-class').textContent = '<span class="mako-icon mako-icon-' + size.text + ' mako-icon-' + name + '"></span>';
		var folder = data.folders[size.set];
		document.getElementById('detail-file').textContent = data.host + folder + name + '.svg';
		document.getElementById('detail-note').hidden = name !== 'whatsapp';
		var position = list.indexOf(cell);
		document.getElementById('detail-previous').disabled = position <= 0;
		document.getElementById('detail-next').disabled = position === -1 || position >= list.length - 1;
	}

	function copySvg(event) {
		var button = event.currentTarget;
		var drawing = button.getAttribute('data-drawing');
		copyText(fileText(markupIn(current, drawing), drawing), button);
	}

	function step(direction) {
		var list = visibleCells();
		var position = list.indexOf(current);
		var next = list[position + direction];
		if (next) {
			render(next);
			opener = next;
		}
	}

	function setupDialog() {
		if (!dialog || typeof dialog.showModal !== 'function') {
			return;
		}
		for (var i = 0; i < cells.length; i++) {
			cells[i].addEventListener('click', function (event) {
				if (event.metaKey || event.ctrlKey || event.shiftKey) {
					return;
				}
				event.preventDefault();
				opener = event.currentTarget;
				render(opener);
				dialog.showModal();
				document.getElementById('detail-close').focus();
			});
		}
		document.getElementById('detail-close').addEventListener('click', function () {
			dialog.close();
		});
		document.getElementById('detail-previous').addEventListener('click', function () {
			step(-1);
		});
		document.getElementById('detail-next').addEventListener('click', function () {
			step(1);
		});
		var codeButtons = dialog.querySelectorAll('[data-copy]');
		for (var b = 0; b < codeButtons.length; b++) {
			codeButtons[b].addEventListener('click', function (event) {
				var button = event.currentTarget;
				copyText(document.getElementById(button.getAttribute('data-copy')).textContent, button);
			});
		}
		dialog.addEventListener('click', function (event) {
			if (event.target === dialog) {
				dialog.close();
			}
		});
		dialog.addEventListener('keydown', function (event) {
			if (event.key === 'ArrowLeft') {
				event.preventDefault();
				step(-1);
			} else if (event.key === 'ArrowRight') {
				event.preventDefault();
				step(1);
			}
		});
		dialog.addEventListener('close', function () {
			if (opener) {
				opener.scrollIntoView({ block: 'nearest' });
				opener.focus();
			}
		});
	}

	setupTheme();
	setupPicker();
	setupSearch();
	setupCodeLines();
	setupDialog();
})();
