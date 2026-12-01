// Phase 7C in a real browser: bringing a reviewer's margin notes back from a returned copy.
//   · File → Bring in Notes… chooses a returned copy (a file is read in memory, never added to the library)
//   · the review lists what is ready, what changed and what can't be placed; nothing is written until Add
//   · notes land beside the writer's own, which are untouched; the script's text is untouched
//   · bringing in the same file again adds nothing; Ctrl+Z undoes an import in one step
//   · Margin Notes shows them under "From reviewers"; Resolve, Reopen and Remove work; the margin marker shows
//   · a phone: the dialogs fit and the targets are finger-sized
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
import { makeBlock } from '../../src/lib/screenplay.js';

let server; let browser; let url; let skip = false; let files;

const base = Array.from({ length: 42 }, (_, i) => makeBlock(['scene', 'action', 'dialogue'][i % 3], i % 3 === 0 ? `INT. ROOM ${i} - DAY` : `HARBOR_LINE ${i}.`));
// The writer's script has a note of their own on line 1.
const mineBlocks = base.map((b, i) => (i === 1 ? { ...b, note: 'WRITER_OWN note', noteAt: 1700000000000 } : { ...b }));
const rev = (b, text, by, at, extra = {}) => ({ ...b, note: text, noteAt: at, ...(by ? { noteBy: by } : {}), ...extra });
const returnedBlocks = [
  ...base.map((b, i) => {
    if (i === 1) return rev(b, 'DANA_NOTE one', 'Dana', 1700000100000, { noteLog: [{ at: 1700000050000, text: 'DANA_EARLIER' }] });
    if (i === 2) return rev(b, 'SAM_NOTE two', 'Sam', 1700000200000);
    if (i === 4) return rev(b, 'UNSIGNED_NOTE', '', 1700000300000);
    if (i === 7) return { ...rev(b, 'CHANGED_NOTE', 'Dana', 1700000400000), text: `${b.text} THEIR_REWRITE` };
    return { ...b };
  }),
  { id: 'bgone0001', type: 'action', text: 'GONE_LINE', note: 'LOST_NOTE', noteAt: 1700000500000, noteBy: 'Dana' },
];
// A returned copy with a lot of feedback (30 notes), and a script that already holds every combination of notes.
const manyReturned = base.map((b, i) => (i % 3 === 0 ? { ...b } : rev(b, `LONG_NOTE ${i}: ${'a fairly long reviewer remark '.repeat(4)}`, i % 2 ? 'Dana' : 'Sam', 1700000000000 + i)));
const fbEntry = (key, by, text, extra = {}) => ({ key, by, at: 1700000000000, text, ...extra });
const comboBlocks = base.map((b, i) => {
  if (i === 1) return { ...b, note: 'OWN_OPEN', noteAt: 1, reviewNotes: [fbEntry('k1', 'Dana', 'DANA_OPEN'), fbEntry('k2', 'Sam', 'SAM_OPEN')] };
  if (i === 2) return { ...b, reviewNotes: [fbEntry('k3', 'Dana', 'ONLY_RESOLVED', { done: 1700000001000 })] };
  if (i === 4) return { ...b, note: 'OWN_RESOLVED', noteAt: 1, noteDone: 2, reviewNotes: [fbEntry('k4', 'Sam', 'FB_OPEN_OWN_DONE')] };
  return { ...b };
});
const rec = (id, title, blocks) => toRecord({ id, blocks, meta: { title }, beats: [], pages: 2 });

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dl-rfb-'));
  const w = (name, text) => { const f = join(dir, name); writeFileSync(f, text); return f; };
  files = {
    mine: w('Harbor-Light.draftline', serializeBackup(rec('fx-mine', 'Harbor Light', mineBlocks), { appVersion: 'test' })),
    many: w('Harbor-Light-many.draftline', serializeBackup(rec('fx-many', 'Harbor Light', manyReturned), { appVersion: 'test' })),
    combo: w('Harbor-Light-combo.draftline', serializeBackup(rec('fx-combo', 'Harbor Light', comboBlocks), { appVersion: 'test' })),
    returned: w('Harbor-Light-returned.draftline', serializeBackup(rec('fx-ret', 'Harbor Light (Dana)', returnedBlocks), { appVersion: 'test' })),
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
const libraryCount = (page) => page.evaluate(() => new Promise((resolve) => {
  const r = indexedDB.open('draftline_db', 1);
  r.onsuccess = () => { r.result.transaction('projects').objectStore('projects').count().onsuccess = (e) => resolve(e.target.result); };
}));

async function start(width = 1280, scheme = 'light', first = files.mine) {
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
const fileMenu = async (page, name, phone = false) => {
  if (phone) await page.getByRole('button', { name: /^More/ }).click();
  else await page.getByRole('button', { name: /^File/ }).click();
  const item = page.getByRole('menuitem', { name });
  await item.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await item.click();
};
const chooser = (page) => page.locator('dialog.cw[open]');
const review = (page) => page.locator('dialog.inn[open]');
// A first save fills in empty defaults ([] for none); only real content must match.
const empty = (v) => (v === undefined || v === null || (Array.isArray(v) && !v.length) ? null : v);
const scriptText = (rec) => JSON.stringify(rec.script.map(({ id, type, text, marks }) => [id, type, text, marks]));

async function reachReview(page) {
  await fileMenu(page, 'Bring in Notes…');
  await chooser(page).waitFor();
  await page.locator('[data-testid=cw-file]').setInputFiles(files.returned);
  await review(page).waitFor();
}

describe('Bring in Notes', () => {
  it('reviews first, then adds beside your own notes without touching the script', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await start();
    const before = await activeRecord(page);
    const libBefore = await libraryCount(page);
    await fileMenu(page, 'Bring in Notes…');
    const c = chooser(page);
    await c.waitFor();
    assert.match(await c.innerText(), /Bring in notes from…/);
    assert.equal(await c.getByText('Your snapshots…').count(), 0, 'no snapshots in this chooser');
    await page.locator('[data-testid=cw-file]').setInputFiles(files.returned);
    const d = review(page);
    await d.waitFor();
    const text = await d.innerText();
    assert.match(text, /Bring in notes from “Harbor Light \(Dana\)”/);
    assert.match(text, /5 notes in this copy, from Dana, Sam and an unsigned reviewer\. 3 ready to add, 1 on a line that changed, 1 can’t be placed/);
    assert.match(text, /READY TO ADD · 3/i);
    assert.match(text, /THE LINE CHANGED · 1/i);
    assert.match(text, /NOT ADDED · 1/i);
    assert.match(text, /DANA_NOTE one/);
    assert.match(text, /LOST_NOTE/);
    assert.match(text, /isn’t in your script/);
    assert.doesNotMatch(text, /bgone0001|\bb[a-z0-9]{8,}\b/, 'no element ids shown');
    // Nothing yet: the script and notes are as they were.
    assert.equal(await d.getByRole('checkbox', { checked: true }).count(), 3, 'the ready ones are ticked, the changed one is not');
    assert.equal(await d.getByRole('checkbox').count(), 4);
    await d.getByRole('button', { name: 'Add 3 notes' }).click();
    const done = review(page);
    assert.match(await done.innerText(), /Added 3 notes/);
    assert.match(await done.innerText(), /NEEDS A LOOK · 2/i);
    assert.match(await done.innerText(), /You can undo this in one step/);
    assert.doesNotMatch(await done.innerText(), /Ctrl/, 'platform-neutral wording');
    assert.equal(await done.getByRole('button', { name: 'Copy this list' }).count(), 1);
    await done.getByRole('button', { name: 'Done' }).click();
    await page.waitForTimeout(900);
    const after = await activeRecord(page);
    assert.equal(scriptText(after), scriptText(before), 'script text, formatting and order untouched');
    assert.equal(after.script[1].note, 'WRITER_OWN note');
    assert.equal(after.script[1].noteAt, 1700000000000);
    assert.equal(after.script[1].reviewNotes.length, 1);
    assert.equal(after.script[1].reviewNotes[0].by, 'Dana');
    assert.equal(after.script[1].reviewNotes[0].at, 1700000100000);
    assert.deepEqual(after.script[1].reviewNotes[0].log, [{ at: 1700000050000, text: 'DANA_EARLIER' }]);
    assert.equal(after.script[2].reviewNotes[0].by, 'Sam');
    assert.equal(after.script[4].reviewNotes[0].by, '');
    assert.equal(after.script[7].reviewNotes, undefined, 'the changed line was not ticked, so nothing was added');
    for (const k of ['beats', 'characters', 'revisions', 'production', 'storyNotes', 'storyDna', 'title', 'author']) assert.deepEqual(empty(after[k]), empty(before[k]), `${k} untouched`);
    assert.equal(await libraryCount(page), libBefore, 'the returned file was not added to the library');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('shows them under From reviewers; Resolve, Reopen and Remove; the margin marker follows', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await start();
    await reachReview(page);
    await review(page).getByRole('button', { name: 'Add 3 notes' }).click();
    await review(page).getByRole('button', { name: 'Open Margin Notes' }).click();
    const drawer = page.locator('aside[aria-label="Margin Notes"].is-open');
    await drawer.waitFor();
    const sec = drawer.locator('section[aria-label="Notes from reviewers"]');
    assert.match(await sec.innerText(), /FROM REVIEWERS · 3/i);
    assert.match(await sec.innerText(), /Dana/);
    assert.match(await sec.innerText(), /Sam/);
    assert.match(await sec.innerText(), /Unsigned/);
    assert.match(await sec.innerText(), /1 earlier version/);
    assert.match(await drawer.innerText(), /3 open|3 notes|4 notes|4 open/, 'counted with your own');
    assert.ok(await page.locator('.note-mark.is-feedback').count() >= 2, 'lines with only reviewer notes get the reviewer marker');
    assert.ok(await page.locator('.note-mark.has-feedback').count() === 1, 'the line with your note and a reviewer note keeps your marker, plus a corner');
    // Resolve Sam's.
    const sam = sec.locator('.nd-fb-item', { hasText: 'SAM_NOTE' });
    await sam.getByRole('button', { name: 'Resolve' }).click();
    assert.match(await drawer.locator('section[aria-label="Notes from reviewers"]').innerText(), /FROM REVIEWERS · 2/i);
    await drawer.getByRole('button', { name: /^Resolved/ }).click();
    const resolved = drawer.locator('section[aria-label="Notes from reviewers"] .nd-fb-item', { hasText: 'SAM_NOTE' });
    await resolved.getByRole('button', { name: 'Reopen' }).click();
    await drawer.getByRole('button', { name: /^Open/ }).click().catch(() => {});
    // Remove Dana's note on line 1 (two-step).
    const dana = drawer.locator('.nd-fb-item', { hasText: 'DANA_NOTE' });
    await dana.getByRole('button', { name: 'Remove' }).click();
    assert.match(await dana.innerText(), /Remove this note\?/);
    await dana.getByRole('button', { name: 'Keep' }).click();
    assert.equal(await drawer.locator('.nd-fb-item', { hasText: 'DANA_NOTE' }).count(), 1);
    await dana.getByRole('button', { name: 'Remove' }).click();
    await dana.getByRole('button', { name: 'Remove', exact: true }).last().click();
    await page.waitForTimeout(900);
    const rec2 = await activeRecord(page);
    assert.equal(rec2.script[1].note, 'WRITER_OWN note', 'removing a reviewer note never touches yours');
    assert.equal(rec2.script[1].reviewNotes.filter((e) => !e.gone).length, 0);
    assert.equal(rec2.script[1].reviewNotes.filter((e) => e.gone).length, 1, 'a fingerprint stays so the same file cannot bring it back');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('the same file again adds nothing; one Ctrl+Z undoes the whole import', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await reachReview(page);
    await review(page).getByRole('button', { name: 'Add 3 notes' }).click();
    await review(page).getByRole('button', { name: 'Done' }).click();
    await reachReview(page);
    const text = await review(page).innerText();
    assert.doesNotMatch(text, /READY TO ADD/i, 'nothing ready the second time');
    assert.match(text, /3 notes already brought in/);
    assert.equal(await review(page).getByRole('button', { name: /^Add/ }).isDisabled(), true);
    await review(page).getByRole('button', { name: 'Cancel' }).click();
    await page.locator('.sheet textarea').first().click();
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(400);
    await page.keyboard.press('Alt+n');
    const drawer = page.locator('aside[aria-label="Margin Notes"].is-open');
    await drawer.waitFor();
    assert.equal(await drawer.locator('.nd-fb-item').count(), 0, 'one undo step removes all three');
    await ctx.close();
  });

  it('a line that changed can be added when ticked; not-added notes can be copied as a list', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await reachReview(page);
    const d = review(page);
    await d.locator('.inn-row', { hasText: 'CHANGED_NOTE' }).getByRole('checkbox').check();
    await d.getByRole('button', { name: 'Add 4 notes' }).click();
    assert.match(await review(page).innerText(), /Added 4 notes/);
    assert.match(await review(page).innerText(), /NEEDS A LOOK · 1/i);
    assert.match(await review(page).innerText(), /LOST_NOTE/);
    await ctx.close();
  });

  it('a phone, in both themes: the chooser, review and report fit the screen and the targets are finger-sized', async (t) => {
    if (skip) return t.skip(skip);
    for (const scheme of ['light', 'dark']) {
      const { ctx, page, errors } = await start(390, scheme);
      await page.getByRole('button', { name: /^File/ }).click();
      const room = await page.evaluate(() => [document.querySelector('.bar .file-menu .menu-pop').getBoundingClientRect().bottom, document.querySelector('footer.status').getBoundingClientRect().top]);
      assert.ok(room[0] <= room[1], `the File menu ends above the status bar (${scheme})`);
      await page.keyboard.press('Escape');
      await fileMenu(page, 'Bring in Notes…');
      const c = chooser(page);
      await c.waitFor();
      for (const b of await c.locator('.cw-choice').all()) assert.ok((await b.boundingBox()).height >= 44, 'a choice is finger-sized');
      await page.locator('[data-testid=cw-file]').setInputFiles(files.returned);
      const d = review(page);
      await d.waitFor();
      const box = await d.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= 390, `inside the screen (${scheme})`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no sideways scroll');
      for (const b of await d.getByRole('button').all()) assert.ok((await b.boundingBox()).height >= 36, 'a button is finger-sized');
      await d.getByRole('button', { name: 'Add 3 notes' }).click();
      const r = review(page);
      const rb = await r.boundingBox();
      assert.ok(rb.x >= 0 && rb.x + rb.width <= 390);
      for (const b of await r.getByRole('button').all()) assert.ok((await b.boundingBox()).height >= 36);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  });

  it('what was not added can be recovered by importing the same file again, without duplicating what was added', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await reachReview(page);
    await review(page).locator('.inn-row', { hasText: 'SAM_NOTE' }).getByRole('checkbox').uncheck();
    await review(page).getByRole('button', { name: 'Add 2 notes' }).click();
    await review(page).getByRole('button', { name: 'Done' }).click(); // the report is dismissed
    await reachReview(page);
    const d = review(page);
    const text = await d.innerText();
    assert.match(text, /READY TO ADD · 1/i);
    assert.match(text, /SAM_NOTE/);
    assert.match(text, /THE LINE CHANGED · 1/i);
    assert.match(text, /NOT ADDED · 1/i);
    assert.match(text, /2 notes already brought in/);
    await d.getByRole('button', { name: 'Add 1 note' }).click();
    await review(page).getByRole('button', { name: 'Done' }).click();
    await page.waitForTimeout(900);
    const r = await activeRecord(page);
    assert.deepEqual(r.script.map((b) => (b.reviewNotes || []).length).filter(Boolean), [1, 1, 1], 'three notes, none twice');
    await ctx.close();
  });

  it('clicking a reviewer note, or the line it belongs to, goes to that line in the script', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start();
    await reachReview(page);
    await review(page).getByRole('button', { name: 'Add 3 notes' }).click();
    await review(page).getByRole('button', { name: 'Open Margin Notes' }).click();
    const drawer = page.locator('aside[aria-label="Margin Notes"].is-open');
    await drawer.waitFor();
    const sam = drawer.locator('.nd-fb-item', { hasText: 'SAM_NOTE' });
    await sam.locator('.nd-fb-text').click();
    await page.waitForTimeout(300);
    assert.match(await page.evaluate(() => document.activeElement?.value || ''), /HARBOR_LINE 2/, 'the note text goes to its line');
    await page.locator('.sheet textarea').first().click();
    const dana = drawer.locator('.nd-fb-item', { hasText: 'DANA_NOTE' });
    await dana.locator('.nd-fb-line').click();
    await page.waitForTimeout(300);
    assert.match(await page.evaluate(() => document.activeElement?.value || ''), /HARBOR_LINE 1/, 'the line reference goes to its line');
    await ctx.close();
  });

  it('personal and reviewer notes together: counts, Open and Resolved lists and margin markers', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await start(1280, 'light', files.combo);
    await page.locator('.sheet .note-mark.has-feedback').click();
    const drawer = page.locator('aside[aria-label="Margin Notes"].is-open');
    await drawer.waitFor();
    // 4 open (OWN_OPEN, DANA_OPEN, SAM_OPEN, FB_OPEN_OWN_DONE) and 2 resolved (OWN_RESOLVED, ONLY_RESOLVED)
    const seg = drawer.locator('.nd-seg');
    assert.match(await seg.innerText(), /Open · 4/);
    assert.match(await seg.innerText(), /Resolved · 2/);
    const fbOpen = drawer.locator('section[aria-label="Notes from reviewers"]');
    assert.match(await fbOpen.innerText(), /FROM REVIEWERS · 3/i);
    assert.doesNotMatch(await fbOpen.innerText(), /ONLY_RESOLVED/);
    assert.match(await drawer.locator('.nd-all h3').innerText(), /YOUR NOTES · 1/i);
    await seg.getByRole('button', { name: /^Resolved/ }).click();
    const fbDone = drawer.locator('section[aria-label="Notes from reviewers"]');
    assert.match(await fbDone.innerText(), /FROM REVIEWERS, RESOLVED · 1/i);
    assert.match(await fbDone.innerText(), /ONLY_RESOLVED/);
    assert.match(await drawer.locator('.nd-all h3').innerText(), /YOUR RESOLVED NOTES · 1/i);
    // Markers: own open + reviewers → yellow with a corner; resolved reviewer only → hollow; own resolved + open reviewer → blue.
    const marks = await page.evaluate(() => [...document.querySelectorAll('.sheet .note-mark')].map((m) => m.className.replace('note-mark', '').trim()));
    assert.ok(marks.some((c) => /has-feedback/.test(c) && !/is-resolved|is-feedback/.test(c)), `yellow with a blue corner: ${marks}`);
    assert.ok(marks.some((c) => /is-resolved/.test(c) && !/is-feedback/.test(c)), `hollow: ${marks}`);
    assert.ok(marks.some((c) => /is-feedback/.test(c) && !/is-resolved/.test(c)), `blue: ${marks}`);
    // Resolve all open reviewer notes: their markers go hollow and the open count drops.
    await seg.getByRole('button', { name: /^Open/ }).click();
    for (const n of [1, 2, 3]) {
      void n;
      const b = drawer.locator('section[aria-label="Notes from reviewers"] .nd-fb-item').first().getByRole('button', { name: 'Resolve' });
      if (await b.count()) await b.click();
    }
    assert.match(await seg.innerText(), /Open · 1/);
    await ctx.close();
  });

  it('at 320px with a lot of feedback: dialogs scroll, buttons stay reachable, nothing overflows', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await start(320);
    await fileMenu(page, 'Bring in Notes…');
    await chooser(page).waitFor();
    await page.locator('[data-testid=cw-file]').setInputFiles(files.many);
    const d = review(page);
    await d.waitFor();
    const m = await d.evaluate((el) => {
      const sc = el.querySelector('.inn-scroll');
      const add = [...el.querySelectorAll('button')].find((b) => /^Add \d+ notes?$/.test(b.textContent.trim()));
      const r = add.getBoundingClientRect();
      return { scrolls: sc.scrollHeight > sc.clientHeight, overflowY: getComputedStyle(sc).overflowY, addBottom: r.bottom, addRight: r.right, addLeft: r.left, vh: window.innerHeight, vw: window.innerWidth, sw: document.documentElement.scrollWidth };
    });
    assert.equal(m.scrolls, true, 'the list scrolls');
    assert.equal(m.overflowY, 'auto');
    assert.ok(m.addBottom <= m.vh && m.addLeft >= 0 && m.addRight <= m.vw, 'the Add button stays on screen');
    assert.ok(m.sw <= m.vw, 'no sideways scroll');
    await d.locator('.inn-scroll').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await d.getByRole('button', { name: /^Add \d+ notes$/ }).click();
    const r = review(page);
    const rm = await r.evaluate((el) => {
      const b = [...el.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Done').getBoundingClientRect();
      return { bottom: b.bottom, vh: window.innerHeight, right: b.right, vw: window.innerWidth };
    });
    assert.ok(rm.bottom <= rm.vh && rm.right <= rm.vw, 'Done stays reachable');
    await r.getByRole('button', { name: 'Open Margin Notes' }).click();
    const drawer = page.locator('aside[aria-label="Margin Notes"].is-open');
    await drawer.waitFor();
    const dm = await drawer.evaluate((el) => {
      const sc = el.querySelector('.pb-scroll');
      return { scrolls: sc.scrollHeight > sc.clientHeight, sw: document.documentElement.scrollWidth, vw: window.innerWidth };
    });
    assert.equal(dm.scrolls, true);
    assert.ok(dm.sw <= dm.vw);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
});
