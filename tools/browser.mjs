/* ==========================================================================
 * tools/browser.mjs: the headless browser the checks and pictures use.
 * Chrome through playwright-core. Set CHROME_PATH to use another Chrome or Chromium.
 * ========================================================================== */

import { chromium } from 'playwright-core';

var CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function launch(extraArgs) {
	var args = ['--hide-scrollbars'];
	if (extraArgs) {
		for (var i = 0; i < extraArgs.length; i++) {
			args.push(extraArgs[i]);
		}
	}
	return chromium.launch({ executablePath: CHROME, headless: true, args: args });
}
