import test from 'node:test';
import assert from 'node:assert/strict';
import { anchorFor, applyAction, bringBack, bringBackScene, makeRestorer, restoreLine, sceneAnchorFor, waitingUnder, wholeSceneMissing } from '../src/lib/selectiveRestore.js';
import { diffScripts } from '../src/lib/scriptDiff.js';
import { splitScenes } from '../src/lib/sceneSync.js';

const blk = (n, type, text, extra = {}) => ({ id: `bsr${n}`, type, text, ...extra });
// The snapshot ("then"): three scenes.
const then = () => [
  blk(1, 'scene', 'INT. KITCHEN - DAY'),
  blk(2, 'action', 'Mara pockets the key without looking.', { marks: { b: [[0, 4]] } }),
  blk(3, 'character', 'MARA'),
  blk(4, 'dialogue', 'Don’t.'),
  blk(5, 'scene', 'EXT. DOCK - DAWN', { note: 'dock note', noteAt: 9 }),
  blk(6, 'action', 'Gulls wheel over the pier.'),
  blk(7, 'action', 'A rope creaks.', { note: 'rope', noteAt: 9, reviewNotes: [{ key: 'k', by: 'D', at: 1, text: 'x' }] }),
  blk(8, 'scene', 'INT. LIGHTHOUSE - NIGHT'),
  blk(9, 'action', 'The lamp turns.'),
];
// Your draft: the key line rewritten, the dock scene deleted, a new line added.
const now = () => [
  blk(1, 'scene', 'INT. KITCHEN - DAY'),
  blk(2, 'action', 'Mara pockets the key.'),
  blk(3, 'character', 'MARA'),
  blk(8, 'scene', 'INT. LIGHTHOUSE - NIGHT'),
  blk(9, 'action', 'The lamp turns.'),
  blk(10, 'action', 'The radio crackles, then dies.', { note: 'mine', noteAt: 3 }),
];
const frozen = (x) => JSON.stringify(x);

test('Restore this line replaces text, marks, type and dual flag together and nothing else', () => {
  const draft = now().map((b) => (b.id === 'bsr2' ? { ...b, note: 'keep me', noteAt: 7, noteDone: 8 } : b));
  const before = frozen(draft);
  const r = restoreLine(draft, then(), { srcId: 'bsr2', dstId: 'bsr2' });
  assert.equal(frozen(draft), before, 'the input is never mutated');
  const b = r.blocks.find((x) => x.id === 'bsr2');
  assert.equal(b.text, 'Mara pockets the key without looking.');
  assert.deepEqual(b.marks, { b: [[0, 4]] });
  assert.equal(b.note, 'keep me');
  assert.equal(b.noteDone, 8);
  assert.equal(r.blocks.length, draft.length);
  assert.equal(frozen(r.blocks.filter((x) => x.id !== 'bsr2')), frozen(draft.filter((x) => x.id !== 'bsr2')));
});

test('restoring a line removes marks the other side did not have (text and marks never disagree)', () => {
  const draft = [blk(1, 'scene', 'S'), blk(2, 'action', 'new words', { marks: { i: [[0, 3]] }, dual: true })];
  const source = [blk(1, 'scene', 'S'), blk(2, 'action', 'old words')];
  const b = restoreLine(draft, source, { srcId: 'bsr2', dstId: 'bsr2' }).blocks[1];
  assert.equal(b.text, 'old words');
  assert.equal('marks' in b, false);
  assert.equal('dual' in b, false);
});

test('a line already equal is reported, not written', () => {
  const r = restoreLine(then(), then(), { srcId: 'bsr3', dstId: 'bsr3' });
  assert.ok(r.error);
});

test('a heading and another kind of line never swap', () => {
  const draft = [blk(1, 'scene', 'S'), blk(2, 'action', 'text')];
  const source = [blk(1, 'scene', 'S'), blk(2, 'scene', 'A NEW SCENE')];
  assert.ok(restoreLine(draft, source, { srcId: 'bsr2', dstId: 'bsr2' }).error);
  const rows = diffScripts(source, draft).rows;
  const a = makeRestorer({ source, draft }).actionFor(rows.find((r) => r.kind === 'change'));
  assert.equal(a.disabled, true);
});

