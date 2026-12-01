// Phase 7D structural consistency: bringing a deleted scene back changes the script only. Everything the app
// derives from (script, Board, Plan, schedule, budget) is recomputed from the same stored data, so a restore
// "with its connections" lands exactly where the scene was before it was deleted, and Undo (which only returns
// the script) returns every derived result with it. These run the app's own pure models, not copies of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bringBackScene, makeRestorer, applyAction } from '../src/lib/selectiveRestore.js';
import { diffScripts } from '../src/lib/scriptDiff.js';
import { analyzeScript } from '../src/lib/screenplay.js';
import { actPacing } from '../src/lib/beats.js';
import { sceneActs } from '../src/lib/sceneActs.js';
import { relinkSceneCards } from '../src/lib/sceneSync.js';
import { addNeed, emptyProduction, unattachedScenes } from '../src/lib/productionData.js';
import { buildBreakdown } from '../src/lib/productionEngine.js';
import { scheduleModel } from '../src/lib/schedule.js';
import { budgetModel, setLine } from '../src/lib/budget.js';

const B = (id, type, text, extra = {}) => ({ id, type, text, ...extra });
const full = () => [
  B('k1', 'scene', 'INT. KITCHEN - DAY'), B('k2', 'action', 'Mara pockets the key.'), B('k3', 'character', 'MARA'), B('k4', 'dialogue', 'Don’t.'),
  B('d1', 'scene', 'EXT. DOCK - DAWN', { note: 'dock note', noteAt: 5 }), B('d2', 'action', 'Gulls wheel over the pier. Wind. Rope. Nets. More lines to make this scene longer than a line.'), B('d3', 'action', 'A rope creaks.'),
  B('l1', 'scene', 'INT. LIGHTHOUSE - NIGHT'), B('l2', 'action', 'The lamp turns.'),
  B('m1', 'scene', 'EXT. BEACH - DAY'), B('m2', 'action', 'Waves.'),
];
const without = (blocks, ids) => blocks.filter((b) => !ids.includes(b.id));

function setup() {
  let p = emptyProduction();
  const key = addNeed(p, 'k1', 'props', { name: 'Brass key' }); p = key.production;
  p = addNeed(p, 'd1', 'props', { name: 'Brass key', reuse: key.id }).production; // the SAME shared element, used in two scenes
  p = addNeed(p, 'd1', 'props', { name: 'Coil of rope' }).production;
  p = addNeed(p, 'd1', 'wardrobe', { name: 'Oilskin coat' }).production;
  p = { ...p, schedule: { days: [{ id: 'dy1', sceneIds: ['k1', 'l1'], date: null, note: '' }, { id: 'dy2', sceneIds: ['d1'], date: null, note: '' }, { id: 'dy3', sceneIds: ['m1'], date: null, note: '' }], pagesTarget: null } };
  const lineSource = Object.values(p.elements || {})[0];
  void lineSource;
  const beats = [
    { id: 'c1', act: 0, title: '1. INT. KITCHEN - DAY', synopsis: 'A', tags: [], sceneId: 'k1' },
    { id: 'c2', act: 1, title: '2. EXT. DOCK - DAWN', synopsis: 'B', tags: [], sceneId: 'd1' },
    { id: 'c3', act: 3, title: '3. INT. LIGHTHOUSE - NIGHT', synopsis: 'C', tags: [], sceneId: 'l1' },
    { id: 'c4', act: 3, title: 'Free card', synopsis: '', tags: [] },
    { id: 'c5', act: 3, title: '4. EXT. BEACH - DAY', synopsis: 'D', tags: [], sceneId: 'm1' },
  ];
  return { production: p, beats };
}

function derive(blocks, { production, beats }) {
  const analysis = analyzeScript(blocks);
  const rows = buildBreakdown({ blocks, analysis, production });
  const sched = scheduleModel(rows, production.schedule);
  const ids = blocks.filter((b) => b.type === 'scene').map((b) => b.id);
  return {
    numbers: analysis.sceneNumbers,
    rows: rows.map((r) => ({ id: r.id, number: r.number, heading: r.heading, needs: r.needs, eighths: r.eighths })),
    acts: sceneActs(ids, beats, 4),
    pacing: actPacing(beats, rows.map((r) => ({ id: r.id, eighths: r.eighths })), 4),
    schedule: { days: sched.days.map((d) => d.rows.map((r) => r.id)), unscheduled: sched.unscheduled.map((r) => r.id), missing: sched.missing, scheduled: sched.scheduledCount },
    budget: JSON.parse(JSON.stringify(budgetModel(production, rows, sched))),
    unattached: unattachedScenes(production, blocks),
    relinked: relinkSceneCards(beats, blocks),
  };
}
const J = (x) => JSON.stringify(x);

