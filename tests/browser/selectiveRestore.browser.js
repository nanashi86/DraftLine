// Phase 7D in a real browser: selective restore inside Compare.
//   · a snapshot's Compare offers Restore this line / Bring back / Bring back scene… on the rows that have something
//     to bring, and nothing on lines only your draft has
//   · each restore is one undo step (the Undo in the window, or Ctrl+Z), the comparison refreshes, and only the
//     script text changes: Board cards, Plan breakdown, schedule, snapshots are byte-for-byte as they were
//   · a deleted scene asks first: with this script's own history its id comes back (breakdown, day and card
//     reattach); without any it comes back as a new scene
//   · another script or a file: "Use this version" / "Add this line"; Swap sides never changes where it goes
//   · Viewing: every action is off and says why; a phone: the actions are finger-sized and the dialogs fit
//
// `npm run test:browser` (DL_CHROMIUM=<path> to use another Chromium).
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startTestServer } from './server.js';
import { serializeBackup } from '../../src/lib/backup.js';
import { toRecord } from '../../src/lib/projectStorage.js';
import { createRevision } from '../../src/lib/revisions.js';
import { addNeed, emptyProduction } from '../../src/lib/productionData.js';

let server; let browser; let url; let skip = false; let files;

const B = (id, type, text, extra = {}) => ({ id, type, text, ...extra });
const pad = (p) => Array.from({ length: 6 }, (_, i) => B(`${p}${i}`, i % 2 ? 'dialogue' : 'action', `${p.toUpperCase()}_FILLER ${i}.`));
// The snapshot: three scenes.
const then = () => [
  B('k1', 'scene', 'INT. KITCHEN - DAY'),
  ...pad('ka'),
  B('k2', 'action', 'Mara pockets the key without looking.', { marks: { b: [[0, 4]] } }),
  B('k3', 'character', 'MARA'),
  B('k4', 'dialogue', 'Don’t.'),
  B('d1', 'scene', 'EXT. DOCK - DAWN', { note: 'dock note', noteAt: 5 }),
  B('d2', 'action', 'Gulls wheel over the pier.'),
  B('d3', 'action', 'A rope creaks.'),
  B('l1', 'scene', 'INT. LIGHTHOUSE - NIGHT'),
  B('l2', 'action', 'The lamp turns.'),
  ...pad('lb'),
];
// Your draft: the key line rewritten, the dialogue and the dock scene deleted, one new line.
const now = () => [
  B('k1', 'scene', 'INT. KITCHEN - DAY'),
  ...pad('ka'),
  B('k2', 'action', 'Mara pockets the key.'),
  B('k3', 'character', 'MARA'),
  B('l1', 'scene', 'INT. LIGHTHOUSE - NIGHT'),
  B('l2', 'action', 'The lamp turns.'),
  B('n1', 'action', 'The radio crackles, then dies.', { note: 'mine', noteAt: 3 }),
  ...pad('lb'),
];
// A returned file: shares the kitchen and lighthouse with you, and has its own dock scene (other ids).
const returned = () => [
  B('k1', 'scene', 'INT. KITCHEN - DAY'),
  ...pad('ka'),
  B('k2', 'action', 'Mara pockets the key without looking, then the coin.'),
  B('k3', 'character', 'MARA'),
  B('x1', 'scene', 'EXT. PIER - DUSK'),
  B('x2', 'action', 'Fishermen mend nets.'),
  B('l1', 'scene', 'INT. LIGHTHOUSE - NIGHT'),
  B('l2', 'action', 'The lamp turns.'),
  ...pad('lb'),
];