test('Bring back puts a deleted line after the nearest earlier line your draft still has, with its old id', () => {
  const r = bringBack(now(), then(), { id: 'bsr4' });
  assert.deepEqual(r.blocks.map((b) => b.id), ['bsr1', 'bsr2', 'bsr3', 'bsr4', 'bsr8', 'bsr9', 'bsr10']);
  assert.equal(r.blocks[3].text, 'Don’t.');
});

test('Bring back keeps the line out of the note machinery: no notes come with it', () => {
  const draft = [blk(1, 'scene', 'S1'), blk(8, 'scene', 'S8')];
  const source = [blk(1, 'scene', 'S1'), blk(7, 'action', 'A rope creaks.', { note: 'rope', noteAt: 9, noteLog: [{ t: 'a' }], noteDone: 4, noteBy: 'D', reviewNotes: [{ key: 'k' }] }), blk(8, 'scene', 'S8')];
  const b = bringBack(draft, source, { id: 'bsr7' }).blocks[1];
  for (const k of ['note', 'noteAt', 'noteLog', 'noteDone', 'noteBy', 'reviewNotes']) assert.equal(k in b, false, k);
  assert.equal(b.text, 'A rope creaks.');
});

test('a brought-back line takes a fresh id when its old one is taken', () => {
  const draft = [blk(1, 'scene', 'S1'), { id: 'bsr7', type: 'action', text: 'something else entirely' }];
  const source = [blk(1, 'scene', 'S1'), blk(6, 'action', 'before'), blk(7, 'action', 'A rope creaks.')];
  const r = bringBack(draft, source, { id: 'bsr6' });
  assert.equal(r.blocks[1].id, 'bsr6');
  const clash = bringBack(draft, [blk(1, 'scene', 'S1'), blk(7, 'action', 'A rope creaks.', { id: 'bsr7' })].map((b, i) => (i ? { ...b, id: 'bsr7' } : b)), { id: 'bsr7' });
  assert.ok(clash.error || new Set(clash.blocks.map((b) => b.id)).size === clash.blocks.length);
});

test('with no neighbour in common there is no place to put a line, and nothing is offered', () => {
  const draft = [blk(20, 'scene', 'X')];
  assert.equal(anchorFor(then(), draft, 'bsr4'), null);
  assert.ok(bringBack(draft, then(), { id: 'bsr4' }).error);
});

test('a line with no earlier neighbour goes before the next one', () => {
  const draft = [blk(3, 'character', 'MARA')];
  const source = [blk(2, 'action', 'first'), blk(3, 'character', 'MARA')];
  assert.deepEqual(anchorFor(source, draft, 'bsr2'), { before: 'bsr3' });
  assert.deepEqual(bringBack(draft, source, { id: 'bsr2' }).blocks.map((b) => b.id), ['bsr2', 'bsr3']);
});

test('a deleted scene comes back whole, at a scene boundary, never inside another scene', () => {
  const r = bringBackScene(now(), then(), { sceneId: 'bsr5', reuse: true });
  assert.deepEqual(r.blocks.map((b) => b.id), ['bsr1', 'bsr2', 'bsr3', 'bsr5', 'bsr6', 'bsr7', 'bsr8', 'bsr9', 'bsr10']);
  assert.equal(splitScenes(r.blocks).chunks.length, 3);
});

test('a scene brought back keeps its id only when asked, otherwise it is a new scene a card can never claim by name', () => {
  const fresh = bringBackScene(now(), then(), { sceneId: 'bsr5', reuse: false });
  const head = fresh.blocks.find((b) => b.text === 'EXT. DOCK - DAWN');
  assert.notEqual(head.id, 'bsr5');
  assert.equal(head.copied, true);
  const ids = fresh.blocks.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ['bsr5', 'bsr6', 'bsr7']) assert.equal(ids.includes(id), false);
});

test('a scene’s notes stay behind: it comes back as script only', () => {
  const r = bringBackScene(now(), then(), { sceneId: 'bsr5', reuse: true });
  for (const id of ['bsr5', 'bsr7']) {
    const b = r.blocks.find((x) => x.id === id);
    for (const k of ['note', 'noteAt', 'reviewNotes']) assert.equal(k in b, false);
  }
});

test('a scene whose lines are partly in your draft is not brought back whole', () => {
  const draft = now().concat([blk(6, 'action', 'Gulls wheel over the pier.')]);
  assert.equal(wholeSceneMissing(then(), draft, 'bsr5'), false);
  assert.ok(bringBackScene(draft, then(), { sceneId: 'bsr5' }).error);
});

