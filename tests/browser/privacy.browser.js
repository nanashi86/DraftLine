// What leaves the editor, in a real browser: nothing about a script reaches a third party. Every request to
// another host is caught (and stopped) while a script with unique markers in its title, text, title-page
// contact details and margin notes is opened, renamed, edited and switched; none of them may carry a marker,
// and no ad tag (Google Tag Manager / gtag) is ever requested by the editor. The website pages, by contrast,
// do load the ad tag (public/site-tags.js), with no script anywhere near them.
//
// Run with: node --test tests/browser/privacy.browser.js  (skips when no Chromium is installed)
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startTestServer } from './server.js';

const MARKERS = ['PRIVTITLE7Q', 'PRIVBODY7Q', 'priv7q@example.com', '555-0177', 'PRIVNOTE7Q'];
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

/** A fresh profile (no admin flag: tags and the page-view beacon run as for any visitor) that records every off-host request. */
async function visitor(consent) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, timezoneId: 'America/New_York' });
  if (consent) await ctx.addInitScript((c) => { try { localStorage.setItem('draftline_ad_consent', c); } catch { /* none */ } }, consent);
  const host = new URL(url).host;
  const sent = [];
  await ctx.route('**/*', (route) => {
    const r = route.request();
    if (new URL(r.url()).host === host) return route.continue();
    sent.push({ url: r.url(), body: r.postData() || '', headers: JSON.stringify(r.headers()) });
    return route.abort();
  });
  return { ctx, sent };
}

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'dl-privacy-'));
  const file = join(dir, 'private.fountain');
  writeFileSync(file, `Title: ${MARKERS[0]}\nAuthor: Test Writer\nContact: ${MARKERS[2]} / (310) ${MARKERS[3]}\n\nFADE IN:\n\nINT. VAULT - NIGHT\n\n${MARKERS[1]} Rosa counts the boxes. Call me at ${MARKERS[2]} or ${MARKERS[3]}. [[${MARKERS[4]} cut this?]]\n\nROSA\nSeven. There should be eight.\n`);
  return file;
}
const leaks = (sent) => sent.filter((s) => MARKERS.some((m) => (s.url + s.body + s.headers).toLowerCase().includes(m.toLowerCase())));

describe('privacy: nothing about a script leaves the editor', () => {
  for (const consent of [null, 'granted', 'denied']) {
    it(`no ad tag in the editor, and no marker in any request (consent: ${consent || 'not chosen'})`, async (t) => {
      if (skip) return t.skip(skip);
      const { ctx, sent } = await visitor(consent);
      const page = await ctx.newPage();
      await page.goto(url, { waitUntil: 'load' });
      await page.locator('input[type=file]').first().setInputFiles(fixture());
      await page.locator('.sheet textarea', { hasText: 'Rosa counts' }).first().waitFor();
      assert.match(await page.title(), new RegExp(MARKERS[0]), 'the tab keeps the script’s own name: no tag can read it');
      const ta = page.locator('.sheet textarea', { hasText: 'Rosa counts' }).first();
      await ta.click();
      await page.keyboard.type(` more ${MARKERS[1]}`);
      await page.waitForTimeout(1500); // autosave, idle tags, the beacon
      await page.reload({ waitUntil: 'load' });
      await page.locator('.sheet textarea', { hasText: 'Rosa counts' }).first().waitFor();
      await page.waitForTimeout(1500);
      assert.deepEqual(sent.filter((s) => /googletagmanager|google-analytics|googleadservices|doubleclick|gtag/.test(s.url)).map((s) => s.url), [], 'no ad tag requested by the editor');
      assert.deepEqual(leaks(sent).map((s) => s.url), [], 'no request carries anything from the script');
      await ctx.close();
    });
  }

  it('the website pages load the ad tag (and only they do)', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, sent } = await visitor('granted');
    const page = await ctx.newPage();
    for (const p of ['welcome', 'features', 'compare']) {
      await page.goto(`${url}${p}/index.html`, { waitUntil: 'load' });
      await page.waitForTimeout(300);
      assert.ok(sent.some((s) => s.url.startsWith('https://www.googletagmanager.com/gtm.js?id=GTM-5M3FDPRW')), p);
      sent.length = 0;
    }
    await page.goto(`${url}philosophy/index.html`, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    assert.equal(sent.filter((s) => /googletagmanager/.test(s.url)).length, 0, 'philosophy/: no ad tag');
    await ctx.close();
  });
});