const production = () => {
  let p = emptyProduction();
  p = addNeed(p, 'd1', 'props', { name: 'Brass key' }).production;
  p = addNeed(p, 'd1', 'props', { name: 'Coil of rope' }).production;
  p = addNeed(p, 'd1', 'wardrobe', { name: 'Oilskin coat' }).production;
  return { ...p, schedule: { days: [{ id: 'dy1', sceneIds: ['k1'], date: null, note: '' }, { id: 'dy2', sceneIds: [], date: null, note: '' }, { id: 'dy3', sceneIds: ['d1'], date: null, note: '' }], pagesTarget: null } };
};
const beats = () => [{ id: 'card1', act: 0, title: '2. EXT. DOCK - DAWN', synopsis: 'Hold this.', tags: ['plot'], sceneId: 'd1' }];
const rec = (id, title, blocks, extra = {}) => toRecord({ id, blocks, meta: { title }, beats: beats(), production: production(), pages: 2, ...extra });

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dl-restore-'));
  const w = (name, text) => { const f = join(dir, name); writeFileSync(f, text); return f; };
  const snap = createRevision({ blocks: then(), beats: beats(), production: production(), meta: { title: 'Harbor Light' } }, { label: 'Before rewrite', now: Date.parse('2026-11-03T10:00:00Z') });
  files = {
    mine: w('Harbor-Light.draftline', serializeBackup(rec('fx-mine', 'Harbor Light', now(), { revisions: [snap] }), { appVersion: 'test' })),
    viewing: w('Harbor-Viewing.draftline', serializeBackup(rec('fx-view', 'Harbor Viewing', now(), { revisions: [snap], viewOnly: true }), { appVersion: 'test' })),
    returned: w('Harbor-Light-returned.draftline', serializeBackup(toRecord({ id: 'fx-ret', blocks: returned(), meta: { title: 'Harbor Light (returned)' }, beats: [], pages: 2 }), { appVersion: 'test' })),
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

const activeRecord = (page) => page.evaluate(() => new Promise((resolve) => {
  const r = indexedDB.open('draftline_db', 1);
  r.onsuccess = () => {
    const t = r.result.transaction(['projects', 'settings']);
    t.objectStore('settings').get('activeProjectId').onsuccess = (e) => {
      t.objectStore('projects').get(e.target.result.value).onsuccess = (g) => resolve(g.target.result);
    };
  };
}));
const library = (page) => page.evaluate(() => new Promise((resolve) => {
  const r = indexedDB.open('draftline_db', 1);
  r.onsuccess = () => { r.result.transaction('projects').objectStore('projects').getAll().onsuccess = (e) => resolve(e.target.result); };
}));
const parts = (r) => JSON.stringify({ beats: r.beats, production: r.production, characters: r.characters, storyNotes: r.storyNotes, storyDna: r.storyDna, revisions: r.revisions, title: r.title });
const ids = (r) => r.script.map((b) => b.id);
const text = (r) => r.script.map((b) => b.text);

async function start(width = 1280, { scheme = 'light', first = files.mine } = {}) {
  const phone = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 800 : 900 }, colorScheme: scheme, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(first);
  await page.locator('.sheet textarea', { hasText: 'FILLER' }).first().waitFor();
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const saved = async (page) => { await page.waitForTimeout(1800); return activeRecord(page); };
const cmp = (page) => page.locator('dialog.sn-compare[open]');
async function openSnapshotCompare(page) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: /View Snapshots/ }).click();
  await page.getByRole('button', { name: 'Compare Before rewrite with the current draft' }).click();
  await cmp(page).locator('.df-chip').first().waitFor();
  await page.waitForTimeout(200);
}
async function openFileCompare(page, file) {
  await page.getByRole('button', { name: /^File/ }).click();
  const item = page.getByRole('menuitem', { name: /^Compare with…/ });
  await item.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await item.click();
  const dlg = page.locator('dialog.cw[open]');
  await dlg.locator('.cw-choice').first().waitFor();
  await dlg.locator('input[type=file]').setInputFiles(file);
  await cmp(page).locator('.df-chip').first().waitFor();
  await page.waitForTimeout(200);
}
const actionAfter = (dlg, rowText, label) => dlg.locator('.df-row', { hasText: rowText }).first().locator('xpath=following-sibling::div[contains(@class,"df-act")][1]').getByRole('button', { name: label });

