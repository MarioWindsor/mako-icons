/* ==========================================================================
 * page/data.mjs: the words of the public page that depend on the drawings (0.3.0, 16 Dec 2026).
 * Read by build-site.mjs.
 *
 * PAGES, MAKER, CONTACT, REPOSITORY, DISPLAY_NAMES: the site around the icons.
 * HOST: the address the pack is served from (full URLs in the code lines and the dialog).
 * PICKER: the icons offered in the scale and in "Three drawings", in order; the first is the default
 *   (house: the clearest change from small to large). Each has the word it sits beside in the scale
 *   (below 1000px) and a short phrase starting with that word (from 1000px; it must fit at 64 beside
 *   the figures at 1000px: preview-check.mjs measures it),
 *   and one caption per drawing, written by looking at the drawing.
 *   A caption is [words, fingerprint]. The fingerprint is the drawing it was written for; when an
 *   artist redraws, build-site.mjs warns and names the caption to look at again.
 *   See the current fingerprints: node build-site.mjs --fingerprints
 *   Where a drawing is the medium drawing (no own small or large), the page says so by itself.
 * SYNONYMS: everyday words the search also finds (bin finds trash). Unknown names are skipped with a
 *   warning.
 * ========================================================================== */

/* where the pack is served: the stylesheet and file addresses on the page are written with it */
export var HOST = 'https://mako-icons.netlify.app/';

/* who makes it, where the source is, how to write (owner's decisions, 16 Dec 2026) */
export var MAKER = 'Mario Windsor & Co';
export var MAKER_URL = 'https://mariowindsor.com';
export var CONTACT = 'hello@mariowindsor.com';
export var REPOSITORY = 'https://github.com/MarioWindsor/mako-icons';
export var YEAR = '2026';
export var POLICY_DATE = '16 December 2026';

/* the pages of the site: file in dist/, source in page/pages/, the navigation item it marks, its head */
export var PAGES = [
	{ file: 'index.html', source: 'index', nav: 'icons', title: 'Mako icons: line icons that sit in a line the way letters do', description: 'Each text size gets its own icon: about 1.25 times the text size, rounded to an even number of pixels, with lines as thick as the letters beside it.' },
	{ file: 'why.html', source: 'why', nav: 'why', title: 'Why Mako icons', description: 'What is different about Mako icons, shown live: one icon size per text size, lines as thick as the letters, three levels of detail, and an even number of pixels.' },
	{ file: 'use.html', source: 'use', nav: 'use', title: 'Use Mako icons', description: 'Three ways to use Mako icons: the stylesheet, a copied SVG or the sprite. The size classes, running text and buttons, the download and the changes from 0.2.0.' },
	{ file: 'licence.html', source: 'licence', nav: 'licence', title: 'Licence: Mako icons', description: 'Mako icons are free under the MIT licence. What you may do, the one condition, and the trademark note.' },
	{ file: 'changelog.html', source: 'changelog', nav: '', title: 'Changelog: Mako icons', description: 'What changed in each version of Mako icons.' },
	{ file: 'privacy.html', source: 'privacy', nav: '', title: 'Privacy: Mako icons', description: 'No cookies, no analytics, no tracking. What the host keeps, and how to reach us.' },
	{ file: 'terms.html', source: 'terms', nav: '', title: 'Terms: Mako icons', description: 'Short terms for the Mako icons website.' }
];

/* how an icon's name reads as words where it is not plain (acronyms, brands) */
export var DISPLAY_NAMES = {
	'qr-code': 'QR code',
	'whatsapp': 'WhatsApp',
	'wifi': 'Wi-Fi',
	'wifi-off': 'Wi-Fi off'
};

export var PICKER = [
	{ name: 'house', word: 'Home', phrase: 'Home visit today', small: ['Solid door', 'b8cda124'], medium: ['Outlined door', '85bcc3e9'], large: ['Adds a chimney', 'db8fb09c'] },
	{ name: 'calendar', word: 'Today', phrase: 'Today and Friday', small: ['Empty page', 'dcd91dad'], medium: ['One day marked', '5dd67136'], large: ['A month of days', '3acdb09e'] },
	{ name: 'lock', word: 'Locked', phrase: 'Locked by admin', small: ['A dot', '6e0d251d'], medium: ['A slot', '1a69c741'], large: ['A keyhole', '4c68b703'] },
	{ name: 'trash', word: 'Delete', phrase: 'Delete the draft', small: ['One rib', 'fdb419c3'], medium: ['Two ribs', 'a832f3b1'], large: ['A lid with a rim', '841dc9ee'] },
	{ name: 'clipboard', word: 'Tasks', phrase: 'Tasks for today', small: ['Solid clip', '4721ace9'], medium: ['Outlined clip', 'c3436044'], large: ['Adds a tick', '83e926a2'] },
	{ name: 'sparkle', word: 'Magic', phrase: 'Magic in a click', small: ['One star', '16e6094c'], medium: ['Two stars', '92788778'], large: ['Three stars', '9bf1bf42'] },
	{ name: 'file', word: 'Files', phrase: 'Files from March', small: null, medium: ['Two lines of text', '82bf2f0e'], large: ['Three lines of text', 'e04d2aae'] },
	{ name: 'settings', word: 'Adjust', phrase: 'Adjust the hours', small: ['Two sliders, solid knobs', '970db17b'], medium: ['Three sliders, open knobs', '908e8d6c'], large: ['Larger knobs', 'fbc99ec9'] },
	{ name: 'building', word: 'Office', phrase: 'Office in Pune', small: ['No window in the wing', '299da200'], medium: ['One column of windows', 'c36b989d'], large: ['Two columns of windows', '463fe7b5'] },
	{ name: 'bell', word: 'Alerts', phrase: 'Alerts for today', small: null, medium: ['Plain bell', 'f7506fc4'], large: ['Adds a glint', '8661d61f'] }
];

