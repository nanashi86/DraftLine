import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NO_PARTS, SHARE_PARTS, createSharedCopy, serializeSharedCopy, shareCounts } from '../src/lib/shareCopy.js';
import { parseBackup, serializeBackup, createBackup } from '../src/lib/backup.js';
import { parseFountain } from '../src/lib/fountain.js';
import { toDoc, toRecord } from '../src/lib/projectStorage.js';
import { createRevision, revisionRecord } from '../src/lib/revisions.js';

// Every private or optional thing carries a marker, wherever it lives, so a scan finds any leak.
const M = { notes: 'MARK_NOTE', noteLog: 'MARK_NOTELOG', snapshots: 'MARK_SNAP', bible: 'MARK_BIBLE', board: 'MARK_BOARD', production: 'MARK_PROD' };
const markersFor = {
  notes: [M.notes, M.noteLog],
  snapshots: [M.snapshots],
  bible: [M.bible],
  board: [M.board],
  production: [M.production],
};
const ORIGINAL_ID = 'ORIGINAL-PROJECT-ID';

function fixture() {
  const blocks = [
    { id: 'b1', type: 'scene', text: 'INT. KITCHEN - DAY', note: `${M.notes} one`, noteAt: 5, noteLog: [{ at: 1, text: M.noteLog }] },
    { id: 'b2', type: 'action', text: 'She waits.', note: '', noteAt: 6 },
    { id: 'b3', type: 'dialogue', text: 'Hello.' },
  ];
  const doc = {
    blocks,
    meta: { title: 'Shared Test', author: 'Eric', contact: 'private@example.com' },
    beats: [{ id: 'c1', title: `${M.board} card`, synopsis: 's', act: 0, sceneId: 'b1' }],
    characters: [{ id: 'ch1', name: `${M.bible} Ana` }],
    storyNotes: { sections: [{ id: 'n1', title: 'Logline', body: `${M.bible} logline` }] },
    storyDna: { answers: { a: `${M.bible} dna` } },
    production: { version: 1, scenes: { b1: { extras: [], props: [`${M.production} prop`], wardrobe: [], vehicles: [], notes: '' } } },
    pages: 1,
  };
  const snapBlocks = [
    { id: 'b1', type: 'scene', text: 'INT. OLD - DAY', note: `${M.notes} in snapshot`, noteLog: [{ at: 1, text: M.noteLog }] },
    { id: 'b9', type: 'action', text: `${M.snapshots} earlier text` },
  ];
  const snap = createRevision({ ...doc, blocks: snapBlocks, meta: { ...doc.meta, title: `${M.snapshots} old title` } }, { label: `${M.snapshots} label`, pages: 1 });
  const rec = toRecord({ ...doc, id: ORIGINAL_ID, revisions: [snap] });
  rec.isLocked = true;
  rec.viewOnly = true;
  rec.someFutureField = { secret: 'FUTURE' };
  return rec;
}

const combos = [];
for (let i = 0; i < 32; i += 1) combos.push(Object.fromEntries(SHARE_PARTS.map((p, k) => [p, !!(i & (1 << k))])));