describe('Compare with a snapshot offers a restore only where the snapshot has something to bring', () => {
  it('Restore this line, Bring back and Bring back scene… appear on the right rows, and nowhere else', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await start();
    await openSnapshotCompare(page);
    const dlg = cmp(page);
    assert.match(await dlg.locator('.df-title p').innerText(), /^Snapshot from .*\. Restore lines or scenes into your current draft; the snapshot is never changed\.$/);
    const labels = await dlg.locator('.df-act-btn').allInnerTexts();
    assert.deepEqual(labels, ['Restore this line', 'Bring back', 'Bring back scene…']);
    assert.equal(await actionAfter(dlg, 'without looking', 'Restore this line').count(), 1);
    assert.equal(await actionAfter(dlg, 'Don’t.', /^Bring back/).count(), 1);
    assert.equal(await dlg.locator('.df-row.is-add').first().locator('xpath=following-sibling::div[contains(@class,"df-act")][1]').count(), 0, 'a line only your draft has gets no action');
    assert.match(await actionAfter(dlg, 'EXT. DOCK', 'Bring back scene…').locator('xpath=preceding-sibling::span').innerText(), /A whole scene · 3 elements · after scene 1/);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('Restore this line: one line changes, the window refreshes with an Undo, and Undo puts everything back byte for byte', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await start();
    const before0 = await saved(page);
    await openSnapshotCompare(page);
    const dlg = cmp(page);
    await actionAfter(dlg, 'without looking', 'Restore this line').click();
    const status = dlg.locator('.df-done');
    await status.waitFor();
    assert.match(await status.innerText(), /^Restored 1 line\s*Undo$/);
    await dlg.locator('.df-act-btn', { hasText: 'Restore this line' }).waitFor({ state: 'detached' }); // the row refreshed: nothing left to restore there
    assert.match(await dlg.locator('.df-stats').innerText(), /−4 deleted/, 'the dialogue and scene are still deleted');
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const after1 = await saved(page);
    assert.ok(text(after1).includes('Mara pockets the key without looking.'));
    const changed = after1.script.filter((b, i) => JSON.stringify(b) !== JSON.stringify(before0.script[i]));
    assert.equal(changed.length, 1);
    assert.deepEqual(changed[0].marks, { b: [[0, 4]] }, 'the marks came with the text');
    assert.equal(parts(after1), parts(before0), 'Board, Plan, schedule, snapshots, Bible: untouched');
    // Undo from the window
    await openSnapshotCompare(page);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+z');
    const after2 = await saved(page);
    assert.equal(JSON.stringify(after2.script), JSON.stringify(before0.script), 'undo is a byte-for-byte no-op');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('the Undo in the window works, then disappears', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const before0 = await saved(page);
    await openSnapshotCompare(page);
    const dlg = cmp(page);
    await actionAfter(dlg, 'Don’t.', /^Bring back/).click();
    await dlg.locator('.df-done').waitFor();
    assert.match(await dlg.locator('.df-done').innerText(), /^Brought back 1 line\s*Undo$/);
    await dlg.getByRole('button', { name: 'Undo', exact: true }).click();
    await dlg.locator('.df-done', { hasText: 'Undone' }).waitFor();
    assert.equal(await dlg.getByRole('button', { name: 'Undo', exact: true }).count(), 0);
    await dlg.locator('.df-act-btn', { hasText: /^Bring back$/ }).waitFor(); // the row is back in the comparison
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const after = await saved(page);
    assert.equal(JSON.stringify(after.script), JSON.stringify(before0.script));
    await ctx.close();
  });

  it('Bring back puts the line after the one it followed, with its old id, and no notes come with it', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await openSnapshotCompare(page);
    const dlg = cmp(page);
    await actionAfter(dlg, 'Don’t.', /^Bring back/).click();
    await dlg.locator('.df-done').waitFor();
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const r = await saved(page);
    const k = ids(r).indexOf('k3');
    assert.equal(r.script[k + 1].id, 'k4');
    assert.equal(r.script[k + 1].text, 'Don’t.');
    await ctx.close();
  });
});

