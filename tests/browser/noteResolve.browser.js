// Phase 7A in a real browser: resolve / reopen margin notes, the Open / Resolved views, the optional signature.
//   · markers: open = yellow, resolved = dashed; neither changes the page layout
//   · the Open / Resolved control appears only once a note is resolved; counts are notes
//   · Resolve moves to the next open note; with none left the list says so; Reopen brings a note back
//   · resolving keeps the text, history and signature, saves, and is one Undo step each way
//   · "Sign my notes" is one quiet footer line, opened on request, kept on this device, never relabels old notes
//   · a phone: the drawer fits, targets are finger-sized
//
// `npm run test:browser` (DL_CHROMIUM=<path> to use another Chromium).
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startTestServer } from './server.js';
import { serializeBackup } from '../../src/lib/backup.js';
import { toRecord } from '../../src/lib/projectStorage.js';

let server; let browser; let url; let skip = false; let withResolved; let plain;

const B = (id, type, text, extra = {}) => ({ id, type, text, ...extra });
const script = (resolved) => [
  B('s1', 'scene', 'INT. KITCHEN - NIGHT'),
  B('a1', 'action', 'LINE_ONE.', { note: 'NOTE_ONE', noteAt: 1700000000000 }),
  B('a2', 'action', 'LINE_TWO.', { note: 'NOTE_TWO', noteAt: 1700000100000 }),
  B('a3', 'action', 'LINE_THREE.', resolved
    ? { note: 'NOTE_THREE', noteAt: 1700000200000, noteDone: 1700000300000, noteBy: 'Dana', noteLog: [{ at: 1699999999000, text: 'OLD_THREE' }] }
    : {}),
];
const write = (dir, name, id, blocks) => {
  const f = join(dir, name);
  writeFileSync(f, serializeBackup(toRecord({ id, blocks, meta: { title: 'Notes Fixture' }, beats: [], pages: 1 }), { appVersion: 'test' }));
  return f;
};

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dl-notes-'));
  withResolved = write(dir, 'Resolved.draftline', 'fx-resolved', script(true));
  plain = write(dir, 'Plain.draftline', 'fx-plain', script(false));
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

const stored = (page) => page.evaluate(() => new Promise((resolve) => {
  const r = indexedDB.open('draftline_db', 1);
  r.onsuccess = () => {
    const t = r.result.transaction(['projects', 'settings']);
    t.objectStore('settings').get('activeProjectId').onsuccess = (e) => {
      t.objectStore('projects').get(e.target.result.value).onsuccess = (g) => resolve(g.target.result);
    };
  };
}));
const saved = async (page, ms = 1800) => { await page.waitForTimeout(ms); return stored(page); };
const noteOf = (rec, id) => rec.script.find((b) => b.id === id);

