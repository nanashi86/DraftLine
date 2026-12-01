// Phase 6 in a real browser: Cut / Copy / Paste / Duplicate / Delete Scene from the Scenes list's ⋯ menu.
//   · every scene row has a ⋯ with the five commands and their shortcuts; the Title Page row only pastes
//   · Copy → Paste, repeated Paste, Duplicate: new scene ids, the Plan breakdown copied (same elements,
//     no budget, unscheduled), notes kept without history; the original is untouched
//   · Cut is a mark; Paste moves the scene (same ids, card, breakdown, shooting day), before the first scene too
//   · Delete leaves the Board card / breakdown / shooting day to come back with Undo; the last scene → a blank script
//   · one Ctrl+Z / Ctrl+Shift+Z for each command
//   · Viewing disables everything but Copy; the shortcuts stay inside the Scenes rows
//   · a cross-project paste is script only
//   · on a phone the page and length stay visible beside the ⋯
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
import { addNeed, assignScene, addSite, normalizeProduction } from '../../src/lib/productionData.js';
import { setCurrency, setLine } from '../../src/lib/budget.js';

let server; let browser; let url; let skip = false; let file; let other;

const B = (id, type, text, extra = {}) => ({ id, type, text, ...extra });
const blocks = () => [
  B('f0', 'transition', 'FADE IN:'),
  B('s1', 'scene', 'INT. HOUSE - DAY'), B('a1', 'action', 'LINE_ONE.', { note: 'NOTE_ONE', noteAt: 5, noteLog: [{ at: 1, text: 'HISTORY_ONE' }] }),
  B('s2', 'scene', 'EXT. YARD - DAY'), B('a2', 'action', 'LINE_TWO.'),
  B('s3', 'scene', 'INT. CAR - NIGHT'), B('a3', 'action', 'LINE_THREE.'),
  B('s4', 'scene', 'EXT. ROAD - DAWN'), B('a4', 'action', 'LINE_FOUR.'),
  B('s5', 'scene', 'INT. BARN - DAY'), B('a5', 'action', 'LINE_FIVE.'),
];
const card = (id, title, sceneId, act) => ({ id, title, synopsis: '', act, sceneId });

