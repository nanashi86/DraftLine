import test from 'node:test';
import assert from 'node:assert/strict';
import { applyImport, feedbackCounts, feedbackLines, hasFeedback, mergeReviewNotes, noteKey, planImport, removeReview, reopenReview, resolveReview, reviewEntries, unplacedList } from '../src/lib/reviewFeedback.js';
import { createSharedCopy } from '../src/lib/shareCopy.js';
import { freshCopy } from '../src/lib/sceneOps.js';
import { backspaceAt } from '../src/lib/editing.js';
import { toFDX } from '../src/lib/fdx.js';

const blk = (n, type, text, extra = {}) => ({ id: `babcde${n}`, type, text, ...extra });
const script = () => [
  blk(1, 'scene', 'INT. HARBOR - DAY'),
  blk(2, 'action', 'Rain on the quay.'),
  blk(3, 'character', 'MARA'),
  blk(4, 'dialogue', 'We should not be here.'),
  blk(5, 'action', 'A gull lands.'),
  blk(6, 'action', 'Silence.'),
  blk(7, 'scene', 'EXT. ROOF - NIGHT'),
  blk(8, 'action', 'Wind.'),
];
const returned = (mods) => script().map((b) => ({ ...(mods[b.id] ? { ...b, ...mods[b.id] } : b) }));
const note = (text, by = 'Dana', at = 1000, extra = {}) => ({ note: text, noteAt: at, noteBy: by, ...extra });

test('a returned note is offered for the line with the same id and added beside, never over, your note', () => {
  const mine = script().map((b) => (b.id === 'babcde2' ? { ...b, note: 'my own note', noteAt: 5 } : b));
  const file = { title: 'Harbor Light', script: returned({ babcde2: note('Cut the rain?'), babcde4: note('Too on the nose', 'Dana', 2000) }) };
  const plan = planImport(mine, file);
  assert.equal(plan.ready.length, 2);
  const { blocks, added } = applyImport(mine, plan.ready);
  assert.equal(added, 2);
  const b2 = blocks.find((b) => b.id === 'babcde2');
  assert.equal(b2.note, 'my own note');
  assert.equal(b2.noteAt, 5);
  assert.equal(reviewEntries(b2)[0].text, 'Cut the rain?');
  assert.equal(reviewEntries(b2)[0].by, 'Dana');
  assert.equal(reviewEntries(b2)[0].at, 1000, 'their timestamp is kept exactly');
});

test('importing changes nothing but reviewNotes', () => {
  const mine = script();
  const file = { script: returned({ babcde2: note('x'), babcde4: note('y', 'Sam') }) };
  const { blocks } = applyImport(mine, planImport(mine, file).ready);
  const strip = (bs) => bs.map(({ reviewNotes, ...rest }) => rest); // eslint-disable-line no-unused-vars
  assert.deepEqual(strip(blocks), strip(mine));
  assert.equal(blocks.length, mine.length);
});

test('the same returned file twice adds nothing the second time', () => {
  const mine = script();
  const file = { script: returned({ babcde2: note('x'), babcde5: note('z', '') }) };
  const first = applyImport(mine, planImport(mine, file).ready);
  const again = planImport(first.blocks, file);
  assert.equal(again.ready.length, 0);
  assert.equal(again.imported.length, 2);
  assert.equal(applyImport(first.blocks, [...planImport(mine, file).ready]).added, 0, 'even a stale plan cannot add a second copy');
});

test('a removed reviewer note stays removed when the file comes back', () => {
  const mine = script();
  const file = { script: returned({ babcde2: note('x') }) };
  const first = applyImport(mine, planImport(mine, file).ready);
  const key = reviewEntries(first.blocks[1])[0].key;
  const removed = removeReview(first.blocks, 'babcde2', key);
  assert.equal(reviewEntries(removed[1]).length, 0);
  assert.equal(planImport(removed, file).ready.length, 0);
  assert.equal(planImport(removed, file).imported.length, 1);
});