export var SYNONYMS = {
	'trash': ['bin', 'delete', 'remove', 'rubbish', 'garbage', 'waste'],
	'settings': ['gear', 'cog', 'preferences', 'options', 'sliders', 'adjust', 'controls'],
	'house': ['home', 'start'],
	'mail': ['email', 'envelope', 'inbox', 'letter'],
	'user': ['person', 'account', 'profile', 'me'],
	'users': ['people', 'team', 'group', 'clients', 'patients'],
	'user-circle': ['avatar', 'account', 'profile'],
	'bell': ['notification', 'alarm', 'reminder', 'alert'],
	'calendar': ['date', 'schedule', 'event', 'appointment', 'day'],
	'calendar-clock': ['appointment', 'booking', 'schedule'],
	'search': ['find', 'magnifier', 'magnifying glass', 'look up', 'zoom'],
	'pencil': ['edit', 'write', 'pen', 'change'],
	'compose': ['new message', 'write', 'draft'],
	'x': ['close', 'cancel', 'dismiss', 'cross'],
	'x-small': ['close', 'clear', 'cross'],
	'plus': ['add', 'new', 'create'],
	'minus': ['remove', 'less', 'subtract'],
	'check': ['done', 'tick', 'ok', 'confirm', 'yes'],
	'check-circle': ['done', 'success', 'confirmed', 'tick'],
	'x-circle': ['error', 'failed', 'cancelled'],
	'clock': ['time', 'hour', 'waiting'],
	'alert-triangle': ['warning', 'caution', 'danger'],
	'info': ['information', 'about', 'details'],
	'help-circle': ['help', 'question', 'support', 'faq'],
	'map-pin': ['location', 'place', 'address', 'map'],
	'phone': ['call', 'telephone'],
	'smartphone': ['mobile', 'phone', 'device'],
	'message': ['chat', 'comment', 'conversation', 'speech'],
	'send': ['submit', 'paper plane'],
	'tag': ['price', 'label'],
	'file': ['document', 'page', 'sheet'],
	'folder': ['directory'],
	'paperclip': ['attach', 'attachment', 'clip'],
	'image': ['photo', 'picture'],
	'camera': ['photo', 'picture'],
	'sign-out': ['log out', 'logout', 'exit', 'leave'],
	'sign-in': ['log in', 'login', 'enter'],
	'rupee': ['money', 'currency', 'inr', 'price'],
	'wallet': ['money', 'balance'],
	'credit-card': ['card', 'payment', 'pay'],
	'bank': ['money', 'payment'],
	'receipt': ['invoice', 'bill'],
	'lock': ['secure', 'private', 'password', 'locked'],
	'key': ['password', 'access'],
	'shield': ['security', 'safe', 'protect'],
	'eye': ['visible', 'show', 'view', 'see'],
	'eye-off': ['hide', 'hidden', 'invisible'],
	'star': ['favourite', 'favorite', 'rating'],
	'refresh': ['reload', 'sync'],
	'repeat': ['recurring', 'loop'],
	'history': ['recent', 'past', 'log'],
	'sparkle': ['magic', 'new', 'special'],
	'mic': ['microphone', 'voice', 'record'],
	'thumbs-up': ['like', 'approve', 'good'],
	'thumbs-down': ['dislike', 'reject', 'bad'],
	'moon': ['dark', 'night'],
	'sun': ['light', 'day'],
	'monitor': ['computer', 'desktop', 'screen'],
	'download': ['save', 'get'],
	'upload': ['import'],
	'share': ['export'],
	'copy': ['duplicate'],
	'archive': ['box', 'store'],
	'undo': ['back', 'revert'],
	'menu': ['hamburger', 'navigation'],
	'more-vertical': ['options', 'more', 'kebab'],
	'more-horizontal': ['options', 'more', 'ellipsis'],
	'external-link': ['open', 'new window'],
	'link': ['url', 'chain'],
	'filter': ['funnel', 'narrow'],
	'sort': ['order'],
	'loader': ['loading', 'spinner', 'wait'],
	'globe': ['world', 'language', 'web'],
	'palette': ['colour', 'color', 'theme'],
	'building': ['company', 'office', 'clinic'],
	'printer': ['print'],
	'qr-code': ['scan', 'code'],
	'video': ['camera', 'call', 'meeting'],
	'package': ['box', 'parcel', 'delivery'],
	'target': ['goal', 'aim'],
	'clipboard': ['tasks', 'notes', 'list'],
	'checklist': ['tasks', 'to do', 'todo'],
	'book': ['read', 'guide', 'manual'],
	'briefcase': ['work', 'job', 'business'],
	'bar-chart': ['chart', 'graph', 'statistics', 'report'],
	'percent': ['discount', 'rate'],
	'whatsapp': ['chat', 'message'],
	'wifi': ['internet', 'online', 'network'],
	'wifi-off': ['offline', 'no internet'],
	'grip': ['drag', 'handle', 'move'],
	'pin': ['pinned', 'keep'],
	'expand': ['fullscreen', 'enlarge']
};