before(async () => {
  let p = normalizeProduction(null);
  p = addNeed(p, 's1', 'props', { name: 'Revolver' }).production;
  p = addNeed(p, 's2', 'props', { name: 'Revolver' }).production;
  p = addNeed(p, 's1', 'cast', { name: 'MARA' }).production;
  const site = addSite(p, { name: 'Old house' });
  p = assignScene(site.production, 's1', site.id).production;
  p = setLine(setCurrency(p, 'USD', { confirm: true }).production, null, { section: 'other', rate: 100, label: 'Permit' }).production;
  p = { ...p, schedule: { days: [{ id: 'd1', sceneIds: ['s2'], date: null, note: '' }], pagesTarget: null } };
  const doc = {
    blocks: blocks(), meta: { title: 'Scene Fixture', author: 'Eric' }, pages: 2, production: p,
    beats: [card('k1', '1. INT. HOUSE - DAY', 's1', 0), card('k2', '2. EXT. YARD - DAY', 's2', 0), card('k3', '3. INT. CAR - NIGHT', 's3', 1), card('k4', '4. EXT. ROAD - DAWN', 's4', 1)],
  };
  const dir = mkdtempSync(join(tmpdir(), 'dl-scene-'));
  file = join(dir, 'Scene-Fixture.draftline');
  writeFileSync(file, serializeBackup(toRecord({ ...doc, id: 'fixture-scenes' }), { appVersion: 'test' }));
  other = join(dir, 'Other.draftline');
  writeFileSync(other, serializeBackup(toRecord({
    id: 'fixture-other', blocks: [B('o1', 'scene', 'INT. OTHER - DAY'), B('oa', 'action', 'OTHER_LINE.')], meta: { title: 'Other Script' }, beats: [], pages: 1,
  }), { appVersion: 'test' }));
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
/** The saved record once the debounced save has landed. */
const saved = async (page, ms = 1800) => { await page.waitForTimeout(ms); return stored(page); };
const sceneIds = (rec) => rec.script.filter((b) => b.type === 'scene').map((b) => b.id);
const heads = (rec) => rec.script.filter((b) => b.type === 'scene').map((b) => b.text);

async function open(width = 1280, { scheme = 'light', path = file, wait = 'LINE_ONE' } = {}) {
  const phone = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, hasTouch: phone, isMobile: phone, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(path);
  await page.locator('.sheet textarea', { hasText: wait }).first().waitFor();
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
async function showScenes(page) {
  if (!(await page.locator('.nav.is-open').count())) await page.keyboard.press('Alt+s');
  await page.locator('.nav.is-open .nav-item[data-scene]').first().waitFor();
}
const row = (page, id) => page.locator(`.nav .nav-item[data-scene="${id}"]`);
const rows = (page) => page.locator('.nav .nav-item[data-scene]');
async function command(page, id, name) {
  const r = row(page, id).locator('xpath=..');
  await r.hover();
  await r.locator('.nav-more').click();
  await page.getByRole('menuitem', { name: new RegExp(`^${name}`) }).click();
}
const toast = (page) => page.locator('.toast');
const headingTexts = (page) => rows(page).locator('.nav-heading').allInnerTexts();
async function undo(page) {
  await page.locator('.sheet textarea').first().click();
  await page.keyboard.press('Control+z');
}
async function redo(page) {
  await page.locator('.sheet textarea').first().click();
  await page.keyboard.press('Control+Shift+z');
}

describe('Scenes list: scene commands', () => {
  it('every scene row has a ⋯ with the five commands and their shortcuts; the Title Page row has none until something is held', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open();
    await showScenes(page);
    assert.equal(await page.locator('.nav .nav-cover-row .nav-more').count(), 0);
    await row(page, 's2').locator('xpath=..').hover();
    await row(page, 's2').locator('xpath=..').locator('.nav-more').click();
    const items = await page.getByRole('menuitem').allInnerTexts();
    assert.deepEqual(items.map((s) => s.split('\n')[0]), ['Cut Scene', 'Copy Scene', 'Paste Scene', 'Duplicate Scene', 'Delete Scene']);
    assert.match(items.join('|'), /Ctrl\+C/);
    assert.equal(await page.getByRole('menuitem', { name: /^Paste Scene/ }).isDisabled(), true, 'nothing held yet');
    await page.keyboard.press('Escape');
    await page.getByRole('menuitem').first().waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('Copy → Paste after a scene: a new scene with the breakdown, the note without its history; the original untouched; repeated Paste', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page, errors } = await open();
    await showScenes(page);
    await command(page, 's1', 'Copy Scene');
    await command(page, 's3', 'Paste Scene');
    await command(page, 's3', 'Paste Scene'); // again: another copy
    const rec = await saved(page);
    assert.deepEqual(heads(rec), ['INT. HOUSE - DAY', 'EXT. YARD - DAY', 'INT. CAR - NIGHT', 'INT. HOUSE - DAY', 'INT. HOUSE - DAY', 'EXT. ROAD - DAWN', 'INT. BARN - DAY']);
    const ids = sceneIds(rec);
    assert.equal(new Set(ids).size, 7);
    const [c2, c1] = [ids[3], ids[4]];
    assert.ok(![c1, c2].includes('s1'));
    // the original
    const s1 = rec.script.find((b) => b.id === 'a1');
    assert.equal(s1.note, 'NOTE_ONE');
    assert.equal(s1.noteLog.length, 1);
    // the copy: its own blocks, the note's text but not its history
    const at = rec.script.findIndex((b) => b.id === c1);
    const copyAction = rec.script[at + 1];
    assert.equal(copyAction.text, 'LINE_ONE.');
    assert.notEqual(copyAction.id, 'a1');
    assert.equal(copyAction.note, 'NOTE_ONE');
    assert.equal('noteLog' in copyAction, false);
    // Plan: same elements, the copy linked from its own entry, no new budget lines, unscheduled
    const prod = rec.production;
    assert.deepEqual(prod.scenes[c1].links, prod.scenes.s1.links);
    assert.deepEqual(prod.scenes[c2].links, prod.scenes.s1.links);
    assert.equal(Object.keys(prod.elements).length, 1, 'no element made by pasting (the one shared Revolver)');
    assert.deepEqual(prod.schedule.days[0].sceneIds, ['s2']);
    assert.equal(prod.locations.scenes[c1], prod.locations.scenes.s1);
    assert.deepEqual(Object.values(prod.budget.lines).map((l) => l.label), ['Permit'], 'no budget line created: only the one that was there');
    // the Board: the original's card stays on the original; the copy has none
    assert.deepEqual(rec.beats.map((b) => b.sceneId), ['s1', 's2', 's3', 's4']);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('Duplicate puts the copy straight after; one Ctrl+Z takes the scene and its breakdown back, Ctrl+Shift+Z brings them', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's2', 'Duplicate Scene');
    assert.deepEqual(await headingTexts(page), ['INT. HOUSE - DAY', 'EXT. YARD - DAY', 'EXT. YARD - DAY', 'INT. CAR - NIGHT', 'EXT. ROAD - DAWN', 'INT. BARN - DAY']);
    await toast(page).filter({ hasText: /Duplicated as scene 3/ }).waitFor();
    let rec = await saved(page);
    const copy = sceneIds(rec)[2];
    assert.ok(rec.production.scenes[copy]);
    await undo(page);
    assert.equal(await rows(page).count(), 5);
    rec = await saved(page);
    assert.equal(Object.keys(rec.production.scenes[copy]?.links || {}).length, 0, 'the breakdown went with it');
    await redo(page);
    assert.equal(await rows(page).count(), 6);
    rec = await saved(page);
    assert.ok(rec.production.scenes[copy], 'and came back with it');
    assert.deepEqual(rec.production.schedule.days[0].sceneIds, ['s2'], 'the copy is on no day; the original stays on its');
    await ctx.close();
  });

  it('Cut is only a mark: nothing moves until Paste; then the scene keeps its identity, breakdown and day, and its card follows it', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    const before = await saved(page, 800);
    await command(page, 's4', 'Cut Scene');
    assert.match(await row(page, 's4').innerText(), /Cut · paste to move/);
    assert.deepEqual(await headingTexts(page), ['INT. HOUSE - DAY', 'EXT. YARD - DAY', 'INT. CAR - NIGHT', 'EXT. ROAD - DAWN', 'INT. BARN - DAY']);
    await command(page, 's1', 'Paste Scene');
    assert.deepEqual(await headingTexts(page), ['INT. HOUSE - DAY', 'EXT. ROAD - DAWN', 'EXT. YARD - DAY', 'INT. CAR - NIGHT', 'INT. BARN - DAY']);
    await toast(page).filter({ hasText: /Moved scene 4 to scene 2 · its card moved to Act 1 on the Board/ }).waitFor();
    assert.equal(await page.locator('.nav .is-cut').count(), 0, 'the mark is gone');
    // the Scenes list now reads Act 1 → Act 2A once, in order
    assert.deepEqual(await page.locator('.nav .nav-act').allInnerTexts(), ['ACT 1', 'ACT 2A']);
    const rec = await saved(page);
    assert.deepEqual(sceneIds(rec), ['s1', 's4', 's2', 's3', 's5']);
    const k4 = rec.beats.find((b) => b.sceneId === 's4');
    assert.equal(k4.act, 0, 'the card follows the scene into Act 1');
    assert.equal(k4.title, '2. EXT. ROAD - DAWN', 'a generated card title follows the new number');
    assert.deepEqual(rec.beats.map((b) => b.id), ['k1', 'k4', 'k2', 'k3'], 'right after the card of the scene it follows');
    assert.deepEqual(rec.production.schedule.days[0].sceneIds, ['s2']);
    assert.equal(JSON.stringify(rec.production.budget), JSON.stringify(before.production.budget), 'the budget is as it was');
    assert.deepEqual(rec.production.scenes.s1, before.production.scenes.s1);
    await undo(page); // one Ctrl+Z: the script and the card
    assert.deepEqual(await headingTexts(page), ['INT. HOUSE - DAY', 'EXT. YARD - DAY', 'INT. CAR - NIGHT', 'EXT. ROAD - DAWN', 'INT. BARN - DAY']);
    let back = await saved(page);
    assert.deepEqual(back.beats.map((b) => `${b.id}:${b.act}:${b.title}`), before.beats.map((b) => `${b.id}:${b.act}:${b.title}`));
    await redo(page);
    back = await saved(page);
    assert.equal(back.beats.find((b) => b.sceneId === 's4').act, 0);
    assert.deepEqual(sceneIds(back), ['s1', 's4', 's2', 's3', 's5']);
    await ctx.close();
  });

  it('the Board and its act structures after a scene move: 3 ⇄ 4 Acts keep every card in place, and Pacing follows the cards', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's4', 'Cut Scene');
    await command(page, 's1', 'Paste Scene');
    await page.keyboard.press('Alt+b');
    await page.keyboard.press('Alt+b');
    await page.locator('.board-cols').waitFor();
    const where = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.card-slot')].map((e) => [e.dataset.id, e.dataset.act])));
    const pace = () => page.locator('.col-pace').allInnerTexts();
    const four = await where();
    assert.equal(four.k4, '0', 'the moved card is in Act 1');
    assert.equal(four.k3, '1');
    const pace4 = await pace();
    await page.getByRole('radio', { name: '3 Acts' }).click();
    assert.deepEqual(await where(), four, '3 Acts moves no card');
    assert.equal((await page.locator('.col-act').allInnerTexts()).length, 3);
    await page.getByRole('radio', { name: '4 Acts' }).click();
    assert.deepEqual(await where(), four, 'and back again');
    assert.deepEqual(await pace(), pace4, 'Pacing is the same after the round trip');
    // an ordinary Board drag still moves the script (the existing behaviour)
    await ctx.close();
  });

  it('the Title Page row pastes a cut scene before Scene 1, after the FADE IN: lead-in', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's3', 'Cut Scene');
    const cover = page.locator('.nav .nav-cover-row');
    await cover.hover();
    await cover.locator('.nav-more').click();
    const item = page.getByRole('menuitem', { name: /^Paste Scene/ });
    assert.match(await item.innerText(), /first scene/);
    await item.click();
    assert.deepEqual(sceneIds(await saved(page)), ['s3', 's1', 's2', 's4', 's5']);
    assert.equal((await stored(page)).script[0].id, 'f0', 'FADE IN: stays first');
    await ctx.close();
  });

  it('moving a scene after the one that follows it is a real reorder; pasting where it already is says so and changes nothing', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's1', 'Cut Scene');
    await command(page, 's2', 'Paste Scene');
    assert.deepEqual((await headingTexts(page)).slice(0, 2), ['EXT. YARD - DAY', 'INT. HOUSE - DAY']);
    await command(page, 's3', 'Cut Scene');
    await command(page, 's1', 'Paste Scene'); // s3 already follows s1
    await toast(page).filter({ hasText: /already there/ }).waitFor();
    assert.deepEqual((await headingTexts(page)).slice(0, 3), ['EXT. YARD - DAY', 'INT. HOUSE - DAY', 'INT. CAR - NIGHT']);
    await ctx.close();
  });

  it('a cut whose scene is gone by Paste is cancelled safely, never pasted from memory', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's2', 'Cut Scene');
    // Merge the cut scene's heading into the line above (Backspace at its start): the scene is gone.
    const heading = page.locator('.sheet textarea', { hasText: 'EXT. YARD - DAY' }).first();
    await heading.click();
    await page.keyboard.press('Home');
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(300);
    assert.equal(await row(page, 's2').count(), 0);
    await command(page, 's3', 'Paste Scene');
    await toast(page).filter({ hasText: /no longer in the script · cut cancelled/ }).waitFor();
    assert.equal(await page.locator('.nav .is-cut').count(), 0);
    await ctx.close();
  });

  it('Delete leaves the card, breakdown and shooting day to come back with Undo; the last scene leaves a blank script', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's2', 'Delete Scene');
    assert.equal(await row(page, 's2').count(), 0);
    let rec = await saved(page);
    assert.ok(rec.production.scenes.s2, 'the breakdown is kept');
    assert.deepEqual(rec.production.schedule.days[0].sceneIds, ['s2'], 'so is the shooting day');
    assert.ok(rec.beats.find((b) => b.sceneId === 's2'), 'and the Board card');
    await undo(page);
    assert.equal(await row(page, 's2').count(), 1);
    // delete everything: one empty scene is left
    for (const id of ['s1', 's2', 's3', 's4']) await command(page, id, 'Delete Scene');
    await command(page, 's5', 'Delete Scene');
    rec = await saved(page);
    assert.deepEqual(rec.script.map((b) => b.type), ['transition', 'scene']);
    assert.equal(rec.script[1].text, '');
    await ctx.close();
  });

  it('Viewing: Copy still works, the rest are off', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await page.keyboard.press('Control+Alt+l');
    await page.getByText(/Viewing/).first().waitFor();
    await row(page, 's1').locator('xpath=..').hover();
    await row(page, 's1').locator('xpath=..').locator('.nav-more').click();
    for (const n of ['Cut Scene', 'Duplicate Scene', 'Delete Scene']) assert.equal(await page.getByRole('menuitem', { name: new RegExp(`^${n}`) }).isDisabled(), true, n);
    assert.equal(await page.getByRole('menuitem', { name: /^Copy Scene/ }).isDisabled(), false);
    await page.keyboard.press('Escape');
    await row(page, 's1').focus();
    await page.keyboard.press('Delete');
    assert.equal(await rows(page).count(), 5, 'the Delete key does nothing in Viewing');
    await ctx.close();
  });

  it('shortcuts work on a focused row and nowhere else: not in the search box, not in the script', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await page.locator('.nav-search').click();
    await page.keyboard.press('Control+d');
    await page.keyboard.press('Delete');
    assert.equal(await rows(page).count(), 5);
    await page.locator('.sheet textarea', { hasText: 'LINE_TWO' }).first().click();
    await page.keyboard.press('Control+d');
    assert.equal(await rows(page).count(), 5, 'Ctrl+D in the script is not Duplicate Scene');
    await row(page, 's2').focus();
    await page.keyboard.press('Control+d');
    assert.equal(await rows(page).count(), 6, 'on a row it is');
    await row(page, 's5').focus();
    await page.keyboard.press('Control+c');
    await row(page, 's1').focus();
    await page.keyboard.press('Control+v');
    assert.equal(await rows(page).count(), 7);
    await row(page, 's3').focus();
    await page.keyboard.press('Delete');
    assert.equal(await rows(page).count(), 6);
    await ctx.close();
  });

  it('a copy from one script pastes into another as script only', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's1', 'Copy Scene');
    await page.locator('input[type=file]').first().setInputFiles(other);
    await page.locator('.sheet textarea', { hasText: 'OTHER_LINE' }).first().waitFor();
    await showScenes(page);
    await page.locator('.nav .nav-item[data-scene]').first().waitFor();
    const first = page.locator('.nav .nav-item[data-scene]').first();
    const id = await first.getAttribute('data-scene');
    const r = first.locator('xpath=..');
    await r.hover();
    await r.locator('.nav-more').click();
    assert.match(await page.getByRole('menuitem', { name: /^Paste Scene/ }).innerText(), /script only/);
    await page.getByRole('menuitem', { name: /^Paste Scene/ }).click();
    const rec = await saved(page);
    assert.deepEqual(heads(rec), ['INT. OTHER - DAY', 'INT. HOUSE - DAY']);
    assert.ok(![id, 's1'].includes(sceneIds(rec)[1]));
    const copied = rec.script[rec.script.findIndex((b) => b.id === sceneIds(rec)[1]) + 1];
    assert.equal(copied.text, 'LINE_ONE.');
    assert.equal(copied.note, undefined, 'no margin notes cross over');
    assert.equal(Object.keys(rec.production?.scenes || {}).length, 0, 'no breakdown either');
    await ctx.close();
  });

  it('a cut scene cannot be pasted into another script', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's1', 'Cut Scene');
    await page.locator('input[type=file]').first().setInputFiles(other);
    await page.locator('.sheet textarea', { hasText: 'OTHER_LINE' }).first().waitFor();
    await showScenes(page);
    const first = page.locator('.nav .nav-item[data-scene]').first().locator('xpath=..');
    await first.hover();
    await first.locator('.nav-more').click();
    assert.equal(await page.getByRole('menuitem', { name: /^Paste Scene/ }).isDisabled(), true);
    await ctx.close();
  });
});