test('a Copy-flagged heading keeps its flag when it comes back with its id', () => {
  const source = then().map((b) => (b.id === 'bsr5' ? { ...b, copied: true } : b));
  const r = bringBackScene(now(), source, { sceneId: 'bsr5', reuse: true });
  assert.equal(r.blocks.find((b) => b.id === 'bsr5').copied, true);
});

test('the first scene goes first, after any lead-in, when nothing before it is left', () => {
  const draft = [blk(20, 'transition', 'FADE IN:'), blk(5, 'scene', 'EXT. DOCK - DAWN'), blk(6, 'action', 'Gulls wheel over the pier.')];
  const source = [blk(20, 'transition', 'FADE IN:'), blk(1, 'scene', 'INT. KITCHEN - DAY'), blk(2, 'action', 'Mara.'), blk(5, 'scene', 'EXT. DOCK - DAWN'), blk(6, 'action', 'Gulls wheel over the pier.')];
  assert.deepEqual(sceneAnchorFor(source, draft, 'bsr1'), { afterId: null });
  const r = bringBackScene(draft, source, { sceneId: 'bsr1', reuse: true });
  assert.deepEqual(r.blocks.map((b) => b.id), ['bsr20', 'bsr1', 'bsr2', 'bsr5', 'bsr6']);
});

test('rows: changed lines, deleted lines and scenes offer actions; added lines and moves offer none', () => {
  const source = then();
  const draft = now();
  const rows = diffScripts(source, draft).rows;
  const rs = makeRestorer({ source, draft });
  const byText = (t) => rows.find((r) => (r.old?.text || r.new?.text) === t);
  assert.equal(rs.actionFor(byText('Mara pockets the key without looking.')).kind, 'line');
  assert.equal(rs.actionFor(byText('Don’t.')).kind, 'element');
  const scene = rs.actionFor(byText('EXT. DOCK - DAWN'));
  assert.equal(scene.kind, 'scene');
  assert.equal(scene.count, 3);
  assert.equal(scene.where, 'after scene 1');
  assert.equal(rs.actionFor(byText('Gulls wheel over the pier.')), null, 'covered by the scene’s own action');
  assert.equal(rs.actionFor(byText('The radio crackles, then dies.')), null, 'only in your draft: nothing offered');
  assert.equal(rs.actionFor(byText('INT. LIGHTHOUSE - NIGHT')), null);
});

test('Swap sides never changes the destination: the draft is always the one written to', () => {
  const source = then();
  const draft = now();
  const a = makeRestorer({ source, draft, swapped: false });
  const b = makeRestorer({ source, draft, swapped: true });
  const rowsA = diffScripts(source, draft).rows;
  const rowsB = diffScripts(draft, source).rows;
  const pick = (rows, t) => rows.find((r) => (r.old?.text || r.new?.text) === t && r.kind !== 'same');
  const x = a.actionFor(pick(rowsA, 'Don’t.'));
  const y = b.actionFor(pick(rowsB, 'Don’t.'));
  assert.equal(x.kind, y.kind);
  const r1 = applyAction(draft, source, x);
  const r2 = applyAction(draft, source, y);
  assert.equal(frozen(r1.blocks), frozen(r2.blocks));
  // and a line that exists only in the draft is never offered, whichever side it is on
  assert.equal(b.actionFor(pick(rowsB, 'The radio crackles, then dies.')), null);
  const ch = (rows, rs) => rs.actionFor(rows.find((r) => r.kind === 'change'));
  const c1 = applyAction(draft, source, ch(rowsA, a)).blocks;
  const c2 = applyAction(draft, source, ch(rowsB, b)).blocks;
  assert.equal(frozen(c1), frozen(c2));
  assert.equal(c1.find((q) => q.id === 'bsr2').text, 'Mara pockets the key without looking.');
});

test('a scene that only moved is shown as moved, with nothing to bring back', () => {
  const source = [blk(1, 'scene', 'A'), blk(2, 'action', 'a'), blk(3, 'scene', 'B'), blk(4, 'action', 'b')];
  const draft = [blk(3, 'scene', 'B'), blk(4, 'action', 'b'), blk(1, 'scene', 'A'), blk(2, 'action', 'a')];
  const rows = diffScripts(source, draft).rows;
  const rs = makeRestorer({ source, draft });
  const acts = rows.map((r) => rs.actionFor(r)).filter(Boolean);
  assert.ok(acts.every((a) => a.kind === 'moved' && a.disabled));
});

