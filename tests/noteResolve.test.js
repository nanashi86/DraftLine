// Phase 7A: resolve / reopen margin notes, the Open / Resolved views, and the optional signature.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  adjacentNote, cleanSignature, endNoteSession, hasNote, isResolved, noteCounts, notedLines, reopenNote, resolveNote,
  restoreNoteVersion, setNoteText, startNote, withoutNote,
} from '../src/lib/editorialNotes.js';
import { toFDX } from '../src/lib/fdx.js';
import { toFountain } from '../src/lib/fountain.js';
import { createSharedCopy, NO_PARTS, shareCounts } from '../src/lib/shareCopy.js';
import { createBackup, parseBackup } from '../src/lib/backup.js';
import { createRevision, revisionRecord } from '../src/lib/revisions.js';
import { freshCopy } from '../src/lib/sceneOps.js';
import { backspaceAt } from '../src/lib/editing.js';

// Backspace at the start of line b joins it onto line a (a keeps its type, notes merge).
const joinBlocks = (a, b) => backspaceAt([a, b], 1, 0, 0).blocks[0];

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const B = (id, type, text, extra = {}) => ({ id, type, text, ...extra });
const script = () => [
  B('s1', 'scene', 'INT. KITCHEN - NIGHT', { note: 'Add a season cue.', noteAt: 10, noteDone: 50, noteBy: 'Dana', noteLog: [{ at: 5, text: 'Season?' }] }),
  B('a1', 'action', 'Mara pockets the key.', { note: 'Cut “without looking”?', noteAt: 20 }),
  B('d1', 'dialogue', 'I owe you nothing.', { note: 'Say less.', noteAt: 30, noteBy: 'Eli' }),
  B('a2', 'action', 'A plain line.'),
];
const record = (blocks = script()) => ({ id: 'p1', title: 'Harbor Light', script: blocks, beats: [], characters: [], revisions: [] });

describe('7A: resolving and reopening', () => {
  it('resolve stamps noteDone and keeps the text, history, time and signature', () => {
    const b = script()[1];
    const r = resolveNote(b, 99);
    assert.equal(r.noteDone, 99);
    assert.equal(isResolved(r), true);
    assert.equal(r.note, b.note);
    assert.equal(r.noteAt, b.noteAt);
    assert.equal(r.text, b.text, 'the script text is never touched');
  });
  it('resolving keeps the whole history and signature, and reopen removes only the state', () => {
    const b = script()[0];
    assert.equal(b.noteLog.length, 1);
    const o = reopenNote(b);
    assert.equal('noteDone' in o, false);
    assert.deepEqual(o.noteLog, b.noteLog);
    assert.equal(o.noteBy, 'Dana');
    assert.equal(o.note, b.note);
    assert.equal(reopenNote(o), o, 'reopening an open note changes nothing');
  });
  it('an empty or already-resolved note is not changed; a line without a note is not a note', () => {
    const empty = B('x', 'action', 't', { note: '  ' });
    assert.equal(resolveNote(empty), empty);
    const done = script()[0];
    assert.equal(resolveNote(done), done);
    const plain = B('y', 'action', 't');
    assert.equal(resolveNote(plain), plain);
    assert.equal(isResolved(plain), false);
  });
  it('editing a resolved note does not reopen it, and restoring a version keeps its state', () => {
    const b = script()[0];
    const e = setNoteText(b, 'Add a season cue and a date.', 60);
    assert.equal(e.noteDone, 50);
    const ended = endNoteSession(e, b.note, 61);
    assert.equal(ended.noteDone, 50);
    const back = restoreNoteVersion(ended, 0, 70);
    assert.equal(back.noteDone, 50);
  });
  it('deleting a note removes its resolved state and signature with it', () => {
    const gone = setNoteText(script()[0], null);
    for (const k of ['note', 'noteAt', 'noteLog', 'noteDone', 'noteBy']) assert.equal(k in gone, false, k);
    assert.deepEqual(withoutNote(script()[0]), { id: 's1', type: 'scene', text: 'INT. KITCHEN - NIGHT' });
  });
});