describe('Bringing back a whole scene', () => {
  const openScene = async (page) => {
    await openSnapshotCompare(page);
    const dlg = cmp(page);
    await actionAfter(dlg, 'EXT. DOCK', 'Bring back scene…').click();
    const q = page.locator('dialog.df-confirm[open]');
    await q.waitFor();
    return { dlg, q };
  };

  it('asks first, shows what is waiting under its id, and Cancel changes nothing', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await start();
    const before0 = await saved(page);
    const { dlg, q } = await openScene(page);
    const t1 = await q.innerText();
    assert.match(t1, /Bring back “EXT\. DOCK - DAWN”\?/);
    assert.match(t1, /3 elements, after scene 1\./);
    assert.match(t1, /Found in your script’s history/);
    assert.match(t1, /This scene was saved in the snapshot “Before rewrite” and can be restored\./);
    assert.match(t1, /Breakdown: 2 props, 1 wardrobe item/);
    assert.match(t1, /Shooting day: Day 3/);
    assert.match(t1, /Board card: “2\. EXT\. DOCK - DAWN”/);
    assert.match(t1, /What will be reconnected/);
    assert.match(t1, /Nothing you have now is changed\. The budget counts the scene again, without repeating any cost\./);
    assert.doesNotMatch(t1, /\bid\b/i, 'no technical talk of ids in the writer-facing dialog');
    assert.deepEqual(await q.locator('.dfc-foot button').allInnerTexts(), ['Cancel', 'Bring back as a new scene', 'Restore scene and connections']);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog.df-confirm[open]').count(), 0, 'Escape closes only the question');
    assert.equal(await cmp(page).count(), 1, 'the comparison stays');
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const after = await saved(page);
    assert.equal(JSON.stringify(after.script), JSON.stringify(before0.script));
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('with its breakdown and day: the scene returns under its own id, and only the script changes', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const before0 = await saved(page);
    const { dlg, q } = await openScene(page);
    await q.getByRole('button', { name: 'Restore scene and connections' }).click();
    await dlg.locator('.df-done').waitFor();
    assert.match(await dlg.locator('.df-done').innerText(), /^Brought back a scene \(3 elements\) and its connections\s*Undo$/);
    await dlg.locator('.df-act-btn', { hasText: 'Bring back scene…' }).waitFor({ state: 'detached' }); // the comparison refreshed
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const r = await saved(page);
    assert.deepEqual(ids(r).filter((x) => /^d\d$/.test(x)), ['d1', 'd2', 'd3']);
    const k = ids(r).indexOf('d1');
    assert.equal(r.script[k - 1].id, ids(r)[k - 1]);
    assert.equal(r.script.find((b) => b.id === 'd1').copied, undefined);
    assert.equal(r.script.find((b) => b.id === 'd1').note, undefined, 'its margin note stays behind');
    assert.equal(parts(r), parts(before0), 'Board card, breakdown, schedule: not rewritten, and now attached again by id');
    assert.equal(JSON.stringify(r.beats), JSON.stringify(before0.beats));
    // one Ctrl+Z takes it all back
    await page.locator('.sheet textarea').first().click();
    await page.keyboard.press('Control+z');
    const u = await saved(page);
    assert.equal(JSON.stringify(u.script), JSON.stringify(before0.script));
    assert.equal(parts(u), parts(before0), 'Undo: Board, Plan, schedule exactly as they were, card not re-pointed');
    await ctx.close();
  });

  it('as a new scene: fresh ids, marked as a copy, nothing reattached, nothing else written', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const before0 = await saved(page);
    const { dlg, q } = await openScene(page);
    await q.getByRole('button', { name: 'Bring back as a new scene' }).click();
    await dlg.locator('.df-done').waitFor();
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const r = await saved(page);
    const head = r.script.find((b) => b.text === 'EXT. DOCK - DAWN');
    assert.notEqual(head.id, 'd1');
    assert.equal(head.copied, true);
    assert.ok(!ids(r).includes('d2') && !ids(r).includes('d3'));
    assert.equal(parts(r), parts(before0));
    assert.equal(r.beats[0].sceneId, 'd1', 'the card still points where it did; it is not claimed by the new scene');
    await ctx.close();
  });
});