test('restoring a scene with its connections gives exactly the derived results it had before it was deleted', () => {
  const data = setup();
  const before = full();
  const deleted = without(before, ['d1', 'd2', 'd3']);
  const restored = bringBackScene(deleted, before, { sceneId: 'd1', reuse: true }).blocks;
  assert.equal(J(restored.map((b) => b.id)), J(before.map((b) => b.id)), 'same place in the script');
  const d0 = derive(before, data);
  const dDel = derive(deleted, data);
  const d2 = derive(restored, data);
  // Script scene numbering follows the script
  assert.deepEqual(d2.numbers, d0.numbers);
  assert.notDeepEqual(dDel.numbers, d0.numbers);
  // Breakdown, shooting-day reattachment
  assert.equal(J(d2.rows), J(d0.rows));
  assert.equal(J(d2.schedule), J(d0.schedule));
  assert.ok(dDel.unattached.length > 0 || dDel.schedule.missing.length > 0, 'while deleted its data was waiting, unattached');
  assert.equal(J(d2.unattached), J(d0.unattached));
  // Board: order, act assignment, live Act Pacing
  assert.equal(J(d2.acts), J(d0.acts));
  assert.equal(J(d2.pacing), J(d0.pacing));
  assert.notEqual(J(dDel.pacing), J(d0.pacing), 'pacing really did follow the deleted scene out and back');
  // Budget: same, no duplicate costs (the shared Brass key is still one element used in two scenes)
  assert.equal(J(d2.budget), J(d0.budget));
  // Nothing stored was written: the card titles and order are untouched, and relinking has nothing to repair
  assert.equal(d2.relinked, data.beats);
  assert.equal(dDel.relinked, data.beats, 'the card was not re-pointed elsewhere while the scene was gone, nor on Undo');
});

test('Undo returns the script only, and so every derived result returns with it', () => {
  const data = setup();
  const before = full();
  const deleted = without(before, ['d1', 'd2', 'd3']);
  const restored = bringBackScene(deleted, before, { sceneId: 'd1', reuse: true }).blocks;
  // (the app's undo hands back the very array it had: the derived models are pure functions of it)
  assert.equal(J(derive(deleted, data)), J(derive(deleted.map((b) => ({ ...b })), data)));
  assert.notEqual(J(derive(restored, data)), J(derive(deleted, data)));
  const snapshot = J(data.production);
  bringBackScene(deleted, before, { sceneId: 'd1', reuse: true });
  assert.equal(J(data.production), snapshot, 'the restore never received, so never changed, the Plan');
});

test('as a new scene it adds no cost, no card claim, no schedule slot, and the waiting data stays unattached', () => {
  const data = setup();
  const before = full();
  const deleted = without(before, ['d1', 'd2', 'd3']);
  const fresh = bringBackScene(deleted, before, { sceneId: 'd1', reuse: false }).blocks;
  const dDel = derive(deleted, data);
  const dNew = derive(fresh, data);
  const newId = fresh.find((b) => b.text === 'EXT. DOCK - DAWN').id;
  assert.notEqual(newId, 'd1');
  assert.equal(J(dNew.budget.sections), J(dDel.budget.sections), 'no new cost lines');
  assert.equal(J(dNew.budget.totals), J(dDel.budget.totals), 'no new cost');
  assert.equal(dNew.budget.gaps.unscheduledScenes, dDel.budget.gaps.unscheduledScenes + 1, 'it shows honestly as one more unscheduled scene');
  assert.ok(Object.values(dNew.rows.find((r) => r.id === newId).needs).every((l) => l.length === 0), 'nothing needed yet');
  assert.equal(J(dNew.unattached), J(dDel.unattached), 'the old breakdown still waits for its own scene');
  assert.equal(dNew.acts.find((a) => a.id === newId).own, false, 'no card of its own');
  assert.equal(dNew.relinked, data.beats, 'no card is moved onto it');
  assert.equal(J(dNew.schedule.days.flat().filter((i) => i === newId)), '[]', 'not scheduled');
});

test('the restore itself is a pure script change: margin notes on other lines, ids and order of everything else', () => {
  const data = setup();
  void data;
  const before = full().map((b) => (b.id === 'k2' ? { ...b, note: 'keep', noteAt: 1, noteDone: 2 } : b));
  const deleted = without(before, ['d1', 'd2', 'd3']);
  const rs = makeRestorer({ source: before, draft: deleted });
  const act = diffScripts(before, deleted).rows.map((r) => rs.actionFor(r)).find((a) => a?.kind === 'scene');
  const r = applyAction(deleted, before, act, { reuse: true });
  assert.equal(J(r.blocks.filter((b) => !['d1', 'd2', 'd3'].includes(b.id))), J(deleted));
});

test('one budget line per element: a shared element used by the returning scene is not counted twice', () => {
  let { production, beats } = setup();
  const el = Object.keys(production.elements || {})[0];
  production = setLine(production, 'bl-test', { source: { kind: 'element', id: el }, amount: 100 });
  const data = { production, beats };
  const before = full();
  const deleted = without(before, ['d1', 'd2', 'd3']);
  const restored = bringBackScene(deleted, before, { sceneId: 'd1', reuse: true }).blocks;
  const count = (b) => (b.rows || b.lines || []).filter((l) => l && (l.source?.id === el || l.id === 'bl-test')).length;
  assert.equal(count(derive(restored, data).budget), count(derive(before, data).budget));
  assert.equal(J(derive(restored, data).budget), J(derive(before, data).budget));
});