test('several reviewers on one element coexist', () => {
  const mine = script();
  const a = applyImport(mine, planImport(mine, { script: returned({ babcde2: note('from Dana', 'Dana') }) }).ready).blocks;
  const b = applyImport(a, planImport(a, { script: returned({ babcde2: note('from Sam', 'Sam', 3000) }) }).ready).blocks;
  const c = applyImport(b, planImport(b, { script: returned({ babcde2: note('unsigned') }).map((x) => (x.id === 'babcde2' ? { id: x.id, type: x.type, text: x.text, note: 'unsigned', noteAt: 9 } : x)) }).ready).blocks;
  assert.deepEqual(reviewEntries(c[1]).map((e) => e.by), ['Dana', 'Sam', '']);
});

test('an edited version of a note already here (same name, history holds its text) replaces that entry and keeps the earlier text', () => {
  const mine = script();
  const v1 = applyImport(mine, planImport(mine, { script: returned({ babcde2: note('first', 'Dana', 1000) }) }).ready).blocks;
  const plan = planImport(v1, { script: returned({ babcde2: note('second', 'Dana', 2000, { noteLog: [{ at: 1500, text: 'first' }] }) }) });
  assert.equal(plan.ready.length, 1);
  assert.ok(plan.ready[0].updates);
  const r = applyImport(v1, plan.ready);
  assert.equal(r.updated, 1);
  const e = reviewEntries(r.blocks[1]);
  assert.equal(e.length, 1);
  assert.equal(e[0].text, 'second');
  assert.ok(e[0].log.some((l) => l.text === 'first'));
  assert.equal(planImport(r.blocks, { script: returned({ babcde2: note('first', 'Dana', 1000) }) }).imported.length, 1, 'the older version is still recognised');
});

test('a name alone is never identity: two reviewers who share a name, or both sign nothing, never overwrite each other', () => {
  const mine = script();
  const a = applyImport(mine, planImport(mine, { script: returned({ babcde2: note('Dana A says cut', 'Dana', 1000) }) }).ready).blocks;
  const planB = planImport(a, { script: returned({ babcde2: note('Dana B says keep', 'Dana', 1000) }) });
  assert.equal(planB.ready[0].updates, undefined, 'no history ties it to the first Dana');
  const b = applyImport(a, planB.ready);
  assert.equal(b.updated, 0);
  assert.deepEqual(reviewEntries(b.blocks[1]).map((e) => e.text), ['Dana A says cut', 'Dana B says keep']);
  const u1 = applyImport(mine, planImport(mine, { script: returned({ babcde4: { note: 'one', noteAt: 5 } }) }).ready).blocks;
  const u2 = applyImport(u1, planImport(u1, { script: returned({ babcde4: { note: 'two', noteAt: 6 } }) }).ready);
  assert.deepEqual(reviewEntries(u2.blocks[3]).map((e) => e.text), ['one', 'two']);
});

test('what was not ticked or not placed is offered again by the same file; what was added is not', () => {
  const mine = script().map((b) => (b.id === 'babcde5' ? { ...b, text: 'A crow lands.' } : b));
  const file = { script: [...returned({ babcde2: note('a'), babcde4: note('b', 'Sam'), babcde5: note('c') }), blk(9, 'action', 'Lost line', note('d'))] };
  const first = planImport(mine, file);
  const done = applyImport(mine, first.ready.filter((i) => i.text === 'a'));
  const again = planImport(done.blocks, file);
  assert.deepEqual(again.ready.map((i) => i.text), ['b'], 'the unticked ready note is still offered');
  assert.deepEqual(again.changed.map((i) => i.text), ['c']);
  assert.deepEqual(again.missing.map((i) => i.text), ['d']);
  assert.deepEqual(again.imported.map((i) => i.text), ['a']);
  assert.equal(again.fresh, 3);
});

