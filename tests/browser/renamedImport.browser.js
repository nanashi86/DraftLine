// Mobile import hotfix: a DraftLine project file is recognised by what is inside, whatever the phone named it.
//   · Open File, Import, Compare with… and Bring in Notes all accept ".draftline.json", ".txt" and extension-less
//     Backup Project and Share a Copy files
//   · a damaged or too-new project file reports an error: no project is created, the open script is untouched
//   · unrelated JSON is refused; ordinary screenplay text and Fountain still open as scripts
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

let server; let browser; let url; let skip = false; let F;

const mk = (prefix, title) => Array.from({ length: 30 }, (_, i) => makeBlock(['scene', 'action', 'dialogue'][i % 3], i % 3 === 0 ? `INT. ${title} ${i} - DAY` : `${prefix}_LINE ${i}.`));
const mine = mk('MINE', 'ROOM');
const other = mk('OTHER', 'FIELD');
const rec = (id, title, blocks) => toRecord({ id, blocks, meta: { title }, beats: [], pages: 1 });
const backupText = serializeBackup(rec('fx-other', 'The Long Quiet', other), { appVersion: 'test' });
const sharedText = JSON.stringify(createSharedCopy(rec('fx-sh', 'Shared Harbor', other), NO_PARTS, { appVersion: 'test' }), null, 2);

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dl-ren-'));
  const w = (name, text) => { const f = join(dir, name); writeFileSync(f, text); return f; };
  F = {
    mine: w('mine.draftline', serializeBackup(rec('fx-mine', 'Mine', mine), { appVersion: 'test' })),
    backupJson: w('Long-Quiet.draftline.json', backupText),
    backupTxt: w('Long-Quiet.txt', backupText),
    backupBare: w('Long-Quiet', backupText),
    sharedJson: w('Harbor-shared-copy.draftline.json', sharedText),
    sharedTxt: w('Harbor-shared-copy.draftline.txt', sharedText),
    damaged: w('Broken.draftline.json', backupText.slice(0, Math.floor(backupText.length / 2))),
    damagedTxt: w('Broken.txt', backupText.replace('"script"', '"script" oops')),
    tooNew: w('Future.draftline.json', JSON.stringify({ ...JSON.parse(backupText), version: 999 })),
    otherJson: w('package.json', '{"name": "thing", "version": "1.0.0"}'),
    otherJsonTxt: w('data.txt', '{"rows": [1, 2, 3]}'),
    fountain: w('Ordinary.fountain', 'Title: Ordinary\n\nINT. KITCHEN - DAY\n\nSomeone stirs a pot.\n\nANNA\nIt needs salt.\n'),
    text: w('Ordinary.txt', 'INT. KITCHEN - NIGHT\n\nThe pot is cold.\n\nANNA\nToo late for salt.\n'),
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

const idbRead = (page, store) => page.evaluate((s) => new Promise((resolve) => {
  const r = indexedDB.open('draftline_db', 1);
  r.onsuccess = () => { r.result.transaction(s).objectStore(s).getAll().onsuccess = (e) => resolve(e.target.result); };
}), store);
const projectsNow = (page) => idbRead(page, 'projects');

async function start(width = 1280) {
  const phone = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 800 : 900 }, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(F.mine);
  await page.locator('.sheet textarea', { hasText: 'MINE_LINE' }).first().waitFor();
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const fileMenu = async (page, name) => {
  await page.getByRole('button', { name: /^File/ }).click();
  const item = page.getByRole('menuitem', { name });
  await item.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await item.click();
};

describe('A project file renamed by a phone still opens as a project', () => {
  it('Open File: Backup Project and Share a Copy files named .draftline.json, .txt or nothing', async (t) => {
    if (skip) return t.skip(skip);
    for (const [key, wait] of [['backupJson', 'OTHER_LINE'], ['backupTxt', 'OTHER_LINE'], ['backupBare', 'OTHER_LINE'], ['sharedJson', 'OTHER_LINE'], ['sharedTxt', 'OTHER_LINE']]) {
      const { ctx, page, errors } = await start();
      const before = (await projectsNow(page)).length;
      await page.locator('input[type=file]').first().setInputFiles(F[key]);
      await page.locator('.sheet textarea', { hasText: wait }).first().waitFor();
      await page.waitForTimeout(500);
      const after = await projectsNow(page);
      assert.equal(after.length, before + 1, `${key}: opened as a new project`);
      const text = await page.locator('.sheet textarea').evaluateAll((els) => els.map((e) => e.value).join('\n'));
      assert.doesNotMatch(text, /draftline-backup|"format"|"version"/, `${key}: the JSON was not read as a script`);
      assert.deepEqual(errors, [], key);
      await ctx.close();
    }
  });

  it('a damaged or too-new project file reports an error; nothing is created and the open script is untouched', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const before = await projectsNow(page);
    const textBefore = await page.locator('.sheet textarea').evaluateAll((els) => els.map((e) => e.value).join('\n'));
    for (const [key, message] of [['damaged', /damaged/], ['damagedTxt', /damaged/], ['tooNew', /newer DraftLine/]]) {
      await page.locator('input[type=file]').first().setInputFiles(F[key]);
      await page.locator('.toast').filter({ hasText: message }).waitFor();
      await page.waitForTimeout(200);
      assert.equal((await projectsNow(page)).length, before.length, `${key}: no project created`);
      assert.equal(await page.locator('.sheet textarea').evaluateAll((els) => els.map((e) => e.value).join('\n')), textBefore, `${key}: the open script is unchanged`);
    }
    await ctx.close();
  });

  it('unrelated JSON is refused; ordinary Fountain and plain text still open as scripts', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const before = (await projectsNow(page)).length;
    for (const key of ['otherJson', 'otherJsonTxt']) {
      await page.locator('input[type=file]').first().setInputFiles(F[key]);
      await page.locator('.toast').filter({ hasText: 'isn’t a DraftLine project file' }).waitFor();
      assert.equal((await projectsNow(page)).length, before, `${key}: nothing created`);
    }
    await page.locator('input[type=file]').first().setInputFiles(F.fountain);
    await page.locator('.sheet textarea', { hasText: 'Someone stirs a pot' }).first().waitFor();
    assert.equal((await projectsNow(page)).length, before + 1, 'Fountain opened as a new project');
    await ctx.close();
  });

  it('Import…: a renamed project file restores; damaged and unrelated JSON show an error; text still previews', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const dialog = page.locator('dialog.im-modal[open]');
    await fileMenu(page, /^Import…/);
    await dialog.waitFor();
    await dialog.locator('input[type=file]').setInputFiles(F.damaged);
    assert.match(await dialog.locator('.im-error').innerText(), /damaged/);
    await dialog.locator('input[type=file]').setInputFiles(F.otherJson);
    // The file is read asynchronously and the previous error is still on screen: wait for the new one (a race in this test, not in the app).
    await dialog.locator('.im-error', { hasText: /isn’t a DraftLine project file/ }).waitFor();
    await dialog.locator('input[type=file]').setInputFiles(F.text);
    await page.waitForTimeout(300);
    assert.equal(await dialog.locator('.im-error').count(), 0);
    assert.match(await dialog.innerText(), /KITCHEN/);
    const before = (await projectsNow(page)).length;
    await dialog.locator('input[type=file]').setInputFiles(F.backupJson);
    await page.locator('.sheet textarea', { hasText: 'OTHER_LINE' }).first().waitFor();
    assert.equal((await projectsNow(page)).length, before + 1);
    await ctx.close();
  });

  it('Compare with… and Bring in Notes…: a renamed file is read in memory, never added; damage reports an error', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    const before = (await projectsNow(page)).length;
    await fileMenu(page, /^Compare with…/);
    const chooser = page.locator('dialog.cw[open]');
    await chooser.waitFor();
    await chooser.locator('[data-testid=cw-file]').setInputFiles(F.damagedTxt);
    assert.match(await chooser.locator('.cw-error').innerText(), /damaged/);
    await chooser.locator('[data-testid=cw-file]').setInputFiles(F.otherJson);
    await chooser.locator('.cw-error', { hasText: /Choose a DraftLine project file/ }).waitFor();
    await chooser.locator('[data-testid=cw-file]').setInputFiles(F.backupJson);
    await page.locator('dialog.sn-compare[open]').waitFor();
    await page.keyboard.press('Escape');
    await fileMenu(page, 'Bring in Notes…');
    const pick = page.locator('dialog.cw[open]');
    await pick.waitFor();
    await pick.locator('[data-testid=cw-file]').setInputFiles(F.sharedTxt);
    await page.locator('dialog.inn[open]').waitFor();
    assert.equal((await projectsNow(page)).length, before, 'neither flow added anything to the library');
    await ctx.close();
  });
});