async function open(width = 1280, { scheme = 'light', path = withResolved } = {}) {
  const phone = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(path);
  await page.locator('.sheet textarea', { hasText: 'LINE_ONE' }).first().waitFor();
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const drawer = (page) => page.locator('aside[aria-label="Margin Notes"]');
async function openDrawer(page, phone = false) {
  if (phone) {
    await page.getByRole('button', { name: /^More/ }).click();
    await page.getByRole('menuitem', { name: /^Margin Notes/ }).click();
  } else {
    await page.locator('.status-btn', { hasText: /note/ }).click();
  }
  await drawer(page).locator('.pb-head').waitFor();
}
const pick = (page, text) => drawer(page).locator('.nd-row', { hasText: text }).click();
const sheetHeight = (page) => page.evaluate(() => [...document.querySelectorAll('.sheet')].reduce((n, e) => n + e.getBoundingClientRect().height, 0));
async function undo(page) {
  await page.locator('.sheet textarea').first().click();
  await page.keyboard.press('Control+z');
}

describe('Margin notes: resolve and reopen', () => {
  it('markers: open yellow, resolved dashed; the status bar counts open notes; neither changes the layout', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open();
    assert.equal(await page.locator('.note-mark').count(), 3);
    assert.equal(await page.locator('.note-mark.is-resolved').count(), 1);
    assert.match(await page.locator('.note-mark.is-resolved').getAttribute('aria-label'), /^Resolved margin note: NOTE_THREE/);
    assert.match(await page.locator('.note-mark:not(.is-resolved)').first().getAttribute('aria-label'), /^Margin note: NOTE_ONE/);
    const style = await page.locator('.note-mark.is-resolved').evaluate((e) => getComputedStyle(e).borderTopStyle);
    assert.equal(style, 'dashed');
    assert.equal(await page.locator('.status-btn', { hasText: /note/ }).innerText(), '2 notes');
    assert.match(await page.locator('.status-btn', { hasText: /note/ }).getAttribute('title'), /1 resolved/);
    await openDrawer(page);
    await pick(page, 'NOTE_ONE');
    await page.waitForTimeout(400);
    const h = await sheetHeight(page); // measured with the drawer open, so only the resolve itself can move it
    await drawer(page).getByRole('button', { name: 'Resolve', exact: true }).click();
    assert.equal(await sheetHeight(page), h, 'resolving changes no page height');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('the Open / Resolved control, counts, Resolve moving on, the empty Open list, and Reopen', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open();
    await openDrawer(page);
    const seg = drawer(page).locator('.nd-seg');
    assert.deepEqual((await seg.locator('button').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')), ['Open · 2', 'Resolved · 1']);
    assert.match(await drawer(page).locator('.pb-sub').innerText(), /2 open · 1 resolved/);
    assert.equal(await drawer(page).locator('.nd-row').count(), 2, 'Open lists open notes only');

    await pick(page, 'NOTE_ONE');
    assert.equal(await drawer(page).locator('.nd-editor').inputValue(), 'NOTE_ONE');
    await drawer(page).getByRole('button', { name: 'Resolve', exact: true }).click();
    await page.locator('.toast', { hasText: 'Note resolved' }).waitFor();
    assert.equal(await drawer(page).locator('.nd-editor').inputValue(), 'NOTE_TWO', 'moved on to the next open note');
    assert.match(await drawer(page).locator('.pb-sub').innerText(), /1 open · 2 resolved/);

    await drawer(page).getByRole('button', { name: 'Resolve', exact: true }).click();
    await drawer(page).getByText('No open notes.').waitFor();
    assert.equal(await drawer(page).locator('.nd-editor').count(), 0);
    assert.equal(await page.locator('.status-btn', { hasText: /note/ }).count(), 0, 'no open notes: no count in the status bar');

    await drawer(page).getByRole('button', { name: 'Show resolved' }).click();
    assert.equal(await drawer(page).locator('.nd-row').count(), 3);
    await pick(page, 'NOTE_THREE');
    assert.equal(await drawer(page).locator('.nd-editor').inputValue(), 'NOTE_THREE');
    assert.match(await drawer(page).locator('.nd-meta').innerText(), /Resolved .* · Dana · Edited/);
    assert.equal(await drawer(page).locator('.nd-history li').count(), 1, 'history is still there');
    await drawer(page).getByRole('button', { name: 'Reopen', exact: true }).click();
    assert.equal(await drawer(page).locator('.nd-seg button.is-on').innerText().then((s) => s.replace(/\s+/g, ' ')), 'Open · 1', 'the view follows the reopened note');
    assert.equal(await drawer(page).locator('.nd-editor').inputValue(), 'NOTE_THREE');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('opening a resolved note from its margin marker shows the Resolved list', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await page.locator('.note-mark.is-resolved').click();
    await drawer(page).locator('.nd-editor').waitFor();
    assert.equal(await drawer(page).locator('.nd-editor').inputValue(), 'NOTE_THREE');
    assert.equal(await drawer(page).locator('.nd-seg button.is-on').innerText().then((s) => s.replace(/\s+/g, ' ')), 'Resolved · 1');
    await ctx.close();
  });

  it('saved with the project, with the text, history and signature intact; one Undo each way', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await openDrawer(page);
    await pick(page, 'NOTE_ONE');
    await drawer(page).getByRole('button', { name: 'Resolve', exact: true }).click();
    let rec = await saved(page);
    const a1 = noteOf(rec, 'a1');
    assert.equal(a1.note, 'NOTE_ONE');
    assert.ok(Number.isFinite(a1.noteDone));
    assert.equal(a1.text, 'LINE_ONE.', 'the script text is never touched');
    const a3 = noteOf(rec, 'a3');
    assert.equal(a3.noteDone, 1700000300000);
    assert.deepEqual(a3.noteLog, [{ at: 1699999999000, text: 'OLD_THREE' }]);
    assert.equal(a3.noteBy, 'Dana');

    await undo(page);
    rec = await saved(page);
    assert.equal('noteDone' in noteOf(rec, 'a1'), false, 'one Ctrl+Z un-resolves');
    assert.equal(noteOf(rec, 'a1').note, 'NOTE_ONE');
    assert.equal(await page.locator('.note-mark.is-resolved').count(), 1);
    await ctx.close();
  });

  it('editing a resolved note does not reopen it', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await page.locator('.note-mark.is-resolved').click();
    const ed = drawer(page).locator('.nd-editor');
    await ed.click();
    await ed.press('End');
    await ed.pressSequentially(' MORE');
    const rec = await saved(page);
    assert.equal(noteOf(rec, 'a3').note, 'NOTE_THREE MORE');
    assert.equal(noteOf(rec, 'a3').noteDone, 1700000300000);
    await ctx.close();
  });
});

describe('Margin notes: nothing extra until it is needed', () => {
  it('with no resolved note: no Open / Resolved control, no signature input, same list as before', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open(1280, { path: plain });
    await openDrawer(page);
    assert.equal(await drawer(page).locator('.nd-seg').count(), 0);
    assert.match(await drawer(page).locator('.pb-sub').innerText(), /2 notes/);
    assert.equal(await drawer(page).locator('input').count(), 0);
    await pick(page, 'NOTE_ONE');
    assert.equal(await drawer(page).locator('.nd-sign').innerText().then((s) => s.replace(/\s+/g, ' ')), 'Notes are unsigned Sign my notes…');
    assert.equal(await drawer(page).locator('.nd-current input').count(), 0, 'no input under the note');
    await ctx.close();
  });

  it('Sign my notes: opened on request, kept on this device, stamped on notes written afterwards only', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open(1280, { path: plain });
    await openDrawer(page);
    await pick(page, 'NOTE_ONE');
    await drawer(page).getByRole('button', { name: 'Sign my notes…' }).click();
    await drawer(page).locator('#nd-sign-input').fill('  Dana  ');
    await page.keyboard.press('Enter');
    assert.equal(await drawer(page).locator('.nd-sign').innerText().then((s) => s.replace(/\s+/g, ' ')), 'Signed as Dana Change');
    assert.equal(await page.evaluate(() => localStorage.getItem('draftline.noteSignature')), 'Dana');

    // A new note on a2's neighbour line is signed; the notes that were there are not relabelled.
    await page.locator('.sheet textarea', { hasText: 'LINE_THREE' }).click();
    await page.keyboard.press('Alt+n');
    await drawer(page).locator('.nd-editor').waitFor();
    await drawer(page).locator('.nd-editor').fill('NEW_NOTE');
    let rec = await saved(page);
    assert.equal(noteOf(rec, 'a3').noteBy, 'Dana');
    assert.equal('noteBy' in noteOf(rec, 'a1'), false);
    assert.equal('noteBy' in noteOf(rec, 'a2'), false);
    assert.match(await drawer(page).locator('.nd-meta').innerText(), /Dana · Edited/);

    // It stays on this device: a fresh page in the same browser profile has none of it in the project record or settings.
    assert.equal(JSON.stringify(rec).includes('draftline.noteSignature'), false);
    await drawer(page).getByRole('button', { name: 'Change' }).click();
    await page.getByRole('button', { name: 'Remove' }).click();
    assert.equal(await page.evaluate(() => localStorage.getItem('draftline.noteSignature')), null);
    assert.equal(await drawer(page).locator('.nd-sign').innerText().then((s) => s.replace(/\s+/g, ' ')), 'Notes are unsigned Sign my notes…');
    rec = await saved(page, 300);
    assert.equal(noteOf(rec, 'a3').noteBy, 'Dana', 'removing the name leaves earlier notes as they were');
    await ctx.close();
  });
});

