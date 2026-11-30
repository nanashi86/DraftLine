// Typing stays exact while it gets cheaper (Phase 4). A line is sized to its text without measuring after every
// character (AutoTextarea): one typed character into a line that still fits can't change its height. This checks
// the places where that shortcut must give way: a line that wraps as you type, then shrinks as you delete, undo and
// redo; the line's height always equals what a full measurement says, and the lines after it never overlap it.
//
// `npm run test:browser` (DL_CHROMIUM=<path> to use another Chromium).
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { startTestServer } from './server.js';

const SCRIPT = fileURLToPath(new URL('./stripboard-fixture.fountain', import.meta.url));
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

/** Is every script line exactly as tall as a full measurement says, and does none overlap the next? */
const exact = (page) => page.evaluate(() => {
  const bad = [];
  const rows = [...document.querySelectorAll('.sheet > .el')];
  for (const el of document.querySelectorAll('.sheet textarea.el-input')) {
    const was = el.style.height;
    const h = el.offsetHeight;
    el.style.height = '0px';
    const full = el.scrollHeight;
    el.style.height = was;
    const line = parseFloat(getComputedStyle(el).lineHeight);
    if (Math.abs(Math.round(full / line) * line - h) > 1) bad.push(`${el.dataset.id}: ${h} vs ${full}`);
  }
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = rows[i].getBoundingClientRect(); const b = rows[i + 1].getBoundingClientRect();
    if (b.top < a.bottom - 1 && b.top >= a.top && Math.abs(b.left - a.left) < 1) bad.push(`row ${i} overlaps row ${i + 1}`);
  }
  return bad;
});

describe('typing: sizing stays exact', () => {
  it('wrapping as you type, shrinking as you delete, undo and redo', async (t) => {
    if (skip) return t.skip(skip);
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
    await page.locator('input[type=file]').first().setInputFiles(SCRIPT);
    const line = page.locator('.sheet textarea', { hasText: 'Mist over the water' }).first();
    await line.waitFor();
    await page.waitForTimeout(800);
    assert.deepEqual(await exact(page), [], 'exact to begin with');
    const lines = () => line.evaluate((el) => Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight)));
    const start = await lines();
    await line.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' the gulls complain about the weather and the tide and the price of fish and everything else besides', { delay: 8 });
    await page.waitForTimeout(400);
    assert.ok((await lines()) > start, 'the line grew as it wrapped');
    assert.deepEqual(await exact(page), [], 'exact after typing across wraps');
    for (let i = 0; i < 60; i++) await page.keyboard.press('Backspace');
    await page.waitForTimeout(400);
    assert.deepEqual(await exact(page), [], 'exact after deleting');
    await page.keyboard.type('x'.repeat(30), { delay: 5 });
    await page.waitForTimeout(400);
    assert.deepEqual(await exact(page), [], 'exact after typing again');
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(400);
    assert.deepEqual(await exact(page), [], 'exact after undo');
    await page.keyboard.press('Control+Shift+z');
    await page.waitForTimeout(400);
    assert.deepEqual(await exact(page), [], 'exact after redo');
    // a pause with one more character typed: the trailing measure agrees too
    await page.keyboard.type('y');
    await page.waitForTimeout(400);
    assert.deepEqual(await exact(page), [], 'exact after the pause');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('the Format Doctor still hears about a new problem, a beat after you move off the line', async (t) => {
    if (skip) return t.skip(skip);
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
    await page.locator('input[type=file]').first().setInputFiles(SCRIPT);
    const line = page.locator('.sheet textarea', { hasText: 'Mist over the water' }).first();
    await line.waitFor();
    await page.waitForTimeout(800);
    const doctor = async () => {
      await page.locator('.btn-kebab').click();
      const hint = await page.getByRole('menuitem', { name: /^Format Doctor/ }).textContent();
      await page.keyboard.press('Escape');
      return hint;
    };
    const count = async () => Number((await doctor()).replace(/\D+/g, '') || 0);
    const was = await count();
    const heading = page.locator('.sheet .el-scene textarea.el-input').first();
    await heading.click();
    await page.keyboard.press('Control+End');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Backspace'); // " - DAWN" → no time of day
    await line.click(); // off the heading: the Doctor leaves the line you're on alone
    await page.waitForTimeout(900);
    assert.ok((await count()) > was, `the missing time of day is reported (${was} → ${await count()})`);
    await ctx.close();
  });
});
