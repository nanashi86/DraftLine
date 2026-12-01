// Phase 7B in a real browser: shared-copy identification and read-only comparison.
//   · a file made by Share a Copy opens as a project with a quiet "Shared copy · date" label (and only that kind)
//   · when it looks like a script you already have, one notice says it MAY be related, with no ids or counts
//   · File → Compare with… lists scripts (possibly related first), snapshots and a .draftline file
//   · comparing a script or a file never changes the open script and never adds anything to the library
//   · Swap sides only changes which side is on the left
//   · a phone: the chooser and the comparison fit, targets are finger-sized
//
// `npm run test:browser` (DL_CHROMIUM=<path> to use another Chromium).
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startTestServer } from './server.js';
import { serializeBackup } from '../../src/lib/backup.js';
import { createSharedCopy, NO_PARTS } from '../../src/lib/shareCopy.js';
import { toRecord } from '../../src/lib/projectStorage.js';
import { makeBlock } from '../../src/lib/screenplay.js';

let server; let browser; let url; let skip = false; let files;

const base = Array.from({ length: 42 }, (_, i) => makeBlock(['scene', 'action', 'dialogue'][i % 3], i % 3 === 0 ? `INT. ROOM ${i} - DAY` : `HARBOR_LINE ${i}.`));
const other = Array.from({ length: 30 }, (_, i) => makeBlock(['scene', 'action', 'dialogue'][i % 3], i % 3 === 0 ? `EXT. FIELD ${i} - DAY` : `FIELD_LINE ${i}.`));
const edited = base.map((b, i) => (i % 7 === 1 ? { ...b, text: `${b.text} RETURNED_EDIT` } : { ...b }));
const rec = (id, title, blocks) => toRecord({ id, blocks, meta: { title }, beats: [], pages: 2 });

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dl-cmp-'));
  const w = (name, text) => { const f = join(dir, name); writeFileSync(f, text); return f; };
  files = {
    mine: w('Harbor-Light.draftline', serializeBackup(rec('fx-mine', 'Harbor Light', base), { appVersion: 'test' })),
    shared: w('Harbor-Light-shared-copy.draftline', JSON.stringify(createSharedCopy(rec('fx-theirs', 'Harbor Light', edited), NO_PARTS, { now: new Date('2026-11-20T10:00:00Z'), appVersion: 'test' }), null, 2)),
    sharedOther: w('Field-shared-copy.draftline', JSON.stringify(createSharedCopy(rec('fx-field', 'The Long Quiet', other), NO_PARTS, { now: new Date('2026-11-21T10:00:00Z'), appVersion: 'test' }), null, 2)),
    plainOther: w('Long-Quiet.draftline', serializeBackup(rec('fx-plain', 'The Long Quiet', other), { appVersion: 'test' })),
    notDraftline: w('notes.txt', 'hello'),
    damaged: w('broken.draftline', '{ not json'),
  };
  try {
    const { chromium } = await import('playwright');
    browser = await chromium.launch(globalThis.process.env.DL_CHROMIUM ? { executablePath: globalThis.process.env.DL_CHROMIUM } : {});
  } catch (e) {
    skip = `Chromium not available (${e.message.split('\n')[0]})`;
    return;
  }
  ({ server, url } = await startTestServer(import.meta.url));
});
after(async () => { await browser?.close(); await server?.close(); });

const idb = (page, fn) => page.evaluate(fn);
const library = (page) => idb(page, () => new Promise((resolve) => {
  const r = indexedDB.open('draftline_db', 1);
  r.onsuccess = () => { r.result.transaction('projects').objectStore('projects').getAll().onsuccess = (e) => resolve(e.target.result); };
}));
const activeRecord = (page) => idb(page, () => new Promise((resolve) => {
  const r = indexedDB.open('draftline_db', 1);
  r.onsuccess = () => {
    const t = r.result.transaction(['projects', 'settings']);
    t.objectStore('settings').get('activeProjectId').onsuccess = (e) => {
      t.objectStore('projects').get(e.target.result.value).onsuccess = (g) => resolve(g.target.result);
    };
  };
}));