describe('Share a Copy: nothing unchosen survives, in any combination', () => {
  for (const parts of combos) {
    const name = SHARE_PARTS.filter((p) => parts[p]).join('+') || 'nothing optional';
    it(`includes ${name}`, () => {
      const rec = fixture();
      const text = serializeSharedCopy(rec, parts, { appVersion: '1.0.0' });
      for (const p of SHARE_PARTS) {
        for (const m of markersFor[p]) {
          // snapshots that go carry whatever else was ticked; a snapshot's own marker needs snapshots on
          assert.equal(text.includes(m), !!parts[p], `${m} should ${parts[p] ? '' : 'not '}be in the file`);
        }
      }
      for (const never of [ORIGINAL_ID, 'FUTURE', 'private@example.com'.length ? 'MARK_NEVER' : '', '"isLocked"', '"viewOnly"', 'someFutureField']) {
        if (never) assert.ok(!text.includes(never), `${never} must not be in a shared copy`);
      }
      const parsed = parseBackup(text); // a normal, readable .draftline
      assert.notEqual(parsed.record.id, ORIGINAL_ID);
      assert.equal(parsed.record.script.length, 3);
      assert.equal(parsed.record.script[2].text, 'Hello.');
    });
  }

  it('snapshots included while margin notes, Bible, Board and Plan are left out: still clean inside', () => {
    const data = createSharedCopy(fixture(), { ...NO_PARTS, snapshots: true });
    const [snap] = data.project.revisions;
    assert.equal(snap.script.length, 2);
    assert.ok(snap.script.every((b) => !('note' in b) && !('noteAt' in b) && !('noteLog' in b)));
    assert.deepEqual(snap.characters, []);
    assert.deepEqual(snap.beatBoard, []);
    assert.equal(snap.storyDna, undefined);
    assert.equal(snap.storyNotes, undefined);
    assert.equal(snap.production, undefined);
    // and it still restores as a valid snapshot
    assert.equal(toDoc(revisionRecord(snap)).blocks.length, 2);
  });

  it('an included snapshot keeps exactly the parts that were chosen', () => {
    const data = createSharedCopy(fixture(), { ...NO_PARTS, snapshots: true, notes: true, bible: true });
    const [snap] = data.project.revisions;
    assert.ok(snap.script[0].note.includes(M.notes));
    assert.equal(snap.characters.length, 1);
    assert.deepEqual(snap.beatBoard, []);
  });
});

describe('Share a Copy: the file', () => {
  it('has a new id each time, fresh timestamps, no lock, and provenance without the original id', () => {
    const rec = fixture();
    const a = createSharedCopy(rec, NO_PARTS, { now: new Date('2026-12-01T00:00:00Z') });
    const b = createSharedCopy(rec, NO_PARTS);
    assert.notEqual(a.project.id, b.project.id);
    assert.notEqual(a.project.id, rec.id);
    assert.equal(a.project.createdAt, Date.parse('2026-12-01T00:00:00Z'));
    assert.equal(a.project.isLocked, undefined);
    assert.equal(a.project.viewOnly, undefined);
    assert.deepEqual(Object.keys(a.sharedFrom).sort(), ['app', 'at']);
    assert.ok(!JSON.stringify(a.sharedFrom).includes(rec.id));
  });

  it('keeps the script, title page and formatting, and drops the glossary and Final Draft notes setting', () => {
    const rec = fixture();
    rec.titleFont = 'Courier Prime';
    rec.showSceneNumbers = true;
    rec.fdxIncludeNotes = true;
    const data = createSharedCopy(rec, NO_PARTS);
    assert.equal(data.project.title, 'Shared Test');
    assert.equal(data.project.author, 'Eric');
    assert.equal(data.project.titleFont, 'Courier Prime');
    assert.equal(data.project.showSceneNumbers, true);
    assert.equal(data.project.fdxIncludeNotes, false);
    assert.equal(data.dictionary, undefined);
    assert.equal(data.board, undefined);
  });

  it('board act view only travels with the Board; cards stay linked to their scenes', () => {
    const rec = fixture();
    assert.equal(createSharedCopy(rec, NO_PARTS, { actMode: 4 }).board, undefined);
    const withBoard = createSharedCopy(rec, { ...NO_PARTS, board: true }, { actMode: 4 });
    assert.deepEqual(withBoard.board, { actMode: 4 });
    const card = withBoard.project.beats[0];
    assert.ok(withBoard.project.script.some((b) => b.id === card.sceneId));
  });

  it('Production and Bible round-trip with their internal links when included', () => {
    const data = createSharedCopy(fixture(), { ...NO_PARTS, production: true, bible: true });
    const parsed = parseBackup(JSON.stringify(data));
    assert.ok(parsed.record.script.some((b) => b.id === 'b1'));
    assert.ok(Object.keys(parsed.record.production.scenes).every((id) => parsed.record.script.some((b) => b.id === id)));
    assert.equal(parsed.record.characters[0].id, 'ch1');
  });

  it('never changes the original record', () => {
    const rec = fixture();
    const before = JSON.stringify(rec);
    createSharedCopy(rec, NO_PARTS);
    createSharedCopy(rec, { notes: true, snapshots: true, bible: true, board: true, production: true });
    assert.equal(JSON.stringify(rec), before);
  });

  it('Backup Project is still complete: notes, snapshots, glossary and unknown fields', () => {
    const rec = fixture();
    const text = serializeBackup(rec, { dictionary: { x: { label: 'y' } }, actMode: 3 });
    for (const m of Object.values(M)) assert.ok(text.includes(m), `${m} must be in a full backup`);
    assert.ok(text.includes(ORIGINAL_ID) && text.includes('someFutureField') && text.includes('"dictionary"'));
    assert.deepEqual(createBackup(rec, {}).project, JSON.parse(JSON.stringify(rec)));
  });
});

