// The Focus tip for a brand-new writer, in a real browser (App.jsx → lib/hints.js): it waits for a
// real pause in a first draft (10 s after the last keystroke), not a breath mid-scene, and still
// never takes the cursor. Takes about 40 s.
//
// Run with: node --test tests/browser/hintTiming.browser.js  (skips when no Chromium is installed)
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './server.js';

let server; let browser; let url; let skip = false;

before(async () => {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
    browser = await chromium.launch(globalThis.process.env.DL_CHROMIUM ? { executablePath: globalThis.process.env.DL_CHROMIUM } : {});
  } catch (e) {
    skip = `Chromium not available (${e.message.split('\n')[0]}) — run "npx playwright install chromium"`;
    return;
  }
  ({ server, url } = await startTestServer(import.meta.url));
});
after(async () => { await browser?.close(); await server?.close(); });

describe('the Focus tip waits for a real pause', () => {
  it('not 4–8 s into a pause mid-scene; at about 10 s; the cursor stays in the script', async (t) => {
    if (skip) return t.skip(skip);
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }); // a first visit: an empty library
    const page = await ctx.newPage();
    await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
    const first = page.locator('.sheet textarea.el-input').first();
    await first.waitFor();
    await first.click();
    await page.waitForTimeout(11000); // past the 10 s settle; the script is blank, so nothing yet
    const card = page.locator('.hint-card', { hasText: 'Your scene. Your space.' });
    await page.keyboard.type('INT. LIGHTHOUSE - NIGHT', { delay: 15 });
    await page.keyboard.press('Enter');
    await page.keyboard.type('Waves hit the glass.', { delay: 15 });
    const lastKey = Date.now();
    await page.waitForTimeout(4500);
    assert.equal(await card.count(), 0, 'a 4–5 s pause: no tip (before, it came after 3 s)');
    await page.waitForTimeout(8000 - (Date.now() - lastKey));
    assert.equal(await card.count(), 0, 'still none 8 s in');
    await card.waitFor({ timeout: 6000 });
    const waited = Date.now() - lastKey;
    assert.ok(waited >= 10000 && waited < 14000, `${waited} ms`);
    assert.equal(await page.evaluate(() => document.activeElement?.value), 'Waves hit the glass.', 'the cursor never left the script');
    await ctx.close();
  });
});