test('their note history and resolved state are preserved', () => {
  const mine = script();
  const file = { script: returned({ babcde2: note('now', 'Dana', 3000, { noteLog: [{ at: 1000, text: 'v1' }, { at: 2000, text: 'v2' }], noteDone: 4000 }) }) };
  const e = reviewEntries(applyImport(mine, planImport(mine, file).ready).blocks[1])[0];
  assert.deepEqual(e.log.map((l) => l.text), ['v1', 'v2']);
  assert.equal(e.done, 4000);
});

test('a line that no longer exists is reported, never placed', () => {
  const mine = script().filter((b) => b.id !== 'babcde5');
  const file = { script: returned({ babcde5: note('about the gull') }) };
  const plan = planImport(mine, file);
  assert.equal(plan.missing.length, 1);
  assert.equal(plan.ready.length, 0);
  assert.deepEqual(applyImport(mine, plan.missing).blocks, mine);
});

test('a line whose text changed is offered unticked-by-default (status changed), and only added when chosen', () => {
  const mine = script().map((b) => (b.id === 'babcde5' ? { ...b, text: 'A crow lands.' } : b));
  const plan = planImport(mine, { script: returned({ babcde5: note('gull is funny') }) });
  assert.equal(plan.changed.length, 1);
  assert.equal(plan.ready.length, 0);
  assert.equal(applyImport(mine, plan.changed).added, 1);
});

test('your own notes coming back (and earlier versions of them) are skipped, an edit of one is imported separately', () => {
  const mine = script().map((b) => (b.id === 'babcde2' ? { ...b, note: 'v2', noteAt: 5, noteLog: [{ at: 1, text: 'v1' }] } : b));
  const plan = planImport(mine, { script: returned({ babcde2: note('v2', '', 5) }) });
  assert.equal(plan.own.length, 1);
  assert.equal(planImport(mine, { script: returned({ babcde2: note('v1', '', 1) }) }).own.length, 1);
  const edited = planImport(mine, { script: returned({ babcde2: note('v2 but better', 'Dana', 9, { noteLog: [{ at: 5, text: 'v2' }] }) }) });
  assert.equal(edited.ready[0].ofYours, true);
  const out = applyImport(mine, edited.ready).blocks[1];
  assert.equal(out.note, 'v2');
  assert.equal(reviewEntries(out)[0].ofYours, true);
});

test('ids that are not DraftLine’s own shape, or that repeat, are never matched', () => {
  const hand = [{ id: 'b1', type: 'action', text: 'x' }, { id: 'b2', type: 'action', text: 'y' }];
  const plan = planImport(hand, { script: [{ id: 'b1', type: 'action', text: 'x', note: 'n', noteAt: 1 }] });
  assert.equal(plan.missing.length, 1);
  const dupFile = [...returned({ babcde2: note('a') }), blk(2, 'action', 'Rain on the quay.', note('b'))];
  const p2 = planImport(script(), { script: dupFile });
  assert.equal(p2.ambiguous.length, 2);
  assert.equal(p2.ready.length, 0);
});

test('a file that shares too little with the script is flagged unrelated (so nothing is pre-ticked)', () => {
  const few = script().map((b, i) => (i < 2 ? b : { ...b, id: `bzzzzz${i}` }));
  few[1] = { ...few[1], ...note('x') };
  const plan = planImport(script(), { script: few });
  assert.equal(plan.related, false);
  assert.equal(plan.ready.length, 1);
  assert.equal(planImport(script(), { script: returned({ babcde2: note('x') }) }).related, true);
});

test('blank notes are ignored; unsigned notes are allowed', () => {
  const plan = planImport(script(), { script: returned({ babcde2: { note: '   ', noteAt: 1 }, babcde4: { note: 'hi', noteAt: 2 } }) });
  assert.equal(plan.noteCount, 1);
  assert.equal(plan.ready[0].by, '');
});

