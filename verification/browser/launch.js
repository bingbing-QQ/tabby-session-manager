'use strict';

const { chromium } = require('playwright');

// Keep Playwright's isolated, disposable profile. Never open the user's browser profile.
async function launchBrowser() {
  const requested = process.env.TABBY_UI_BROWSER || 'auto';
  if (!['auto', 'chromium', 'msedge'].includes(requested)) {
    throw new Error('TABBY_UI_BROWSER must be auto, chromium or msedge');
  }
  const launchEdge = () => chromium.launch({headless: true, channel: 'msedge'});
  if (requested === 'msedge') return launchEdge();
  try {
    return await chromium.launch({headless: true});
  } catch (error) {
    // A real Chromium crash or permissions failure must still fail the suite.
    if (requested !== 'auto' || process.platform !== 'win32' || !/Executable doesn't exist/.test(error.message)) throw error;
    console.log('Playwright Chromium is not installed. Using local Edge for this Windows run.');
    return launchEdge();
  }
}

module.exports = {launchBrowser};