async function start(width = 1280, { scheme = 'light', first = files.mine } = {}) {
  const phone = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 800 : 900 }, colorScheme: scheme, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(first);
  await page.locator('.sheet textarea', { hasText: 'HARBOR_LINE' }).first().waitFor();
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const openFile = async (page, f, waitText) => {
  await page.locator('input[type=file]').first().setInputFiles(f);
  await page.locator('.sheet textarea', { hasText: waitText }).first().waitFor();
  await page.waitForTimeout(400);
};
const fileMenu = async (page, name, phone = false) => {
  if (phone) await page.getByRole('button', { name: /^More/ }).click();
  else await page.getByRole('button', { name: /^File/ }).click();
  const item = page.getByRole('menuitem', { name });
  await item.evaluate((el) => el.scrollIntoView({ block: 'center' })); // a phone's File menu scrolls
  await item.click();
};
const chooser = (page) => page.locator('dialog.cw[open]');
const compare = (page) => page.locator('dialog.sn-compare[open]');
const openProjects = async (page) => {
  await page.keyboard.press('Alt+p');
  await page.locator('aside[aria-label="Projects"].is-open').waitFor();
  await page.locator('.pd-card').first().waitFor();
  await page.waitForTimeout(250);
};

describe('A shared copy knows it is one', () => {
  it('opens with a quiet label, and one notice that it may be related to a script you already have', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await start();
    await openFile(page, files.shared, 'RETURNED_EDIT');
    const toast = page.locator('.toast');
    await toast.waitFor();
    const text = await toast.innerText();
    assert.match(text, /This shared copy may be related to your existing project, ‘Harbor Light\.’/);
    assert.doesNotMatch(text, /\d+ of \d+|share ids|elements|%|can’t confirm/i, 'no ids, counts or percentages');
    assert.equal(await toast.getByRole('button', { name: 'Compare…' }).count(), 1);
    assert.equal(await toast.getByRole('button', { name: 'Dismiss' }).count(), 1);
    await toast.getByRole('button', { name: 'Dismiss' }).click();
    assert.equal(await page.locator('.toast').count(), 0);
    await openProjects(page);
    const labels = page.locator('.pd-shared');
    assert.equal(await labels.count(), 1, 'only the shared copy carries it');
    assert.equal(await labels.first().innerText(), 'Shared copy · Nov 20');
    const mineCard = page.locator('.pd-card', { hasText: 'Harbor Light' }).filter({ hasNot: page.locator('.pd-shared') });
    assert.equal(await mineCard.count(), 1);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('Compare… in the notice opens the comparison with the related script, read-only, and adds nothing', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await openFile(page, files.shared, 'RETURNED_EDIT');
    const before = await library(page);
    assert.equal(before.length, 3, 'the blank first script, Harbor Light and its shared copy');
    await page.locator('.toast').getByRole('button', { name: 'Compare…' }).click();
    const dlg = compare(page);
    await dlg.waitFor();
    assert.match(await dlg.locator('#df-title').innerText(), /^Compare “Harbor Light”$/);
    assert.match(await dlg.locator('.df-title p').innerText(), /^“Harbor Light” compared with your current draft\. Restore lines or scenes into your draft; “Harbor Light” is never changed\.$/);
    await dlg.locator('.df-chip.is-change').waitFor();
    assert.match(await dlg.locator('.df-chip.is-change').innerText(), /~6 changed/);
    assert.ok(await dlg.locator('ins', { hasText: 'RETURNED_EDIT' }).count() > 0);
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const after = await library(page);
    assert.deepEqual(after.map((r) => [r.id, r.updatedAt]).sort(), before.map((r) => [r.id, r.updatedAt]).sort(), 'no project was added, changed or re-saved');
    await ctx.close();
  });

  it('an unrelated shared copy gets no suggestion; an ordinary backup gets no label or notice', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await openFile(page, files.sharedOther, 'FIELD_LINE');
    const text = await page.locator('.toast').innerText();
    assert.doesNotMatch(text, /may be related/);
    assert.equal(await page.locator('.toast').getByRole('button').count(), 0);
    await openFile(page, files.plainOther, 'FIELD_LINE');
    await openProjects(page);
    assert.equal(await page.locator('.pd-shared').count(), 1, 'the plain backup is not labelled');
    await ctx.close();
  });

  it('the label survives saving and reloading', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await openFile(page, files.shared, 'RETURNED_EDIT');
    await page.locator('.sheet textarea', { hasText: 'HARBOR_LINE 2.' }).first().click();
    await page.keyboard.press('End');
    await page.keyboard.type(' more');
    await page.waitForTimeout(1800);
    const rec1 = await activeRecord(page);
    assert.equal(rec1.receivedCopy.at, '2026-11-20T10:00:00.000Z');
    assert.deepEqual(Object.keys(rec1.receivedCopy).sort(), ['app', 'at']);
    await page.reload({ waitUntil: 'load' });
    await page.locator('.sheet textarea', { hasText: 'RETURNED_EDIT' }).first().waitFor();
    await openProjects(page);
    assert.equal(await page.locator('.pd-shared').count(), 1);
    await ctx.close();
  });
});

