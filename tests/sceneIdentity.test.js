// Durable scene identity (Phase 6): a heading made by Copy / Duplicate Scene carries `copied: true`, so a Scene
// Board card whose scene was deleted never relinks to that copy by heading text. The flag is a plain block
// field; these tests follow it through every path a script takes, and show ordinary recovery is untouched.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedCopy, NO_PARTS } from '../src/lib/shareCopy.js';
import { createBackup, parseBackup, serializeBackup } from '../src/lib/backup.js';
import { toDoc, toRecord } from '../src/lib/projectStorage.js';
import { createRevision, revisionRecord } from '../src/lib/revisions.js';
import { freshCopy, insertScene, removeScene, sceneBlocks } from '../src/lib/sceneOps.js';
import { relinkSceneCards } from '../src/lib/sceneSync.js';
import { normalizeBeats } from '../src/lib/beats.js';

const B = (id, type, text, extra = {}) => ({ id, type, text, ...extra });
const base = () => [B('s1', 'scene', 'INT. HOUSE - DAY'), B('a1', 'action', 'One.', { note: 'private note', noteAt: 3, noteLog: [{ at: 1, text: 'old' }] }), B('s2', 'scene', 'EXT. YARD - DAY'), B('a2', 'action', 'Two.')];
const card = (sceneId) => ({ id: 'c1', title: '1. INT. HOUSE - DAY', synopsis: 'S', act: 0, tags: ['plot'], sceneId });
// the other scene has its own card, as in a script whose Board is built (so position can't pair the stale one with it)
const card2 = () => ({ id: 'c2', title: '2. EXT. YARD - DAY', synopsis: 'S2', act: 0, tags: ['plot'], sceneId: 's2' });
const board = () => [card('s1'), card2()];
// duplicate scene 1, then delete the original: the Board card is left "Scene removed"
const afterDuplicateAndDelete = () => {
  const bl = base();
  const copy = freshCopy(sceneBlocks(bl, 's1'));
  return { blocks: removeScene(insertScene(bl, copy, 's1'), 's1'), copyId: copy[0].id };
};
const stays = (blocks) => { const b = board(); return relinkSceneCards(b, blocks) === b; };
const record = (blocks, extra = {}) => toRecord({ id: 'p1', blocks, meta: { title: 'T' }, beats: board(), pages: 1, ...extra });

describe('scene identity: the flag', () => {
  it('only the copy’s heading is flagged, and a duplicate of a copy is flagged too', () => {
    const copy = freshCopy(sceneBlocks(base(), 's1'));
    assert.deepEqual(copy.map((b) => b.copied), [true, undefined]);
    const again = freshCopy(copy);
    assert.equal(again[0].copied, true);
  });
  it('identical headings: the card stays unlinked, with or without a reload', () => {
    const { blocks } = afterDuplicateAndDelete();
    assert.ok(stays(blocks));
    assert.ok(stays(JSON.parse(JSON.stringify(blocks))));
  });
  it('saving and reloading (toRecord → toDoc) keeps it, so protection holds after a reload', () => {
    const { blocks, copyId } = afterDuplicateAndDelete();
    const doc = toDoc(JSON.parse(JSON.stringify(record(blocks))));
    assert.equal(doc.blocks.find((b) => b.id === copyId).copied, true);
    assert.equal(doc.beats.length, 2);
    assert.equal(relinkSceneCards(doc.beats, doc.blocks), doc.beats);
  });
  it('a backup keeps it through write and read, and restoring it still protects the Board', () => {
    const { blocks, copyId } = afterDuplicateAndDelete();
    const parsed = parseBackup(serializeBackup(record(blocks), { appVersion: 't' }));
    assert.equal(parsed.record.script.find((b) => b.id === copyId).copied, true);
    assert.ok(stays(toDoc(parsed.record).blocks));
  });
  it('a snapshot keeps it, and restoring the snapshot keeps the protection', () => {
    const { blocks, copyId } = afterDuplicateAndDelete();
    const snap = createRevision({ blocks, meta: { title: 'T' }, beats: board(), characters: [], production: undefined, pages: 1 }, { label: 'x', pages: 1 });
    const restored = toDoc(revisionRecord(snap));
    assert.equal(restored.blocks.find((b) => b.id === copyId).copied, true);
    assert.ok(stays(restored.blocks));
  });
  it('undo and redo are the blocks themselves, so the flag comes and goes with the copy', () => {
    const bl = base();
    const copy = freshCopy(sceneBlocks(bl, 's1'));
    const pasted = insertScene(bl, copy, 's1'); // redo state
    assert.equal(pasted.filter((b) => b.copied).length, 1);
    assert.equal(bl.filter((b) => b.copied).length, 0); // undo state
  });
  it('a card made for the copy later (Import Scenes) keeps the exact-id link', () => {
    const { copyId } = afterDuplicateAndDelete();
    const blocks = insertScene(base(), freshCopy(sceneBlocks(base(), 's1')), 's1');
    const own = blocks.find((b) => b.copied).id;
    const beats = normalizeBeats([card('s1'), card2(), { ...card(own), id: 'c3' }]);
    assert.equal(relinkSceneCards(beats, blocks), beats);
    assert.ok(copyId);
  });
  it('existing projects are unaffected: unflagged scripts relink exactly as before', () => {
    const rebuilt = base().map((b) => (b.id === 's1' ? { ...b, id: 'new1' } : b));
    assert.equal(relinkSceneCards(board(), rebuilt)[0].sceneId, 'new1');
  });
});

describe('scene identity: Share a Copy', () => {
  const rec = () => {
    const { blocks } = afterDuplicateAndDelete();
    return record(blocks, { storyNotes: undefined });
  };
  it('keeps the flag (and nothing else new), so a shared project with its Board is as protected as the original', () => {
    const data = createSharedCopy(rec(), { ...NO_PARTS, board: true });
    const script = data.project.script;
    assert.equal(script.filter((b) => b.copied === true).length, 1);
    const keys = new Set(script.flatMap((b) => Object.keys(b)));
    assert.deepEqual([...keys].sort(), ['copied', 'id', 'text', 'type']);
    const doc = toDoc(data.project);
    assert.ok(stays(doc.blocks));
  });
  it('the privacy safeguards are intact: notes, history and the private note text still never travel unless chosen', () => {
    const bl = base();
    const copy = freshCopy(sceneBlocks(bl, 's1'), { notes: 'current' });
    const withNotes = record(insertScene(bl, copy, 's1'));
    const text = JSON.stringify(createSharedCopy(withNotes, NO_PARTS));
    for (const leak of ['private note', 'noteLog', 'noteAt', 'old']) assert.ok(!text.includes(`"${leak}"`) && !text.includes(leak === 'private note' ? leak : `"${leak}"`), leak);
    assert.ok(text.includes('"copied":true'));
  });
  it('the flag is a content-free boolean', () => {
    const copy = freshCopy(sceneBlocks(base(), 's1'));
    assert.strictEqual(copy[0].copied, true);
    assert.equal(createBackup(record(insertScene(base(), copy, 's1'))).project.script.find((b) => b.copied).copied, true);
  });
});