test('while Viewing or locked every action is disabled and says so', () => {
  const source = then();
  const draft = now();
  const rs = makeRestorer({ source, draft, blocked: 'Viewing' });
  const rows = diffScripts(source, draft).rows;
  const acts = rows.map((r) => rs.actionFor(r)).filter((a) => a && a.kind !== 'moved');
  assert.ok(acts.length >= 3);
  assert.ok(acts.every((a) => a.disabled && a.blocked));
  assert.ok(applyAction(draft, source, acts[0]).error);
});

test('other-script wording', () => {
  const source = then();
  const draft = now();
  const rs = makeRestorer({ source, draft, other: true });
  const rows = diffScripts(source, draft).rows;
  const labels = rows.map((r) => rs.actionFor(r)?.label).filter(Boolean);
  assert.deepEqual(new Set(labels), new Set(['Use this version', 'Add this line', 'Add scene…']));
});

test('property: any restore leaves every other element byte-for-byte as it was, and the script otherwise unchanged', () => {
  const source = then();
  const draft = now();
  const rs = makeRestorer({ source, draft });
  const rows = diffScripts(source, draft).rows;
  for (const row of rows) {
    const a = rs.actionFor(row);
    if (!a || a.disabled) continue;
    const before = frozen(draft);
    const r = applyAction(draft, source, a, { reuse: true });
    assert.equal(frozen(draft), before);
    assert.ok(r.blocks, a.label);
    const had = new Map(draft.map((b) => [b.id, frozen(b)]));
    let changed = 0;
    for (const b of r.blocks) if (had.get(b.id) !== frozen(b)) changed++;
    assert.equal(changed, r.count, `${a.label}: only the restored element(s) differ`);
    assert.ok(r.blocks.every((b) => b.id && b.type));
    assert.equal(new Set(r.blocks.map((b) => b.id)).size, r.blocks.length, 'ids stay unique');
    // everything the draft had is still there, in the same relative order
    const kept = r.blocks.filter((b) => had.has(b.id) && had.get(b.id) === frozen(b)).map((b) => b.id);
    const orig = draft.map((b) => b.id).filter((id) => kept.includes(id));
    assert.deepEqual(kept, orig);
  }
});

test('restoring every offered row, one by one with a fresh comparison each time, converges on the snapshot’s script text', () => {
  const source = then();
  let draft = now();
  for (let i = 0; i < 20; i++) {
    const rs = makeRestorer({ source, draft });
    const act = diffScripts(source, draft).rows.map((r) => rs.actionFor(r)).find((a) => a && !a.disabled);
    if (!act) break;
    const r = applyAction(draft, source, act, { reuse: true });
    assert.ok(r.blocks, act.label);
    draft = r.blocks;
  }
  const strip = (bl) => bl.map((b) => `${b.type}:${b.text}`);
  // everything from the snapshot is back; the one line only the draft had stays
  for (const s of strip(source)) assert.ok(strip(draft).includes(s), s);
  assert.ok(strip(draft).includes('action:The radio crackles, then dies.'));
});

test('what waits under a deleted scene’s id is read, never changed', () => {
  const production = {
    version: 1,
    scenes: { bsr5: { extras: [], props: ['key', 'rope', 'lamp'], wardrobe: ['coat'], vehicles: [], notes: '' } },
    schedule: { days: [{ id: 'd1', sceneIds: ['bsr1'] }, { id: 'd2', sceneIds: [] }, { id: 'd3', sceneIds: ['bsr5'] }], pagesTarget: 5 },
  };
  const beats = [{ id: 'c1', title: '2. EXT. DOCK - DAWN', sceneId: 'bsr5' }, { id: 'c2', title: 'Free card' }];
  const before = frozen({ production, beats });
  const w = waitingUnder('bsr5', { production, beats });
  assert.equal(w.breakdown, '3 props, 1 wardrobe item');
  assert.equal(w.day, 'Day 3');
  assert.equal(w.card, '2. EXT. DOCK - DAWN');
  assert.equal(frozen({ production, beats }), before);
  const none = waitingUnder('bsr1', { production, beats });
  assert.deepEqual(none, { breakdown: null, day: 'Day 1', card: null });
});