describe('7A: counts, lists and navigation (Open / Resolved)', () => {
  it('counts are notes, one per annotated line: open and resolved', () => {
    assert.deepEqual(noteCounts(script()), { open: 2, resolved: 1 });
    assert.deepEqual(noteCounts([B('a', 'action', 'x'), B('b', 'action', 'y', { note: '' })]), { open: 0, resolved: 0 }, 'a blank note being written is not counted');
  });
  it('notedLines says which are resolved and who signed', () => {
    const lines = notedLines(script());
    assert.deepEqual(lines.map((l) => [l.id, l.done, l.by]), [['s1', true, 'Dana'], ['a1', false, ''], ['d1', false, 'Eli']]);
    assert.equal(lines[0].doneAt, 50);
    assert.equal(lines[1].doneAt, null);
  });
  it('‹ › walk only the chosen list, wrapping', () => {
    const b = script();
    assert.equal(adjacentNote(b, 'a1', 1, 'open'), 'd1');
    assert.equal(adjacentNote(b, 'd1', 1, 'open'), 'a1');
    assert.equal(adjacentNote(b, 's1', 1, 'resolved'), 's1');
    assert.equal(adjacentNote(b, 'a1', 1, 'resolved'), 's1', 'from a note outside the list, the first of the list');
    assert.equal(adjacentNote(b, 'a1', 1), 'd1', 'default is every note, as before');
    assert.equal(adjacentNote([B('z', 'action', 'x')], 'z', 1, 'open'), null);
  });
  it('after resolving the last open note there is nothing to move on to', () => {
    const b = script().map((x) => (x.id === 'a1' || x.id === 'd1' ? resolveNote(x, 1) : x));
    assert.equal(adjacentNote(b, 'a1', 1, 'open'), null);
  });
});

