// Phase 5 in a real browser: File → Share a Copy.
//   · File → Share a Copy… opens a dialog with the wording, five options, all off, nothing remembered
//   · the keyboard works (Tab through the options, Space ticks, Esc closes and the focus goes back)
//   · it fits a 320 px phone, in both themes
//   · the downloaded file has none of the margin notes, snapshots, Bible, Board or Plan it wasn't asked for
//   · a copy with a choice ticked has exactly that choice
//   · the .draftline opens in a clean profile as a new project, and Backup Project is still complete
//
// `npm run test:browser` (DL_CHROMIUM=<path> to use another Chromium).
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startTestServer } from './server.js';
import { serializeBackup } from '../../src/lib/backup.js';
import { createRevision } from '../../src/lib/revisions.js';
import { toRecord } from '../../src/lib/projectStorage.js';

let server; let browser; let url; let skip = false; let file;

before(async () => {
  const blocks = [
    { id: 's1', type: 'scene', text: 'INT. KITCHEN - DAY', note: 'MARK_NOTE kitchen', noteAt: 5, noteLog: [{ at: 1, text: 'MARK_NOTELOG' }] },
    { id: 'a1', type: 'action', text: 'She waits by the window.' },
    { id: 'c1', type: 'character', text: 'ANA' },
    { id: 'd1', type: 'dialogue', text: 'Hello.' },
  ];
  const doc = {
    blocks,
    meta: { title: 'Share Fixture', author: 'Eric' },
    beats: [{ id: 'k1', title: 'MARK_BOARD card', synopsis: 'x', act: 0, sceneId: 's1' }],
    characters: [{ id: 'ch1', name: 'MARK_BIBLE Ana' }],
    storyNotes: undefined,
    storyDna: undefined,
    production: { version: 1, scenes: { s1: { extras: [], props: ['MARK_PROD prop'], wardrobe: [], vehicles: [], notes: '' } } },
    pages: 1,
  };
  const snap = createRevision({ ...doc, blocks: [{ ...blocks[0], text: 'INT. OLD - DAY MARK_SNAP' }, blocks[1]] }, { label: 'MARK_SNAP label', pages: 1 });
  const rec = toRecord({ ...doc, id: 'fixture-original', revisions: [snap] });
  file = join(mkdtempSync(join(tmpdir(), 'dl-share-')), 'Share-Fixture.draftline');
  writeFileSync(file, serializeBackup(rec, { appVersion: 'test' }));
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

async function open(width = 1280, scheme = 'light', path = file) {
  const mobile = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, hasTouch: mobile, isMobile: mobile, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(path);
  await page.locator('.sheet textarea', { hasText: 'She waits' }).first().waitFor();
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
async function openShare(page) {
  const more = page.getByRole('button', { name: /^File/ });
  await more.click();
  await page.getByRole('menuitem', { name: /^Share a Copy/ }).click();
  await page.locator('dialog[open] #sc-title').waitFor();
}
async function download(page, click) {
  const [dl] = await Promise.all([page.waitForEvent('download'), click()]);
  return { name: dl.suggestedFilename(), text: readFileSync(await dl.path(), 'utf8') };
}
const shareDownload = (page, tick = []) => download(page, async () => {
  for (const label of tick) await page.getByRole('checkbox', { name: new RegExp(`^${label}`) }).check();
  await page.getByRole('button', { name: /Download \.draftline/ }).click();
});

describe('Share a Copy dialog', () => {
  it('wording, five options all off, nothing remembered', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open();
    await openShare(page);
    const dlg = page.locator('dialog[open]');
    assert.equal(await dlg.locator('.sc-intro').innerText(), 'Your screenplay, title page and formatting are always included. Choose what else to share. Your original project stays unchanged.');
    const labels = await dlg.locator('.xp-option b').allTextContents();
    assert.deepEqual(labels, ['Margin notes', 'Snapshots and earlier drafts', 'Story Bible and characters', 'Scene Board', 'Production planning and budget']);
    assert.equal(await dlg.locator('input:checked').count(), 0, 'nothing is ticked to begin with');
    assert.match(await dlg.locator('.xp-option small').first().innerText(), /^1 note$/);
    await dlg.getByRole('checkbox', { name: /^Margin notes/ }).check();
    await page.keyboard.press('Escape');
    await page.locator('dialog[open]').waitFor({ state: 'detached' });
    await openShare(page);
    assert.equal(await page.locator('dialog[open] input:checked').count(), 0, 'a choice from the last time is not remembered');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('keyboard: Tab reaches each option, Space ticks, Esc closes and the focus is not lost', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await openShare(page);
    const first = page.getByRole('checkbox', { name: /^Margin notes/ });
    await first.focus();
    await page.keyboard.press('Space');
    assert.equal(await first.isChecked(), true);
    for (let i = 0; i < 4; i += 1) await page.keyboard.press('Tab');
    assert.match(await page.evaluate(() => document.activeElement.closest('label')?.innerText || ''), /^Production planning/);
    await page.keyboard.press('Escape');
    await page.locator('dialog[open]').waitFor({ state: 'detached' });
    assert.notEqual(await page.evaluate(() => document.activeElement?.tagName), 'BODY', 'the focus is back in the page, not lost');
    await ctx.close();
  });

  for (const scheme of ['light', 'dark']) {
    it(`fits a 320 px phone with gaps between cards (${scheme})`, async (t) => {
      if (skip) return t.skip(skip);
      const { ctx, page } = await open(320, scheme);
      await page.getByRole('button', { name: /more|menu|⋮/i }).first().click().catch(() => {});
      await page.keyboard.press('Escape');
      await page.evaluate(() => document.querySelector('.menu-pop') && document.activeElement?.blur());
      // phones reach File through the ⋮ menu or the File button, whichever the layout shows
      const fileBtn = page.getByRole('button', { name: /^File/ });
      if (await fileBtn.count() && await fileBtn.first().isVisible()) await openShare(page);
      else {
        await page.locator('.topbar [aria-label*="ore"], [aria-haspopup=menu]').last().click();
        await page.getByRole('menuitem', { name: /^File/ }).click().catch(() => {});
        await page.getByRole('menuitem', { name: /^Share a Copy/ }).click();
        await page.locator('dialog[open] #sc-title').waitFor();
      }
      const m = await page.evaluate(() => {
        const d = document.querySelector('dialog[open]').getBoundingClientRect();
        const cards = [...document.querySelectorAll('dialog[open] .xp-option')].map((c) => c.getBoundingClientRect());
        const title = document.querySelector('dialog[open] .xp-title').getBoundingClientRect();
        const intro = document.querySelector('dialog[open] .sc-intro').getBoundingClientRect();
        const text = document.querySelector('dialog[open] .sc-intro');
        return {
          fits: d.left >= 0 && d.right <= innerWidth && d.bottom <= innerHeight,
          gaps: cards.slice(1).map((c, i) => c.top - cards[i].bottom),
          introLeft: parseFloat(getComputedStyle(text).paddingLeft) + intro.left - title.left - parseFloat(getComputedStyle(document.querySelector('dialog[open] .xp-title')).paddingLeft),
          cardLeft: cards[0].left - d.left,
          titleTextLeft: parseFloat(getComputedStyle(document.querySelector('dialog[open] .xp-title')).paddingLeft),
          noScroll: document.documentElement.scrollWidth <= innerWidth,
        };
      });
      assert.equal(m.fits, true, 'the dialog is fully on screen');
      assert.ok(m.gaps.every((g) => g >= 6), `gaps between cards: ${m.gaps}`);
      assert.equal(m.introLeft, 0, 'the intro lines up with the title');
      assert.equal(m.cardLeft - 1, m.titleTextLeft, 'the cards line up with the title');
      assert.equal(m.noScroll, true);
      await ctx.close();
    });
  }
});

describe('Share a Copy file', () => {
  it('with nothing ticked: no notes, snapshots, Bible, Board or Plan, and no original id', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await openShare(page);
    const { name, text } = await shareDownload(page);
    assert.equal(name, 'Share-Fixture-shared-copy.draftline');
    for (const m of ['MARK_NOTE', 'MARK_NOTELOG', 'MARK_SNAP', 'MARK_BIBLE', 'MARK_BOARD', 'MARK_PROD', 'fixture-original']) {
      assert.ok(!text.includes(m), `${m} must not be in the copy`);
    }
    const data = JSON.parse(text);
    assert.equal(data.sharedFrom.app.startsWith('DraftLine'), true);
    assert.ok(text.includes('She waits by the window.'));
    await ctx.close();
  });

  it('snapshots ticked, margin notes not: the snapshots carry no notes', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await openShare(page);
    const { text } = await shareDownload(page, ['Snapshots']);
    assert.ok(text.includes('MARK_SNAP label'));
    assert.ok(!text.includes('MARK_NOTE') && !text.includes('MARK_BIBLE') && !text.includes('MARK_BOARD') && !text.includes('MARK_PROD'));
    await ctx.close();
  });

  it('everything ticked brings everything; a copy opens in a clean profile as a new project; Backup is still complete', async (t) => {
    if (skip) return t.skip(skip);
    const first = await open();
    await openShare(first.page);
    const all = await shareDownload(first.page, ['Margin notes', 'Snapshots', 'Story Bible', 'Scene Board', 'Production']);
    for (const m of ['MARK_NOTE', 'MARK_NOTELOG', 'MARK_SNAP', 'MARK_BIBLE', 'MARK_BOARD', 'MARK_PROD']) assert.ok(all.text.includes(m), `${m} should be in it`);
    // Backup Project still writes the full original, and its id
    await first.page.getByRole('button', { name: /^File/ }).click();
    const backup = await download(first.page, () => first.page.getByRole('menuitem', { name: /^Backup Project/ }).click());
    assert.ok(backup.text.includes('fixture-original') || backup.text.includes('MARK_NOTE'));
    assert.ok(['MARK_NOTE', 'MARK_SNAP', 'MARK_BIBLE', 'MARK_BOARD', 'MARK_PROD'].every((m) => backup.text.includes(m)));
    assert.ok(!backup.text.includes('sharedFrom'));
    await first.ctx.close();

    const sharedPath = join(mkdtempSync(join(tmpdir(), 'dl-shared-')), 'copy.draftline');
    writeFileSync(sharedPath, all.text);
    const clean = await open(1280, 'light', sharedPath);
    assert.ok(await clean.page.locator('.sheet textarea', { hasText: 'She waits' }).count() > 0);
    assert.deepEqual(clean.errors, []);
    await clean.ctx.close();
  });
});

describe('Share a Copy offline', () => {
  it('with the network cut: export a copy, then open it again as a second project', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open();
    await ctx.setOffline(true);
    const requests = [];
    page.on('request', (r) => { if (!r.url().startsWith('data:') && !r.url().startsWith('blob:')) requests.push(r.url()); });
    await openShare(page);
    const { text } = await shareDownload(page, ['Story Bible']);
    assert.ok(text.includes('MARK_BIBLE') && !text.includes('MARK_NOTE') && !text.includes('MARK_PROD'));
    assert.deepEqual(requests, [], 'exporting makes no network request');
    const copyPath = join(mkdtempSync(join(tmpdir(), 'dl-offline-')), 'copy.draftline');
    writeFileSync(copyPath, text);
    await page.locator('input[type=file]').first().setInputFiles(copyPath);
    await page.waitForTimeout(1200);
    assert.ok(await page.locator('.sheet textarea', { hasText: 'She waits' }).count() > 0, 'the copy opens offline');
    // the original is still in the library beside the copy: two projects now
    const ids = await page.evaluate(() => new Promise((resolve) => {
      const open = indexedDB.open('draftline_db');
      open.onsuccess = () => {
        const all = open.result.transaction('projects').objectStore('projects').getAll();
        all.onsuccess = () => resolve(all.result.filter((r) => r.title === 'Share Fixture').map((r) => ({ id: r.id, notes: r.script.some((b) => b.note) })));
      };
    }));
    assert.equal(ids.length, 2, 'original and copy');
    assert.equal(ids.filter((r) => r.id === 'fixture-original').length, 1, 'the original keeps its id');
    assert.equal(ids.filter((r) => r.notes).length, 1, 'only the original has its margin note');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
});

describe('Share a Copy leaves Backup alone', () => {
  it('no backup history or reminder state changes, and a Backup Project afterwards still records itself', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    const backupState = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => /backup/i.test(k)).map((k) => [k, localStorage.getItem(k)])));
    const before = await backupState();
    await openShare(page);
    await shareDownload(page, ['Margin notes', 'Snapshots']);
    assert.deepEqual(await backupState(), before, 'sharing is not a backup');
    await page.getByRole('button', { name: /^File/ }).click();
    await download(page, () => page.getByRole('menuitem', { name: /^Backup Project/ }).click());
    assert.notDeepEqual(await backupState(), before, 'Backup Project still records the backup');
    await ctx.close();
  });
});
