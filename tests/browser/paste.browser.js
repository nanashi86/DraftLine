// Pasting paragraphs into Action, in a real browser (components/Editor.jsx → lib/pasteAction.js):
// blank-line-separated paragraphs become separate Action elements around the caret or selection,
// in one undo step, with the caret after the pasted text; they save, reload and paginate exactly as
// the same paragraphs written one by one. Other elements, and a single paragraph, paste as before.
//
// Run with: node --test tests/browser/paste.browser.js  (skips when no Chromium is installed)
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startTestServer } from './server.js';

const SCRIPT = fileURLToPath(new URL('./stripboard-fixture.fountain', import.meta.url));
const TARGET = 'Mist over the water. Gulls argue on the pilings.';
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

async function open(file = SCRIPT) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(file);
  await page.locator('.sheet textarea', { hasText: 'Gulls argue' }).first().waitFor();
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}
/** Put the caret (or a selection) in the element starting with `start`, then paste `text`. Returns whether the app took over. */
const paste = (page, start, text, from, to = from) => page.evaluate(([s, t, a, b]) => {
  const el = [...document.querySelectorAll('.sheet textarea.el-input')].find((x) => x.value.startsWith(s));
  el.focus();
  el.setSelectionRange(a, b);
  const dt = new DataTransfer();
  dt.setData('text/plain', t);
  return !el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
}, [start, text, from, to]);
const actions = (page) => page.evaluate(() => [...document.querySelectorAll('.sheet .el-action textarea.el-input')].map((x) => x.value));
const caret = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return a?.classList.contains('el-input') ? { text: a.value, at: a.selectionStart, end: a.selectionEnd } : null;
});
const pages = (page) => page.locator('.page-card').count();

describe('pasting paragraphs into Action', () => {
  it('splits on blank lines around a selection; one undo; redo; caret after the paste; saved and reloaded', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open();
    const before = await actions(page);
    // Windows line endings, blank lines at both ends and one holding spaces; "Gulls" is selected.
    const took = await paste(page, 'Mist over', '\r\n\r\nAlpha one.\r\nAlpha two.\r\n\r\n  \r\nBravo.\r\n\r\nCharlie\r\n\r\n', 21, 26);
    assert.equal(took, true);
    await page.waitForTimeout(300);
    const after = await actions(page);
    const i = after.indexOf('Mist over the water. Alpha one.\nAlpha two.');
    assert.ok(i >= 0, JSON.stringify(after.slice(0, 4)));
    assert.deepEqual(after.slice(i, i + 3), ['Mist over the water. Alpha one.\nAlpha two.', 'Bravo.', 'Charlie argue on the pilings.']);
    assert.equal(after.length, before.length + 2);
    assert.deepEqual(await caret(page), { text: 'Charlie argue on the pilings.', at: 7, end: 7 });
    // Typing carries on from the caret.
    await page.keyboard.type('!');
    assert.equal((await caret(page)).text, 'Charlie! argue on the pilings.');
    await page.keyboard.press('Control+z'); // the typing
    await page.waitForTimeout(250);
    await page.keyboard.press('Control+z'); // the whole paste, in one step
    await page.waitForTimeout(250);
    assert.deepEqual(await actions(page), before);
    await page.keyboard.press('Control+Shift+z');
    await page.waitForTimeout(250);
    assert.deepEqual((await actions(page)).slice(i, i + 3), ['Mist over the water. Alpha one.\nAlpha two.', 'Bravo.', 'Charlie argue on the pilings.']);
    await page.waitForTimeout(1500); // autosave
    await page.reload({ waitUntil: 'load' });
    await page.locator('.sheet textarea', { hasText: 'Bravo.' }).first().waitFor();
    assert.deepEqual((await actions(page)).slice(i, i + 3), ['Mist over the water. Alpha one.\nAlpha two.', 'Bravo.', 'Charlie argue on the pilings.']);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('other elements, and a single paragraph, keep the browser’s own paste', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    const before = await actions(page);
    assert.equal(await paste(page, 'We go now', 'One.\n\nTwo.', 3), false, 'Dialogue');
    assert.equal(await paste(page, 'MARIE', 'One.\n\nTwo.', 2), false, 'Character');
    assert.equal(await paste(page, 'Mist over', 'One line.\nAnd another.', 5), false, 'one paragraph in Action');
    assert.equal(await paste(page, 'Mist over', '\n\nJust one.\n\n', 5), false, 'one paragraph between blank lines');
    assert.deepEqual(await actions(page), before);
    await ctx.close();
  });

  it('paginates exactly like the same paragraphs written one by one', async (t) => {
    if (skip) return t.skip(skip);
    const beats = Array.from({ length: 45 }, (_, k) => `Beat ${k + 1}. ${'The ferry rolls and the passengers hold on to whatever is nearest. '.repeat(1 + (k % 3))}`.trim());
    const { ctx, page } = await open();
    await paste(page, 'Mist over', beats.join('\n\n'), TARGET.length);
    await page.waitForTimeout(1200);
    const pasted = await pages(page);
    const split = await actions(page);
    await ctx.close();
    // The same script with the beats as Fountain paragraphs.
    const src = readFileSync(SCRIPT, 'utf8').replace(TARGET, `${TARGET}${beats[0]}\n\n${beats.slice(1).join('\n\n')}`);
    const file = join(mkdtempSync(join(tmpdir(), 'dl-paste-')), 'same.fountain');
    writeFileSync(file, src);
    const b = await open(file);
    await b.page.waitForTimeout(1200);
    assert.ok(pasted > 3, `${pasted} pages`);
    assert.equal(pasted, await pages(b.page));
    assert.deepEqual(split, await actions(b.page));
    await b.ctx.close();
  });
});