describe('File → Compare with…', () => {
  it('lists possibly related scripts first, then the rest, snapshots, and a file; says it changes nothing', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await start();
    await openFile(page, files.plainOther, 'FIELD_LINE'); // 2 scripts; the related pair is Harbor Light + its shared copy
    await openFile(page, files.shared, 'RETURNED_EDIT');
    await page.locator('.toast').getByRole('button', { name: 'Dismiss' }).click();
    await fileMenu(page, /^Compare with…/);
    const dlg = chooser(page);
    await dlg.waitFor();
    assert.match(await dlg.locator('.cw-head p').innerText(), /^Read-only\. Nothing in your script changes, and nothing is added to your library\.$/);
    await dlg.locator('.cw-choice').first().waitFor();
    const titles = await dlg.locator('.cw-title').allInnerTexts();
    assert.deepEqual(titles, ['Harbor Light', 'The Long Quiet', 'Untitled', 'Your snapshots…', 'Choose a .draftline file…']); // Untitled: the blank script a first visit starts with
    assert.equal(await dlg.locator('.cw-tag').count(), 1);
    assert.equal(await dlg.locator('.cw-tag').innerText(), 'Possibly related');
    const all = await dlg.innerText();
    assert.match(all, /Compare a file without adding it to your library\./);
    assert.doesNotMatch(all, /share ids|\d+ of \d+|\d+%|elements/i);
    await page.keyboard.press('Escape');
    assert.equal(await chooser(page).count(), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('a library script compares read-only; Swap sides moves the other script to the right and changes nothing', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await openFile(page, files.shared, 'RETURNED_EDIT');
    await page.locator('.toast').getByRole('button', { name: 'Dismiss' }).click();
    const beforeLib = await library(page);
    const beforeScript = (await activeRecord(page)).script;
    await fileMenu(page, /^Compare with…/);
    await chooser(page).locator('.cw-choice', { hasText: 'Possibly related' }).click();
    const dlg = compare(page);
    await dlg.waitFor();
    await dlg.locator('.df-chip').first().waitFor();
    await dlg.getByRole('button', { name: 'Side by Side' }).click();
    const heads = () => dlg.locator('.df-heads .df-side').allInnerTexts();
    assert.deepEqual(await heads(), ['Harbor Light', 'Current draft']);
    await dlg.getByRole('button', { name: 'Swap sides' }).click();
    await dlg.locator('.df-chip').first().waitFor();
    assert.deepEqual(await heads(), ['Current draft', 'Harbor Light']);
    assert.match(await dlg.locator('.df-title p').innerText(), /^Your current draft compared with “Harbor Light”\./);
    assert.equal(await dlg.getByRole('button', { name: 'Swap sides' }).getAttribute('aria-pressed'), 'true');
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    await page.waitForTimeout(1800);
    const afterLib = await library(page);
    assert.deepEqual(afterLib.map((r) => [r.id, r.updatedAt, r.writeId]).sort(), beforeLib.map((r) => [r.id, r.updatedAt, r.writeId]).sort(), 'nothing was saved by comparing');
    assert.deepEqual((await activeRecord(page)).script, beforeScript);
    await ctx.close();
  });

  it('a .draftline file compares in memory only: not added to Projects, nothing changed, damaged files explained', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const beforeLib = await library(page);
    await fileMenu(page, /^Compare with…/);
    const dlg = chooser(page);
    await dlg.locator('.cw-choice').first().waitFor();
    const input = dlg.locator('input[type=file]');
    await input.setInputFiles(files.notDraftline);
    assert.match(await dlg.locator('.cw-error').innerText(), /Choose a DraftLine project file/);
    await input.setInputFiles(files.damaged);
    assert.match(await dlg.locator('.cw-error').innerText(), /damaged/);
    assert.equal(await chooser(page).count(), 1, 'a bad file leaves the chooser open');
    await input.setInputFiles(files.plainOther);
    const cmp = compare(page);
    await cmp.waitFor();
    assert.match(await cmp.locator('#df-title').innerText(), /^Compare “The Long Quiet”$/);
    assert.match(await cmp.locator('.df-title p').innerText(), /“The Long Quiet” is never changed and isn’t added to your library\.$/);
    await cmp.locator('.df-chip').first().waitFor();
    await cmp.getByRole('button', { name: 'Side by Side' }).click();
    assert.deepEqual(await cmp.locator('.df-heads .df-side').allInnerTexts(), ['File · Long-Quiet.draftline', 'Current draft']);
    await cmp.getByRole('button', { name: 'Close Comparison' }).click();
    await page.waitForTimeout(1500);
    const afterLib = await library(page);
    assert.equal(afterLib.length, beforeLib.length, 'the file was not added to the library');
    assert.ok(!afterLib.some((r) => r.title === 'The Long Quiet'));
    await openProjects(page);
    assert.equal(await page.locator('.pd-card').count(), beforeLib.length);
    await ctx.close();
  });

  it('Your snapshots… hands over to the Snapshots list, whose own Compare is unchanged', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await fileMenu(page, /^Compare with…/);
    await chooser(page).locator('.cw-choice', { hasText: 'Your snapshots…' }).click();
    await page.locator('aside[aria-label="Snapshots"]').waitFor();
    assert.equal(await chooser(page).count(), 0);
    await ctx.close();
  });

  it('works in the dark theme and at phone width: it fits, and the buttons are finger-sized', async (t) => {
    if (skip) return t.skip(skip);
    for (const scheme of ['dark', 'light']) {
      const { ctx, page, errors } = await start(375, { scheme });
      await openFile(page, files.shared, 'RETURNED_EDIT');
      await page.locator('.toast').getByRole('button', { name: 'Dismiss' }).click();
      await page.getByRole('button', { name: /^File/ }).click();
      const room = await page.evaluate(() => [document.querySelector('.bar .file-menu .menu-pop').getBoundingClientRect().bottom, document.querySelector('footer.status').getBoundingClientRect().top]);
      assert.ok(room[0] <= room[1], `the File menu ends above the status bar, so its last item is reachable (${scheme})`);
      await page.keyboard.press('Escape');
      await fileMenu(page, /^Compare with…/);
      const dlg = chooser(page);
      await dlg.locator('.cw-choice').first().waitFor();
      const box = await dlg.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= 375, `the chooser fits (${scheme})`);
      for (const c of await dlg.locator('.cw-choice').all()) assert.ok((await c.boundingBox()).height >= 44, 'finger-sized');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      await dlg.locator('.cw-choice', { hasText: 'Possibly related' }).click();
      const cmp = compare(page);
      await cmp.locator('.df-chip').first().waitFor();
      const cb = await cmp.boundingBox();
      assert.ok(cb.x >= 0 && cb.x + cb.width <= 375, `the comparison fits (${scheme})`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  });
});

describe('File menu on a short window', () => {
  it('scrolls inside the window on a laptop-height screen, so every item, Compare with… included, can be reached', async (t) => {
    if (skip) return t.skip(skip);
    for (const height of [800, 700]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height } });
      const page = await ctx.newPage();
      await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
      await page.getByRole('button', { name: /^File/ }).click();
      const m = await page.evaluate(() => {
        const p = document.querySelector('.file-menu .menu-pop');
        return { bottom: p.getBoundingClientRect().bottom, status: document.querySelector('footer.status').getBoundingClientRect().top, scrolls: p.scrollHeight > p.clientHeight };
      });
      assert.ok(m.bottom <= m.status, `the menu ends above the status bar at ${height}px`);
      assert.equal(m.scrolls, true, `and scrolls at ${height}px`);
      const item = page.getByRole('menuitem', { name: /^Compare with…/ });
      await item.evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
      await item.click();
      await chooser(page).waitFor();
      await ctx.close();
    }
  });
});
