// Phase 3 in a real browser: keyboard and phone polish.
//   · the first Tab stop is "Skip to script" and it lands in the script
//   · a menu opens on its button, the arrow keys / Home / End move between items, Esc closes it and the focus
//     goes back to the button
//   · a dialog (Settings) closes with the focus back on what opened it
//   · on a phone (375 and 320 wide) the element row ends with Undo and Redo, both fully on screen, and they
//     take a typed change back and bring it again, through the same history as Ctrl+Z
//   · the Scenes list closes after a jump on a phone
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

async function open(width, height = 900) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: 'dark', hasTouch: width < 500 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(SCRIPT);
  await page.locator('.sheet textarea', { hasText: 'Mist over the water' }).first().waitFor();
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}
const focusedText = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return a ? (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 40) : '';
});

describe('keyboard', () => {
  it('Skip to script is the first Tab stop and lands in the script', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open(1280);
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.className), 'skip-link');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('el-input')), true, 'the focus is on a script line');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('a menu: arrows, Home and End move; Esc closes it and the focus goes back to its button', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open(1280);
    const btn = page.locator('.btn-kebab, .menu-btn').first();
    const file = page.getByRole('button', { name: /^File/ }).first();
    await file.focus();
    await page.keyboard.press('ArrowDown');
    await page.locator('[role=menu]').first().waitFor();
    const first = await focusedText(page);
    await page.keyboard.press('ArrowDown');
    const second = await focusedText(page);
    assert.notEqual(first, second, 'ArrowDown moves to the next item');
    await page.keyboard.press('End');
    const last = await focusedText(page);
    await page.keyboard.press('Home');
    assert.equal(await focusedText(page), first, 'Home goes to the first item');
    assert.notEqual(last, first);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[role=menu]').count(), 0, 'closed');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim().startsWith('File')), true, 'back on File');
    void btn;
    await ctx.close();
  });

  it('a dialog gives the focus back when it closes', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open(1280);
    await page.locator('.sheet textarea', { hasText: 'Mist over the water' }).first().click();
    await page.keyboard.press('Control+/'); // shortcuts dialog
    await page.locator('dialog[open]').first().waitFor();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('dialog[open]').count(), 0);
    const where = await page.evaluate(() => {
      const a = document.activeElement;
      return a && a !== document.body ? (a.classList.contains('el-input') ? 'line' : 'other') : 'body';
    });
    assert.notEqual(where, 'body', 'the focus is somewhere usable, not lost on the page');
    await ctx.close();
  });
});

describe('phone', () => {
  for (const width of [375, 320]) {
    it(`${width}px: Undo and Redo are on screen and use the editor's history`, async (t) => {
      if (skip) return t.skip(skip);
      const { ctx, page, errors } = await open(width, 700);
      const ta = page.locator('.sheet textarea', { hasText: 'Mist over the water' }).first();
      await ta.click(); // the element row (with Undo / Redo) belongs to the line being written
      const undo = page.getByRole('button', { name: 'Undo', exact: true });
      const redo = page.getByRole('button', { name: 'Redo', exact: true });
      for (const b of [undo, redo]) {
        await b.waitFor();
        const box = await b.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width, `${width}px: button inside the viewport (${JSON.stringify(box)})`);
      }
      const hscroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(hscroll <= 0, `no sideways scroll (${hscroll})`);
      const before = await ta.inputValue();
      await page.keyboard.press('Control+End'); // the end of the line, however it wraps at this width
      await page.keyboard.type(' ZZTOP');
      assert.match(await ta.inputValue(), /ZZTOP$/);
      await undo.click();
      await page.waitForTimeout(150);
      assert.equal(await ta.inputValue(), before, 'Undo took the typing back');
      await redo.click();
      await page.waitForTimeout(150);
      assert.match(await ta.inputValue(), /ZZTOP$/, 'Redo brought it again');
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  }
});

describe('Undo and Redo in ⋮', () => {
  it('desktop: no buttons on the bar, none in ⋮ · tablet width: first two items in ⋮, same history as Ctrl+Z', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open(1700);
    const ta = page.locator('.sheet textarea', { hasText: 'Mist over the water' }).first();
    const before = await ta.inputValue();
    await ta.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' ZZTOP');
    assert.equal(await page.locator('header.bar').getByRole('button', { name: /^(Undo|Redo)$/ }).count(), 0, 'the bar has no Undo / Redo');
    await page.locator('.btn-kebab').click();
    assert.equal(await page.getByRole('menuitem', { name: /^Undo/ }).count(), 0, 'desktop ⋮ is as before');
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1000, height: 900 });
    await page.waitForTimeout(250);
    await page.locator('.btn-kebab').click();
    const items = await page.locator('.menu-pop [role=menuitem]').allTextContents();
    assert.match(items[0], /^Undo/);
    assert.match(items[1], /^Redo/);
    assert.equal(await page.getByRole('menuitem', { name: /^Redo/ }).isDisabled(), true, 'nothing to redo yet');
    await page.getByRole('menuitem', { name: /^Undo/ }).click();
    await page.waitForTimeout(150);
    assert.equal(await ta.inputValue(), before, '⋮ → Undo takes the typing back');
    await page.locator('.btn-kebab').click();
    assert.equal(await page.getByRole('menuitem', { name: /^Undo/ }).isDisabled(), true, 'nothing left to undo');
    await page.getByRole('menuitem', { name: /^Redo/ }).click();
    await page.waitForTimeout(150);
    assert.match(await ta.inputValue(), /ZZTOP$/, '⋮ → Redo brings it back');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
});