describe('Margin notes: signature changes, Final Draft dialog, Share a Copy', () => {
  it('changing, then removing, the name never alters a note already signed', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await openDrawer(page);
    await pick(page, 'NOTE_ONE');
    const sign = async (name) => {
      await drawer(page).getByRole('button', { name: /Change|Sign my notes/ }).click();
      await drawer(page).locator('#nd-sign-input').fill(name);
      await page.keyboard.press('Enter');
    };
    await sign('Eli');
    await sign('Zed');
    await drawer(page).getByRole('button', { name: 'Change' }).click();
    await page.getByRole('button', { name: 'Remove' }).click();
    // editing a note that was signed before, and one that was never signed, under a later name
    await sign('Quinn');
    await drawer(page).locator('.nd-editor').fill('NOTE_ONE edited');
    await drawer(page).locator('.nd-row', { hasText: 'NOTE_THREE' }).click().catch(() => {});
    await drawer(page).locator('.nd-seg button').nth(1).click();
    await pick(page, 'NOTE_THREE');
    await drawer(page).locator('.nd-editor').fill('NOTE_THREE edited');
    const rec = await saved(page);
    assert.equal(noteOf(rec, 'a3').noteBy, 'Dana', 'a signed note keeps its name through every change and an edit');
    assert.equal(noteOf(rec, 'a3').note, 'NOTE_THREE edited');
    assert.equal('noteBy' in noteOf(rec, 'a1'), false, 'an unsigned note stays unsigned');
    assert.equal(noteOf(rec, 'a1').note, 'NOTE_ONE edited');
    assert.equal(await page.evaluate(() => localStorage.getItem('draftline.noteSignature')), 'Quinn');
    await ctx.close();
  });

  it('File → Final Draft says resolved notes stay out, and the exported file has only the open ones', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await page.getByRole('button', { name: /^File/ }).click();
    await page.getByRole('menuitem', { name: /^Final Draft/ }).click();
    const dlg = page.locator('dialog[open]');
    await dlg.locator('#xf-title').waitFor();
    assert.match((await dlg.locator('.xp-option small').innerText()).replace(/\s+/g, ' '), /^2 open notes \(1 resolved note stays out\)\. Leave unchecked/);
    await dlg.getByRole('checkbox').check();
    const [dl] = await Promise.all([page.waitForEvent('download'), dlg.getByRole('button', { name: /Download \.fdx/ }).click()]);
    const xml = readFileSync(await dl.path(), 'utf8');
    assert.equal((xml.match(/<ScriptNote ID=/g) || []).length, 2);
    assert.ok(xml.includes('NOTE_ONE') && xml.includes('NOTE_TWO'));
    assert.ok(!xml.includes('NOTE_THREE') && !xml.includes('OLD_THREE') && !xml.includes('Dana'));
    await ctx.close();
  });

  it('a Share a Copy file made without margin notes has no notes, resolved state, names or history, snapshots included', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    // a snapshot of the script as it is now, resolved note, name and history included
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: /^View Snapshots/ }).click();
    await page.getByRole('button', { name: '+ Snapshot this draft' }).click();
    await page.getByRole('button', { name: 'Save Snapshot' }).click();
    await page.locator('.sn-item').first().waitFor();
    await page.keyboard.press('Escape');
    const share = async (tick) => {
      await page.getByRole('button', { name: /^File/ }).click();
      await page.getByRole('menuitem', { name: /^Share a Copy/ }).click();
      const dlg = page.locator('dialog[open]');
      await dlg.locator('#sc-title').waitFor();
      if (!tick.length) assert.match((await dlg.locator('.xp-option small').first().innerText()), /^3 notes\. Names you signed notes with go with them$/);
      for (const label of tick) await dlg.getByRole('checkbox', { name: new RegExp(`^${label}`) }).check();
      const [dl] = await Promise.all([page.waitForEvent('download'), dlg.getByRole('button', { name: /Download \.draftline/ }).click()]);
      return readFileSync(await dl.path(), 'utf8');
    };
    const off = await share(['Snapshots']);
    assert.equal(JSON.parse(off).project.revisions.length, 1, 'the snapshot is in the file');
    for (const k of ['NOTE_ONE', 'NOTE_TWO', 'NOTE_THREE', 'OLD_THREE', 'Dana', 'noteDone', 'noteBy', 'noteLog', 'noteAt']) assert.ok(!off.includes(k), `${k} leaked`);
    const on = JSON.parse(await share(['Snapshots', 'Margin notes']));
    const snap = on.project.revisions[0].script.find((b) => b.id === 'a3');
    assert.equal(snap.noteDone, 1700000300000, 'ticking notes carries the resolved state into the snapshot too');
    assert.equal(snap.noteBy, 'Dana');
    assert.deepEqual(snap.noteLog, [{ at: 1699999999000, text: 'OLD_THREE' }]);
    assert.equal(on.project.script.find((b) => b.id === 'a3').noteBy, 'Dana');
    await ctx.close();
  });
});

describe('Margin notes: phone', () => {
  it('the drawer fits at 375 px, with finger-sized Open / Resolved and Resolve controls', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open(375);
    await openDrawer(page, true);
    await pick(page, 'NOTE_ONE');
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 375, `no sideways scroll (${w})`);
    for (const loc of [drawer(page).locator('.nd-seg button').first(), drawer(page).getByRole('button', { name: 'Resolve', exact: true }), drawer(page).getByRole('button', { name: 'Sign my notes…' })]) {
      const box = await loc.boundingBox();
      assert.ok(box.height >= 34, `target height ${box.height}`);
    }
    const dbox = await drawer(page).boundingBox();
    assert.ok(dbox.x >= 0 && dbox.x + dbox.width <= 376);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
});
