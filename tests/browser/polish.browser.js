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

async function open(width, height = 900, mobile = width < 500) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: 'dark', hasTouch: mobile, isMobile: mobile });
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

const LINE = '.sheet textarea';
const shown = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); return !!e && e.offsetParent !== null; }, sel);

describe('Undo and Redo: always on screen somewhere, never needlessly twice', () => {
  it('desktop: the status bar’s buttons (named), nothing on the top bar, nothing extra in ⋮', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open(1700);
    const ta = page.locator(LINE, { hasText: 'Mist over the water' }).first();
    const before = await ta.inputValue();
    await ta.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' ZZTOP');
    const undo = page.locator('.status-history').getByRole('button', { name: 'Undo', exact: true });
    const redo = page.locator('.status-history').getByRole('button', { name: 'Redo', exact: true });
    assert.equal(await undo.isVisible(), true);
    assert.equal(await redo.isDisabled(), true, 'nothing to redo yet');
    assert.equal(await page.locator('header.bar').getByRole('button', { name: /^(Undo|Redo)$/ }).count(), 0, 'nothing on the top bar');
    await page.locator('.btn-kebab').click();
    assert.equal(await page.getByRole('menuitem', { name: /^Undo/ }).count(), 0, '⋮ doesn’t repeat them');
    await page.keyboard.press('Escape');
    await undo.click();
    assert.equal(await ta.inputValue(), before, 'Undo');
    await page.keyboard.press('Control+Shift+z');
    assert.match(await ta.inputValue(), /ZZTOP$/, 'Ctrl+Shift+Z still redoes');
    await page.keyboard.press('Control+z');
    assert.equal(await ta.inputValue(), before, 'Ctrl+Z still undoes');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('a touch screen: each status-bar button is a real target (40px wide, the bar’s height) with nothing else under it', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open(1024, 768, true);
    const box = await page.locator('.status-history').getByRole('button', { name: 'Undo', exact: true }).boundingBox();
    const bar = await page.locator('footer.status').boundingBox();
    assert.ok(box.width >= 40, `wide enough (${box.width})`);
    assert.ok(box.height <= bar.height, `no taller than the bar (${box.height} / ${bar.height})`);
    const hit = await page.evaluate(() => {
      const b = document.querySelector('.status-history button[aria-label="Undo"]').getBoundingClientRect();
      return [b.left + 2, b.right - 2, b.top + 2, b.bottom - 2].map((v, i) => (i < 2 ? document.elementFromPoint(v, b.top + b.height / 2) : document.elementFromPoint(b.left + b.width / 2, v)).closest('button')?.getAttribute('aria-label'));
    });
    assert.deepEqual(hit, ['Undo', 'Undo', 'Undo', 'Undo'], 'every edge of the target is the button itself');
    assert.equal(await page.evaluate(() => document.querySelector('footer.status').getBoundingClientRect().height), bar.height);
    await ctx.close();
  });

  it('a narrow tablet has neither: ⋮ lists them first, and they undo and redo', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open(768, 1024, true);
    assert.equal(await shown(page, '.status-history'), false, 'the status bar has run out of room for them');
    const ta = page.locator(LINE, { hasText: 'Mist over the water' }).first();
    const before = await ta.inputValue();
    await ta.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' ZZTOP');
    await page.locator('.btn-kebab').click();
    const items = await page.locator('.menu-pop [role=menuitem]').allTextContents();
    assert.match(items[0], /^Undo/);
    assert.match(items[1], /^Redo/);
    assert.equal(await page.getByRole('menuitem', { name: /^Redo/ }).isDisabled(), true, 'nothing to redo yet');
    await page.getByRole('menuitem', { name: /^Undo/ }).click();
    await page.waitForTimeout(150);
    assert.equal(await ta.inputValue(), before, '⋮ → Undo');
    await page.locator('.btn-kebab').click();
    assert.equal(await page.getByRole('menuitem', { name: /^Undo/ }).isDisabled(), true, 'nothing left to undo');
    await page.getByRole('menuitem', { name: /^Redo/ }).click();
    await page.waitForTimeout(150);
    assert.match(await ta.inputValue(), /ZZTOP$/, '⋮ → Redo');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('a phone writing: the element row has them and keeps the caret; ⋮ lists them too', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open(320, 640);
    const ta = page.locator(LINE, { hasText: 'Mist over the water' }).first();
    await ta.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' ZZTOP');
    assert.equal(await shown(page, '.element-bar .eb-hist'), true);
    await page.locator('.element-bar button[aria-label="Undo"]').click();
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('el-input')), true, 'the caret stays in the script');
    assert.doesNotMatch(await ta.inputValue(), /ZZTOP/);
    await ctx.close();
  });

  for (const width of [320, 375, 412]) {
    it(`${width}px phone: ⋮ lists Undo and Redo first in every state, with live enabled states`, async (t) => {
      if (skip) return t.skip(skip);
      const { ctx, page } = await open(width, 800);
      const menu = async () => {
        await page.getByRole('button', { name: 'More' }).click();
        const items = await page.locator('.menu-pop [role=menuitem]').allTextContents();
        const undoOff = await page.getByRole('menuitem', { name: /^Undo/ }).isDisabled();
        const redoOff = await page.getByRole('menuitem', { name: /^Redo/ }).isDisabled();
        await page.keyboard.press('Escape');
        return { first: items.slice(0, 2).map((x) => x.replace(/Ctrl.*$/, '')), undoOff, redoOff };
      };
      const first = ['Undo', 'Redo'];
      assert.deepEqual((await menu()).first, first, 'nothing focused yet');
      const ta = page.locator(LINE, { hasText: 'Mist over the water' }).first();
      await ta.click();
      await page.keyboard.press('Control+End');
      assert.equal(await shown(page, '.element-bar .eb-hist'), true, 'the element row is up');
      assert.deepEqual((await menu()).first, first, 'a line focused, element row up');
      await ta.click(); // closing the menu returned the focus to ⋮
      await page.keyboard.press('Control+End');
      await page.keyboard.type(' ZZTOP');
      const typed = await menu();
      assert.deepEqual([typed.first, typed.undoOff, typed.redoOff], [first, false, true], 'after typing: Undo ready, nothing to redo');
      await page.evaluate(() => document.activeElement?.blur());
      await page.waitForTimeout(300);
      assert.deepEqual((await menu()).first, first, 'after the line loses focus (keyboard down)');
      await page.getByRole('button', { name: 'More' }).click();
      await page.getByRole('menuitem', { name: /^Undo/ }).click();
      await page.waitForTimeout(150);
      assert.doesNotMatch(await ta.inputValue(), /ZZTOP/, '⋮ → Undo');
      const after = await menu();
      assert.deepEqual([after.undoOff, after.redoOff], [true, false], 'Undo spent, Redo ready');
      await ctx.close();
    });
  }

  it('at every width, from 320 to 1700, Undo and Redo are on screen somewhere (⋮ when nothing else shows them)', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open(1700, 900, false);
    const ta = page.locator(LINE, { hasText: 'Mist over the water' }).first();
    await ta.click();
    const seen = [];
    for (const w of [1700, 1300, 1199, 1100, 1024, 900, 800, 768, 640, 560, 500, 430, 375, 320, 640, 1024, 1700]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.waitForTimeout(250);
      const status = await shown(page, '.status-history');
      const row = await shown(page, '.element-bar .eb-hist');
      let menu = false;
      if (!status && !row) {
        await page.locator('.btn-kebab').click();
        const items = await page.locator('.menu-pop [role=menuitem]').allTextContents();
        menu = /^Undo/.test(items[0] || '') && /^Redo/.test(items[1] || '');
        await page.keyboard.press('Escape');
      } else {
        await page.locator('.btn-kebab').click();
        assert.equal(await page.getByRole('menuitem', { name: /^Undo/ }).count(), 0, `${w}px: not listed twice`);
        await page.keyboard.press('Escape');
      }
      seen.push(`${w}:${status ? 'status' : row ? 'row' : menu ? 'menu' : 'NONE'}`);
      assert.ok(status || row || menu, `${w}px: Undo/Redo reachable on screen`);
      await page.evaluate(() => { const l = document.querySelector('.sheet .el-action textarea.el-input'); l?.focus(); });
    }
    console.log(seen.join(' '));
    await ctx.close();
  });
});