describe('Share a Copy: script elements', () => {
  it('keeps every supported field (text, marks, dual dialogue, older underline) and drops unnamed ones', () => {
    const rec = fixture();
    rec.script = [
      { id: 'x1', type: 'character', text: 'ANA', dual: true },
      { id: 'x2', type: 'dialogue', text: 'Hi there', marks: { b: [[0, 2]] }, underline: [[3, 5]], futurePrivate: 'FUTURE_BLOCK', note: 'n', noteAt: 1, noteLog: [] },
    ];
    const off = createSharedCopy(rec, NO_PARTS).project.script;
    assert.deepEqual(off[0], { id: 'x1', type: 'character', text: 'ANA', dual: true });
    assert.deepEqual(off[1], { id: 'x2', type: 'dialogue', text: 'Hi there', marks: { b: [[0, 2]] }, underline: [[3, 5]] });
    const on = createSharedCopy(rec, { ...NO_PARTS, notes: true }).project.script[1];
    assert.equal(on.note, 'n');
    assert.ok(!JSON.stringify(on).includes('FUTURE_BLOCK'));
  });
  it('a real parsed script (marks, dual dialogue, notes) comes through unchanged', () => {
    const text = readFileSync(new URL('./browser/stripboard-fixture.fountain', import.meta.url), 'utf8');
    const blocks = parseFountain(text).blocks.map((b, i) => (i === 1 ? { ...b, note: 'keep me', noteAt: 2, noteLog: [{ at: 1, text: 'old' }] } : b));
    const rec = fixture();
    rec.script = blocks;
    const out = createSharedCopy(rec, { ...NO_PARTS, notes: true }).project.script;
    assert.deepEqual(out, JSON.parse(JSON.stringify(blocks)));
  });
});

describe('Share a Copy: counts and wiring', () => {
  it('counts what the script has', () => {
    const c = shareCounts(fixture());
    assert.equal(c.notes, 1); // an empty note is not a note
    assert.equal(c.snapshots, 1);
    assert.equal(c.characters, 1);
    assert.equal(c.cards, 1);
    assert.equal(c.bible && c.production, true);
    const none = shareCounts(toRecord({ id: 'x', blocks: [{ id: 'a', type: 'action', text: 'x' }] }));
    assert.deepEqual([none.notes, none.snapshots, none.cards, none.bible, none.production], [0, 0, 0, false, false]);
  });

  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  it('File menu: Share a Copy… follows Backup Project; the dialog starts with nothing ticked and remembers nothing', () => {
    const tb = read('lib/toolbar.js');
    assert.ok(/Backup Project[^\n]*\n\s*\{ label: 'Share a Copy…'/.test(tb));
    const modal = read('components/ShareCopyModal.jsx');
    assert.ok(/useState\(\{ \.\.\.NO_PARTS \}\)/.test(modal));
    assert.ok(!/localStorage|setSetting|setMeta/.test(modal));
    assert.ok(modal.includes('Your screenplay, title page and formatting are always included. Choose what else to share. Your original project stays unchanged.'));
    const app = read('App.jsx');
    const share = app.slice(app.indexOf('const downloadShare'), app.indexOf('// ---- Snapshots (Revisions)'));
    assert.ok(!/setLastBackups|recordBackup/.test(share), 'sharing is not a backup');
  });
});