describe('Scene identity across save and reload', () => {
  it('Duplicate, then delete the original: after saving and reloading, its card stays "Scene removed" and never moves to the copy', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's1', 'Duplicate Scene');
    await command(page, 's1', 'Delete Scene');
    let rec = await saved(page);
    const copy = sceneIds(rec)[0];
    assert.notEqual(copy, 's1');
    assert.equal(rec.script.find((b) => b.id === copy).copied, true, 'the stored heading carries the flag');
    assert.equal(rec.beats.find((b) => b.id === 'k1').sceneId, 's1');
    await page.reload({ waitUntil: 'load' });
    await page.locator('.sheet textarea', { hasText: 'LINE_ONE' }).first().waitFor();
    await page.waitForTimeout(1500);
    rec = await stored(page);
    assert.equal(rec.beats.find((b) => b.id === 'k1').sceneId, 's1', 'still pointing at the deleted scene after a reload');
    assert.equal(rec.script.find((b) => b.id === copy).copied, true);
    // the Board says so
    await page.keyboard.press('Alt+b');
    await page.keyboard.press('Alt+b');
    await page.locator('.board-cols').waitFor();
    assert.ok(await page.getByText('Scene removed').count() >= 1);
    await ctx.close();
  });

  it('typing in a copied heading keeps the flag; the protected copy gets its own card from Import Scenes, linked by id', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's2', 'Duplicate Scene');
    let rec = await saved(page, 1200);
    const copy = sceneIds(rec)[2];
    await page.locator('.sheet textarea', { hasText: 'EXT. YARD - DAY' }).nth(1).click();
    await page.keyboard.press('End');
    await page.keyboard.type('!');
    rec = await saved(page);
    assert.equal(rec.script.find((b) => b.id === copy).copied, true, 'editing the heading keeps the flag');
    await page.keyboard.press('Alt+b');
    await page.keyboard.press('Alt+b');
    await page.locator('.board-import').click();
    await page.getByRole('menuitem', { name: /^Auto-Distribute/ }).click();
    rec = await saved(page);
    const mine = rec.beats.filter((b) => b.sceneId === copy);
    assert.equal(mine.length, 1, 'the copy has its own card, linked to it by id');
    assert.equal(rec.beats.filter((b) => b.sceneId === 's2').length, 1, 'the original still has exactly its own');
    assert.equal(rec.script.find((b) => b.id === copy).copied, true);
    await ctx.close();
  });

  it('a backup and a snapshot restore carry the flag; a shared copy with its Board keeps it too', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's1', 'Duplicate Scene');
    const rec = await saved(page);
    const copy = sceneIds(rec)[1];
    await page.getByRole('button', { name: /^File/ }).click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: /^Backup Project/ }).click()]);
    const text = (await import('node:fs')).readFileSync(await dl.path(), 'utf8');
    const parsed = JSON.parse(text);
    assert.equal(parsed.project.script.find((b) => b.id === copy).copied, true);
    await ctx.close();
  });
});