describe('Another script or a file', () => {
  it('Use this version / Add this line / Add scene…, and a scene with no history here comes back as a new scene', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const libBefore = await library(page);
    await openFileCompare(page, files.returned);
    const dlg = cmp(page);
    assert.match(await dlg.locator('.df-title p').innerText(), /is never changed and isn’t added to your library\.$/);
    const labels = await dlg.locator('.df-act-btn').allInnerTexts();
    assert.ok(labels.includes('Use this version'), labels.join('|'));
    assert.ok(labels.includes('Add scene…'));
    await actionAfter(dlg, 'then the coin', 'Use this version').click();
    await dlg.locator('.df-done').waitFor();
    assert.match(await dlg.locator('.df-done').innerText(), /^Used this version of 1 line/);
    await actionAfter(dlg, 'EXT. PIER', 'Add scene…').click();
    const q = page.locator('dialog.df-confirm[open]');
    await q.waitFor();
    const t1 = await q.innerText();
    assert.match(t1, /From “Harbor Light \(returned\)” \(file\), 2 elements, after scene 1\./);
    assert.match(t1, /Not found in your script’s history/);
    assert.match(t1, /Nothing in this project shows this scene was ever here, so it can’t be reconnected/);
    assert.deepEqual(await q.locator('.dfc-foot button').allInnerTexts(), ['Cancel', 'Bring back as a new scene']);
    await q.getByRole('button', { name: 'Bring back as a new scene' }).click();
    await dlg.locator('.df-done', { hasText: /Added a scene \(2 elements\)/ }).waitFor();
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const r = await saved(page);
    assert.ok(text(r).includes('Mara pockets the key without looking, then the coin.'));
    const pier = r.script.find((b) => b.text === 'EXT. PIER - DUSK');
    assert.notEqual(pier.id, 'x1');
    assert.equal(pier.copied, true);
    assert.equal((await library(page)).length, libBefore.length, 'the file was not added to the library');
    await ctx.close();
  });

  it('Swap sides: the same action still goes into your own script', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await openFileCompare(page, files.returned);
    const dlg = cmp(page);
    await dlg.getByRole('button', { name: 'Swap sides' }).click();
    await dlg.locator('.df-chip').first().waitFor();
    await dlg.getByRole('button', { name: 'Side by Side' }).click();
    assert.deepEqual(await dlg.locator('.df-heads .df-side').allInnerTexts(), ['Current draft', 'File · Harbor-Light-returned.draftline']);
    await actionAfter(dlg, 'then the coin', 'Use this version').click();
    await dlg.locator('.df-done').waitFor();
    await dlg.getByRole('button', { name: 'Close Comparison' }).click();
    const r = await saved(page);
    assert.ok(text(r).includes('Mara pockets the key without looking, then the coin.'));
    assert.equal((await activeRecord(page)).id, 'fx-mine');
    await ctx.close();
  });
});

describe('Viewing and phones', () => {
  it('while Viewing every action is off and the window says why', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start(1280, { first: files.viewing });
    await openSnapshotCompare(page);
    const dlg = cmp(page);
    assert.match(await dlg.locator('.df-blocked').innerText(), /^Restoring is off: you are Viewing\./);
    const buttons = dlg.locator('.df-act-btn');
    assert.ok(await buttons.count() >= 3);
    for (const b of await buttons.all()) assert.equal(await b.isDisabled(), true);
    await ctx.close();
  });

  for (const scheme of ['light', 'dark']) {
    it(`a 320px phone (${scheme}): finger-sized actions, the question fits and scrolls, nothing overflows`, async (t) => {
      if (skip) return t.skip(skip);
      const { ctx, page, errors } = await start(320, { scheme });
      await page.getByRole('button', { name: /^More/ }).click();
      await page.getByRole('menuitem', { name: /View Snapshots/ }).click();
      await page.getByRole('button', { name: 'Compare Before rewrite with the current draft' }).click();
      const dlg = cmp(page);
      await dlg.locator('.df-chip').first().waitFor();
      const box = await dlg.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= 320);
      for (const b of await dlg.locator('.df-act-btn').all()) assert.ok((await b.boundingBox()).height >= 34, 'finger-sized');
      await actionAfter(dlg, 'EXT. DOCK', 'Bring back scene…').click();
      const q = page.locator('dialog.df-confirm[open]');
      await q.waitFor();
      const qb = await q.boundingBox();
      assert.ok(qb.x >= 0 && qb.x + qb.width <= 320 && qb.y >= 0 && qb.y + qb.height <= 800, 'the question fits the screen');
      for (const b of await q.locator('.dfc-foot button').all()) {
        const bb = await b.boundingBox();
        assert.ok(bb.height >= 36 && bb.x >= 0 && bb.x + bb.width <= 320);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  }
});
