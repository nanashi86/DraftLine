// The safety net without a Linked Folder (App Storage), in a real browser: Replace All leaves a labelled automatic
// snapshot that restores; the 15-minute snapshot needs a real change; a deleted script waits in Projects →
// Recently deleted and comes back whole.
//
// Run with: node --test tests/browser/snapshots.browser.js  (skips when no Chromium is installed)
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { startTestServer } from './server.js';

const SCRIPT = fileURLToPath(new URL('./harbor-light.fountain', import.meta.url));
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

async function open({ clock = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await ctx.newPage();
  if (clock) await page.clock.install();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  if (clock) await page.clock.runFor(1500);
  await page.locator('input[type=file]').first().setInputFiles(SCRIPT);
  if (clock) await page.clock.runFor(2500);
  await page.locator('.sheet textarea', { hasText: 'Fog sits low' }).first().waitFor();
  return { ctx, page, errors };
}
const openSnapshots = async (page) => {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: /View Snapshots/ }).click();
  await page.locator('.sn-list, .sn-empty').first().waitFor();
};
const snapshotLabels = (page) => page.locator('.sn-item b').allTextContents();

describe('App Storage safety net', () => {
  it('Replace All leaves an automatic snapshot, marked as kept in this browser, that restores', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open();
    await page.locator('.sheet textarea', { hasText: 'Fog sits low' }).first().click();
    await page.keyboard.press('Control+h');
    await page.getByRole('textbox', { name: 'Find', exact: true }).fill('NADIA');
    await page.getByRole('textbox', { name: 'Replace with' }).fill('MARISOL');
    await page.locator('.find-bar button', { hasText: /^All$/ }).click();
    await page.waitForTimeout(800);
    assert.equal(await page.locator('.sheet textarea', { hasText: /^NADIA$/ }).count(), 0);
    await openSnapshots(page);
    assert.deepEqual(await snapshotLabels(page), ['Auto · before Replace All']);
    assert.equal(await page.locator('.sn-item .sn-folder').first().textContent(), 'Auto · this browser');
    await page.getByRole('button', { name: 'Restore Auto · before Replace All' }).click();
    await page.locator('.sn-actions button[type=submit]').click(); // Snapshot & Restore
    await page.waitForTimeout(600);
    assert.ok(await page.locator('.sheet textarea', { hasText: /^NADIA$/ }).count() > 0, 'the names are back');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('the 15-minute snapshot needs a real change: a typo fix isn’t one, a new paragraph is', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open({ clock: true });
    const ta = page.locator('.sheet textarea', { hasText: 'Fog sits low' }).first();
    await ta.click();
    await page.keyboard.press('End');
    await page.keyboard.type('!');
    await page.clock.runFor(16 * 60 * 1000);
    await openSnapshots(page);
    assert.deepEqual(await snapshotLabels(page), [], 'one character: no snapshot');
    await ta.click();
    await page.keyboard.press('End');
    await page.keyboard.type(' The harbor bell rings twice, then stops, and nobody on the pier looks up.');
    await page.clock.runFor(16 * 60 * 1000);
    await page.waitForTimeout(300);
    assert.deepEqual(await snapshotLabels(page), ['Auto-snapshot']);
    await page.clock.runFor(16 * 60 * 1000);
    await page.waitForTimeout(300);
    assert.deepEqual(await snapshotLabels(page), ['Auto-snapshot'], 'nothing new since: no second one');
    await ctx.close();
  });

  it('a deleted script waits in Projects → Recently deleted, and comes back whole', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: 'Projects' }).click();
    const card = page.locator('.pd-card', { hasText: 'The Harbor Light' }).first();
    await card.hover();
    await card.locator('.pd-more button').first().click();
    await page.getByRole('menuitem', { name: 'Delete…' }).click();
    const dialog = page.locator('[aria-labelledby="dp-title"]');
    const input = dialog.locator('input');
    if (await input.count()) await input.fill('DELETE');
    await dialog.locator('button.dp-delete').click();
    await page.waitForTimeout(800);
    assert.match(await page.locator('.toast, [role="status"]').allTextContents().then((t) => t.join(' ')), /Recently deleted keeps it for 30 days/);
    assert.equal(await page.locator('.pd-card', { hasText: 'The Harbor Light' }).count(), 0);
    await page.locator('.pd-trash summary').click();
    await page.getByRole('button', { name: 'Restore The Harbor Light' }).click();
    await page.waitForTimeout(800);
    assert.equal(await page.locator('.pd-card', { hasText: 'The Harbor Light' }).count(), 1);
    assert.equal(await page.locator('.pd-trash').count(), 0);
    await page.locator('.pd-card', { hasText: 'The Harbor Light' }).first().click();
    await page.locator('.sheet textarea', { hasText: 'Fog sits low' }).first().waitFor();
    await ctx.close();
  });
});