test('resolve, reopen, counts, lines and marker predicate', () => {
  const mine = script();
  const r = applyImport(mine, planImport(mine, { script: returned({ babcde2: note('x'), babcde4: note('y', 'Sam') }) }).ready).blocks;
  assert.deepEqual(feedbackCounts(r), { open: 2, resolved: 0 });
  assert.equal(hasFeedback(r[1]), true);
  const key = reviewEntries(r[1])[0].key;
  const done = resolveReview(r, 'babcde2', key, 77);
  assert.deepEqual(feedbackCounts(done), { open: 1, resolved: 1 });
  assert.equal(hasFeedback(done[1]), false);
  assert.deepEqual(feedbackCounts(reopenReview(done, 'babcde2', key)), { open: 2, resolved: 0 });
  const lines = feedbackLines(r, { babcde2: 1, babcde4: 2 });
  assert.deepEqual(lines.map((l) => [l.id, l.by, l.page]), [['babcde2', 'Dana', 1], ['babcde4', 'Sam', 2]]);
});

test('noteKey is stable and depends on every part', () => {
  const k = noteKey('babcde2', 'Dana', 1, 'x');
  assert.equal(k, noteKey('babcde2', 'Dana', 1, 'x'));
  for (const other of [noteKey('babcde3', 'Dana', 1, 'x'), noteKey('babcde2', 'Sam', 1, 'x'), noteKey('babcde2', 'Dana', 2, 'x'), noteKey('babcde2', 'Dana', 1, 'y')]) assert.notEqual(k, other);
});

test('Share a Copy never carries reviewer notes, even with notes ticked, in the script or in snapshots', () => {
  const mine = script();
  const withFb = applyImport(mine, planImport(mine, { script: returned({ babcde2: note('SECRET reviewer') }) }).ready).blocks;
  const record = { title: 'T', script: withFb, revisions: [{ id: 'r', label: 'L', timestamp: 1, script: withFb, meta: {}, characters: [], beatBoard: [] }] };
  const copy = createSharedCopy(record, { notes: true, snapshots: true });
  assert.ok(!JSON.stringify(copy).includes('SECRET'));
  assert.ok(!JSON.stringify(copy).includes('reviewNotes'));
});

test('copying a scene leaves reviewer notes with the original', () => {
  const mine = script();
  const withFb = applyImport(mine, planImport(mine, { script: returned({ babcde2: note('x') }) }).ready).blocks;
  assert.ok(freshCopy(withFb.slice(0, 6)).every((b) => !('reviewNotes' in b)));
  assert.ok(freshCopy(withFb.slice(0, 6), { notes: 'none' }).every((b) => !('reviewNotes' in b)));
});

test('joining two lines keeps both lines’ reviewer notes', () => {
  const mine = script();
  const withFb = applyImport(mine, planImport(mine, { script: returned({ babcde5: note('a'), babcde6: note('b', 'Sam') }) }).ready).blocks;
  const r = backspaceAt(withFb, 5, 0, 0);
  const merged = r.blocks.find((b) => b.id === 'babcde5');
  assert.deepEqual(reviewEntries(merged).map((e) => e.text), ['a', 'b']);
  assert.deepEqual(mergeReviewNotes({}, {}), {});
});

test('Final Draft export never includes reviewer notes', () => {
  const mine = script();
  const withFb = applyImport(mine, planImport(mine, { script: returned({ babcde2: note('REVIEWERONLY') }) }).ready).blocks;
  assert.ok(!toFDX({ meta: {}, blocks: withFb }, { includeNotes: true }).includes('REVIEWERONLY'));
});

test('unplacedList names who, why and what', () => {
  const plan = planImport(script().slice(0, 4), { script: returned({ babcde5: note('about the gull', 'Dana') }) });
  const text = unplacedList(plan.missing, 'Harbor Light');
  assert.match(text, /Dana/);
  assert.match(text, /not in your script/);
  assert.match(text, /about the gull/);
  assert.match(text, /Harbor Light/);
});