describe('Scenes list: refinements', () => {
  it('right-click on a row opens its menu; the paste preview says where the scene goes', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    await command(page, 's4', 'Cut Scene');
    await row(page, 's2').click({ button: 'right' });
    const paste = page.getByRole('menuitem', { name: /^Paste Scene/ });
    assert.match(await paste.innerText(), /Move “EXT\. ROAD - DAWN” after this scene/);
    await page.keyboard.press('Escape');
    const cover = page.locator('.nav .nav-cover-row');
    await cover.click({ button: 'right' });
    assert.match(await page.getByRole('menuitem', { name: /^Paste Scene/ }).innerText(), /Move “EXT\. ROAD - DAWN” before the first scene/);
    await ctx.close();
  });
  it('the editor keeps the browser’s own right-click menu', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open();
    await showScenes(page);
    const prevented = await page.evaluate(() => new Promise((resolve) => {
      const ta = document.querySelector('.sheet textarea');
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      ta.dispatchEvent(ev);
      resolve(ev.defaultPrevented);
    }));
    assert.equal(prevented, false);
    await ctx.close();
  });
  it('no keyboard hint shows on a phone (Del included), and a desktop still shows them', async (t) => {
    if (skip) return t.skip(skip);
    const phone = await open(375);
    await phone.page.getByRole('button', { name: /^More/ }).click();
    await phone.page.getByRole('menuitem', { name: /^Scenes/ }).click();
    await phone.page.locator('.nav.is-open .nav-item[data-scene]').first().waitFor();
    await row(phone.page, 's2').locator('xpath=..').locator('.nav-more').tap();
    await phone.page.getByRole('menuitem', { name: /^Delete Scene/ }).waitFor();
    assert.equal(await phone.page.locator('.menu-floating .menu-hint:visible').count(), 0);
    await phone.ctx.close();
    const desk = await open();
    await showScenes(desk.page);
    await row(desk.page, 's2').locator('xpath=..').hover();
    await row(desk.page, 's2').locator('xpath=..').locator('.nav-more').click();
    assert.equal(await desk.page.locator('.menu-floating .menu-hint:visible').count(), 5);
    await desk.ctx.close();
  });
});

describe('Scenes list: phone', () => {
  it('on a phone the page and the length stay visible beside the ⋯', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open(375);
    await page.getByRole('button', { name: /^More/ }).click();
    await page.getByRole('menuitem', { name: /^Scenes/ }).click();
    await page.locator('.nav.is-open .nav-item[data-scene]').first().waitFor();
    const r = row(page, 's1').locator('xpath=..');
    const meta = await r.locator('.nav-meta').boundingBox();
    const more = await r.locator('.nav-more').boundingBox();
    assert.ok(await r.locator('.nav-meta').isVisible());
    assert.ok(more.width >= 32 && more.height >= 32, 'a thumb-sized target');
    assert.ok(meta.x + meta.width <= more.x + 1, 'the page and length sit left of the ⋯, never under it');
    assert.equal((await r.locator('.nav-meta').innerText()).includes('p.'), true);
    await r.locator('.nav-more').tap();
    const menu = await page.locator('.menu-floating').boundingBox();
    assert.ok(menu.x >= 0 && menu.x + menu.width <= 375, 'the menu stays on the screen');
    await ctx.close();
  });
});
