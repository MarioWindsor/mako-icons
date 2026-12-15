/* ==========================================================================
 * page/site.js: the script every page shares (0.3.0, 16 Dec 2026). Inlined at the end of the body.
 * Without it every page still works: the theme switch is radio inputs read by CSS, code can be selected.
 * With it: the theme choice is remembered (early.js applies it before the first paint on the next page),
 * and Copy buttons appear beside code. window.MakoPage.copy is shared with home.js.
 * ========================================================================== */
(function () {
	var STORAGE_KEY = 'mako-icons-theme';

	/* ---------- theme ---------- */

	function setupTheme() {
		var saved = null;
		try {
			saved = window.localStorage.getItem(STORAGE_KEY);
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
				window.localStorage.removeItem(STORAGE_KEY);
			} else {
				window.localStorage.setItem(STORAGE_KEY, value);
			}
		} catch (error) {
			/* private mode: the choice lasts for this page only */
		}
	}

	/* ---------- copy, with "Copied" shown on the button and read out once ---------- */

	function copyText(text, button) {
		function done() {
			var label = button.getAttribute('data-label') || button.textContent;
			button.setAttribute('data-label', label);
			button.textContent = 'Copied';
			button.classList.add('is-copied');
			var status = document.getElementById('copy-status');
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

	function setupCopyButtons() {
		var buttons = document.querySelectorAll('.copy-button');
		for (var b = 0; b < buttons.length; b++) {
			buttons[b].hidden = false;
			buttons[b].addEventListener('click', function (event) {
				var button = event.currentTarget;
				copyText(button.parentNode.querySelector('code').textContent, button);
			});
		}
	}

	window.MakoPage = { copy: copyText };
	setupTheme();
	setupCopyButtons();
})();