describe('7A: optional signature', () => {
  it('cleaned to one short line; blank means unsigned', () => {
    assert.equal(cleanSignature('  Dana   R.  '), 'Dana R.');
    assert.equal(cleanSignature('x'.repeat(100)).length, 40);
    assert.equal(cleanSignature('   '), '');
    assert.equal(cleanSignature(null), '');
  });
  it('a new note is signed only when a name is set, once, at creation', () => {
    const b = B('a', 'action', 'x');
    assert.equal('noteBy' in startNote(b, { by: '' }), false, 'no name: nothing is written');
    assert.equal(startNote(b, { by: ' Dana ' }).noteBy, 'Dana');
  });
  it('nothing after creation rewrites a signature: not editing, quoting, restoring a version, ending a session or resolving', () => {
    const signed = { ...startNote(B('a', 'action', 'x y'), { by: 'Dana', now: 1 }), noteLog: [{ at: 0, text: 'older' }] };
    const unsigned = B('u', 'action', 'x', { note: 'mine', noteAt: 1 });
    for (const b of [signed, unsigned]) {
      const had = b.noteBy;
      const same = (n) => assert.equal(n.noteBy, had, JSON.stringify(n));
      same(setNoteText(b, 'edited', 5));
      same(startNote(b, { quote: 'x', by: 'Eli', now: 6 }));
      same(startNote(b, { by: 'Eli' }));
      same(endNoteSession(setNoteText(b, 'edited', 5), b.note, 7));
      same(restoreNoteVersion(b.noteLog ? b : { ...b, noteLog: [{ at: 0, text: 'older' }] }, 0, 8));
      same(resolveNote(b, 9));
      same(reopenNote(resolveNote(b, 9)));
    }
    assert.equal('noteBy' in setNoteText(unsigned, 'edited'), false, 'an unsigned note stays unsigned when edited after a name is set');
  });
  it('changing or removing the name on this device only changes the saved name: no code path rewrites notes', () => {
    const app = read('App.jsx');
    assert.match(app, /const signNotes = useCallback\(\(name\) => setNoteSig\(saveSignature\(name\)\), \[\]\);/);
    assert.ok(!/setNoteText\([^)]*noteSig/.test(app), 'editing a note never passes the name');
    const uses = app.match(/noteSig/g) || [];
    // declared, read when a note is started (and its dependency), and the setter: nothing else
    assert.ok(uses.length <= 5, `noteSig used ${uses.length} times`);
    assert.equal((app.match(/by: noteSig/g) || []).length, 1, 'read in one place: starting a note');
    assert.ok(!/set\([^;]*noteBy/.test(app), 'no bulk write to noteBy in App');
  });
  it('existing notes are never relabelled by setting a name later', () => {
    const b = script()[1];
    assert.equal('noteBy' in b, false);
    assert.equal(startNote(b), b);
  });
});

describe('7A: where resolved notes go', () => {
  const cut = (xml) => (xml.match(/<ScriptNote ID=/g) || []).length;
  it('Final Draft: resolved notes stay out even when notes are included; open ones go', () => {
    const doc = { meta: {}, blocks: script() };
    const xml = toFDX(doc, { includeNotes: true });
    assert.equal(cut(xml), 2);
    assert.ok(!xml.includes('season cue'));
    assert.ok(xml.includes('Say less.'));
    assert.equal(cut(toFDX(doc, { includeNotes: false })), 0);
    const allDone = { meta: {}, blocks: script().map((b) => (hasNote(b) ? resolveNote(b, 1) : b)) };
    assert.equal(cut(toFDX(allDone, { includeNotes: true })), 0);
  });
  it('never in Fountain or PDF text, resolved or not', () => {
    const f = toFountain({ meta: {}, blocks: script() });
    assert.ok(!/season cue|Say less/.test(f));
  });
  it('Backup Project keeps resolved notes, their history and the signature in full', () => {
    const b = createBackup(record(), {});
    const back = parseBackup(JSON.stringify(b)).record.script[0];
    assert.equal(back.noteDone, 50);
    assert.equal(back.noteBy, 'Dana');
    assert.deepEqual(back.noteLog, [{ at: 5, text: 'Season?' }]);
  });
  it('snapshots keep them, and restoring one brings them back', () => {
    const rev = createRevision({ blocks: script(), meta: {}, beats: [], characters: [] }, { label: 's', now: 1 });
    assert.equal(rev.script[0].noteDone, 50);
    assert.deepEqual(rev.script[0].noteLog, [{ at: 5, text: 'Season?' }]);
    assert.equal(revisionRecord(rev).script[0].noteDone, 50);
    assert.equal(rev.script[2].noteBy, 'Eli');
  });
  it('Share a Copy: with notes ticked they travel with their state and signature; with notes off none do', () => {
    const on = createSharedCopy(record(), { ...NO_PARTS, notes: true }).project.script;
    assert.equal(on[0].noteDone, 50);
    assert.equal(on[0].noteBy, 'Dana');
    assert.equal(on[0].noteLog.length, 1);
    const off = createSharedCopy(record(), NO_PARTS).project.script;
    for (const b of off) for (const k of ['note', 'noteAt', 'noteLog', 'noteDone', 'noteBy']) assert.equal(k in b, false, `${b.id}.${k}`);
    assert.ok(!JSON.stringify(createSharedCopy(record(), NO_PARTS)).includes('Dana'));
  });
  it('a snapshot in a shared copy follows the same option', () => {
    const rec = record();
    rec.revisions = [createRevision({ blocks: script(), meta: {}, beats: [], characters: [] }, { label: 's', now: 1 })];
    const off = createSharedCopy(rec, { ...NO_PARTS, snapshots: true }).project.revisions[0].script;
    assert.ok(!JSON.stringify(off).includes('Dana') && !JSON.stringify(off).includes('noteDone'));
    const on = createSharedCopy(rec, { ...NO_PARTS, snapshots: true, notes: true }).project.revisions[0].script;
    assert.equal(on[0].noteDone, 50);
  });
  it('notes left out of a shared copy take everything with them: resolved state, signature and history, snapshots included, whatever else is ticked', () => {
    const marked = [
      B('s1', 'scene', 'INT. A - DAY', { note: 'MARK_TEXT_RESOLVED', noteAt: 1, noteDone: 2, noteBy: 'MARK_SIGNER', noteLog: [{ at: 0, text: 'MARK_HISTORY' }] }),
      B('a1', 'action', 'One.', { note: 'MARK_TEXT_OPEN', noteAt: 3, noteBy: 'MARK_SIGNER_TWO', noteLog: [{ at: 2, text: 'MARK_HISTORY_TWO' }] }),
    ];
    const rec = { ...record(marked), storyNotes: {}, storyDna: {} };
    rec.revisions = [createRevision({ blocks: marked, meta: {}, beats: [], characters: [] }, { label: 'snap', now: 1 })];
    const keys = ['MARK_TEXT_RESOLVED', 'MARK_SIGNER', 'MARK_HISTORY', 'MARK_TEXT_OPEN', 'noteDone', 'noteBy', 'noteLog', 'noteAt', '"note"'];
    for (const parts of [NO_PARTS, { ...NO_PARTS, snapshots: true }, { notes: false, snapshots: true, bible: true, board: true, production: true }]) {
      const json = JSON.stringify(createSharedCopy(rec, parts));
      for (const k of keys) assert.ok(!json.includes(k), `${k} leaked with ${JSON.stringify(parts)}`);
    }
    const on = JSON.stringify(createSharedCopy(rec, { ...NO_PARTS, snapshots: true, notes: true }));
    for (const k of ['MARK_TEXT_RESOLVED', 'MARK_SIGNER', 'MARK_HISTORY', 'noteDone']) assert.ok(on.includes(k), `${k} should travel when notes are ticked`);
  });
  it('the Share dialog counts signed notes so it can say they go with the copy', () => {
    assert.equal(shareCounts(record()).signedNotes, 2);
    assert.match(read('components/ShareCopyModal.jsx'), /Names you signed notes with go with them/);
  });
  it('Copy Scene within a script keeps resolved state and signature but not history; into another script, none', () => {
    const same = freshCopy(script().slice(0, 1), { notes: 'current' })[0];
    assert.equal(same.noteDone, 50);
    assert.equal(same.noteBy, 'Dana');
    assert.equal('noteLog' in same, false);
    const cross = freshCopy(script().slice(0, 1), { notes: 'none' })[0];
    for (const k of ['note', 'noteAt', 'noteDone', 'noteBy', 'noteLog']) assert.equal(k in cross, false, k);
  });
  it('joining two lines never hides an open note under a resolved one', () => {
    const a = B('a', 'action', 'One. ', { note: 'A', noteDone: 5 });
    const open = B('b', 'action', 'Two.', { note: 'B' });
    assert.equal('noteDone' in joinBlocks(a, open), false);
    const done = B('c', 'action', 'Two.', { note: 'B', noteDone: 9 });
    assert.equal(joinBlocks(a, done).noteDone, 9);
    assert.equal(joinBlocks(a, B('d', 'action', 'Two.')).noteDone, 5);
    assert.equal(joinBlocks(B('e', 'action', 'One. '), done).noteDone, 9, 'a lone resolved note stays resolved');
  });
});

describe('7A: interface wiring', () => {
  const drawer = read('components/NotesDrawer.jsx');
  const app = read('App.jsx');
  it('the drawer has an Open / Resolved control only once something is resolved', () => {
    assert.match(drawer, /\{\(resolvedCount > 0 \|\| shown === 'resolved'\) && \(/);
    assert.match(drawer, /Open · \{openCount\}/);
    assert.match(drawer, /Resolved · \{resolvedCount\}/);
  });
  it('Resolve / Reopen buttons call the App handlers', () => {
    assert.match(drawer, /onReopen\(current\.id\)/);
    assert.match(drawer, /onResolve\(current\.id\)/);
    assert.match(app, /onResolve=\{resolveNoteById\}/);
    assert.match(app, /onReopen=\{reopenNoteById\}/);
  });
  it('resolving and reopening are one undo step each, and resolving moves on to the next open note', () => {
    assert.match(app, /set\(\(prev\) => prev\.map\(\(x\) => \(x\.id === id \? resolveNote\(x\) : x\)\)\);/);
    assert.match(app, /adjacentNote\(after, id, 1, 'open'\)/);
    assert.match(app, /set\(\(prev\) => prev\.map\(\(x\) => \(x\.id === id \? reopenNote\(x\) : x\)\)\);/);
  });
  it('the signature is a footer line, never an input under every note, kept on this device', () => {
    assert.match(drawer, /<footer className="nd-sign/);
    assert.match(drawer, /Sign my notes…/);
    assert.equal((drawer.match(/<Signature /g) || []).length, 1, 'one signature line in the whole drawer');
    const sig = read('lib/noteSignature.js');
    assert.match(sig, /localStorage/);
    assert.ok(!/fetch|XMLHttpRequest|sendBeacon/.test(sig));
    assert.ok(!/noteSig|saveSignature/.test(read('lib/projectStorage.js')), 'not stored in the project');
  });
  it('the margin marker has a resolved style, and no marker changes layout or print', () => {
    assert.match(read('components/Editor.jsx'), /is-resolved/);
    const css = read('components/Editor.css');
    assert.match(css, /\.note-mark\.is-resolved \{[^}]*border: 1px dashed/);
    assert.ok(!/is-resolved[^{]*\{[^}]*(width|height|margin|padding|position)\s*:/.test(css), 'resolved changes colour only');
    assert.ok(!/note-mark|note-add|is-resolved/.test(read('components/PrintView.jsx')));
  });
  it('the status bar and menu count open notes', () => {
    assert.match(app, /const ownNotes = useMemo\(\(\) => noteCounts\(blocks\), \[blocks\]\);/);
    assert.match(app, /const \{ open: noteCount, resolved: resolvedNoteCount \} = useMemo\(\(\) => \{\s*const theirs = feedbackCounts\(blocks\);/);
  });
});
