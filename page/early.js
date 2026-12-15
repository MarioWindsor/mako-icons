/* page/early.js: runs in the head, before the first paint: the saved theme, so a forced theme never flashes. */
(function () {
	var saved = null;
	try {
		saved = window.localStorage.getItem('mako-icons-theme');
	} catch (error) {
		saved = null;
	}
	if (saved === 'light' || saved === 'dark') {
		document.documentElement.classList.add('theme-' + saved);
	}
})();
