import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MIN_SAME_TEXT, MIN_SHARED, cleanReceived, possiblyRelated, sharedDate, sharedElements, sortForCompare,
} from '../src/lib/relatedScripts.js';
import { createSharedCopy, NO_PARTS } from '../src/lib/shareCopy.js';
import { createBackup, parseBackup, serializeBackup } from '../src/lib/backup.js';
import { makeBlock } from '../src/lib/screenplay.js';
import { toRecord } from '../src/lib/projectStorage.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const app = read('src/App.jsx');

/** A script of `n` scene/action/dialogue elements with DraftLine's own ids. */
const script = (n, tag = 'x') => Array.from({ length: n }, (_, i) => makeBlock(['scene', 'action', 'dialogue'][i % 3], `${tag} line ${i}`));
const rewrite = (blocks, fn) => blocks.map((b, i) => fn(b, i));
const record = (blocks, extra = {}) => ({ ...toRecord({ id: 'p1', meta: { title: 'Harbor Light' }, blocks }), ...extra });

describe('possibly related scripts: the matching safeguards', () => {
  it('a returned copy (same ids, a few lines changed) is possibly related', () => {
    const mine = script(40);
    const theirs = rewrite(mine, (b, i) => (i % 8 === 0 ? { ...b, text: `${b.text} (edited)` } : { ...b }));
    assert.equal(possiblyRelated(mine, theirs), true);
    assert.equal(possiblyRelated(theirs, mine), true, 'the same either way round');
  });
  it('a duplicate or a restored backup shares its ids too, and is only ever "possibly" related', () => {
    const mine = script(30);
    assert.equal(possiblyRelated(mine, mine.map((b) => ({ ...b }))), true);
  });
  it('two unrelated scripts are never related, however alike their wording', () => {
    const a = script(60, 'The same wording');
    const b = script(60, 'The same wording'); // same text, ids made separately
    assert.deepEqual(sharedElements(a, b).shared, 0);
    assert.equal(possiblyRelated(a, b), false);
  });
  it('the sample script opened twice, or with a copied scene pasted in, never matches another script by itself', () => {
    const sample = () => script(50, 'sample');
    assert.equal(possiblyRelated(sample(), sample()), false);
    const mine = script(40);
    const pasted = mine.slice(0, 12).map((b) => ({ ...makeBlock(b.type, b.text), copied: true }));
    assert.equal(possiblyRelated(mine, [...script(30, 'other'), ...pasted]), false);
  });
  it('scenes pasted from another script (copied) never count, even if the ids were somehow shared', () => {
    const mine = script(40);
    const theirs = mine.map((b) => ({ ...b, copied: true }));
    assert.equal(sharedElements(mine, theirs).shared, 0);
    assert.equal(possiblyRelated(mine, theirs), false);
  });
  it('a few shared elements are not enough, nor are shared ids whose text is gone', () => {
    const mine = script(40);
    const few = [...mine.slice(0, MIN_SHARED - 1).map((b) => ({ ...b })), ...script(34, 'other')];
    assert.equal(possiblyRelated(mine, few), false);
    const rewritten = mine.map((b) => ({ ...b, text: `${b.text} — rewritten entirely` }));
    assert.ok(sharedElements(mine, rewritten).shared >= MIN_SHARED);
    assert.ok(sharedElements(mine, rewritten).sameText < MIN_SAME_TEXT);
    assert.equal(possiblyRelated(mine, rewritten), false, 'ids alone, with nothing left that reads the same, is not suggested');
  });
  it('a big script that only shares a small corner with another is not related', () => {
    const big = script(200);
    const small = [...big.slice(0, 10).map((b) => ({ ...b })), ...script(15, 'other')];
    assert.equal(possiblyRelated(big, small), true, 'the corner is a large share of the small one');
    const wide = [...big.slice(0, 10).map((b) => ({ ...b })), ...script(190, 'other')];
    assert.equal(possiblyRelated(big, wide), false, 'a tenth of the smaller script is not enough');
  });
  it('a shared id with a different element type, a blank element or a hand-made id does not count', () => {
    const mine = script(30);
    const retyped = mine.map((b) => ({ ...b, type: 'transition' }));
    assert.equal(sharedElements(mine, retyped).shared, 0);
    const blank = mine.map((b) => ({ ...b, text: '  ' }));
    assert.equal(sharedElements(mine, blank).shared, 0);
    const handMade = Array.from({ length: 30 }, (_, i) => ({ id: `a${i}`, type: 'action', text: `line ${i}` }));
    assert.equal(possiblyRelated(handMade, handMade.map((b) => ({ ...b }))), false);
  });
  it('empty and missing scripts are never related', () => {
    assert.equal(possiblyRelated([], []), false);
    assert.equal(possiblyRelated(undefined, script(10)), false);
  });
});

describe('Compare with… list: library scripts, related first', () => {
  it('splits the library, leaves the open script out and orders each group', () => {
    const mine = script(40);
    const close = rewrite(mine, (b, i) => (i % 3 === 0 ? { ...b, text: `${b.text} edited` } : { ...b })); // fewer lines the same
    const closer = rewrite(mine, (b, i) => (i === 0 ? { ...b, text: 'changed' } : { ...b }));
    const library = [
      { id: 'me', title: 'Open', script: mine, updatedAt: 9 },
      { id: 'u1', title: 'Unrelated old', script: script(40, 'q'), updatedAt: 1 },
      { id: 'r1', title: 'Related loosely', script: close, updatedAt: 5 },
      { id: 'u2', title: 'Unrelated new', script: script(40, 'z'), updatedAt: 7 },
      { id: 'r2', title: 'Related closely', script: closer, updatedAt: 2 },
      { id: 'bad', title: 'No script', updatedAt: 3 },
    ];
    const { related, others } = sortForCompare(mine, 'me', library);
    assert.deepEqual(related.map((p) => p.id), ['r2', 'r1']);
    assert.deepEqual(others.map((p) => p.id), ['u2', 'u1']);
  });
});

describe('a shared copy knows it is one', () => {
  const rec = record(script(12));
  it('Share a Copy writes sharedFrom, and parseBackup now returns it (clean)', () => {
    const copy = createSharedCopy(rec, NO_PARTS, { now: new Date('2026-11-20T10:00:00Z'), appVersion: '1.2.3' });
    const parsed = parseBackup(JSON.stringify(copy));
    assert.deepEqual(parsed.sharedFrom, { at: '2026-11-20T10:00:00.000Z', app: 'DraftLine 1.2.3' });
  });
  it('an ordinary backup has no sharedFrom', () => {
    assert.equal(parseBackup(serializeBackup(rec, {})).sharedFrom, null);
  });
  it('a damaged or hostile sharedFrom is dropped, not trusted', () => {
    for (const bad of [null, 'x', 5, [], {}, { at: 'not a date' }, { at: 12345 }, { app: 'DraftLine' }]) assert.equal(cleanReceived(bad), null, JSON.stringify(bad));
    const longApp = cleanReceived({ at: '2026-11-20T10:00:00Z', app: 'x'.repeat(500) });
    assert.equal(longApp.app.length, 60);
    const data = createBackup(rec, {});
    data.sharedFrom = { at: '2026-11-20T10:00:00Z', app: { nested: true }, secret: 'leak' };
    const out = parseBackup(JSON.stringify(data)).sharedFrom;
    assert.deepEqual(Object.keys(out).sort(), ['app', 'at']);
    assert.equal(out.app, '');
  });
  it('the label is a plain date: Nov 20 this year, with the year otherwise', () => {
    const now = new Date('2026-12-01T00:00:00Z');
    assert.equal(sharedDate('2026-11-20T10:00:00.000Z', now), 'Nov 20');
    assert.equal(sharedDate('2025-11-20T10:00:00.000Z', now), 'Nov 20, 2025');
    assert.equal(sharedDate('nonsense', now), '');
  });
  it('what you share onward never carries the label, so nothing about where a copy came from travels', () => {
    const received = { ...rec, receivedCopy: { at: '2026-11-20T10:00:00.000Z', app: 'DraftLine 1.2.3' } };
    const onward = JSON.stringify(createSharedCopy(received, { ...NO_PARTS, notes: true, snapshots: true, bible: true, board: true, production: true }));
    assert.ok(!onward.includes('receivedCopy'));
    assert.ok(!onward.includes('2026-11-20T10:00:00.000Z') || onward.includes('"sharedFrom"'));
    assert.equal(JSON.parse(onward).sharedFrom.at === '2026-11-20T10:00:00.000Z', false, 'its own date, not the one it received');
  });
  it('Backup Project keeps the label (it is the whole project)', () => {
    const received = { ...rec, receivedCopy: { at: '2026-11-20T10:00:00.000Z', app: 'DraftLine' } };
    assert.deepEqual(parseBackup(serializeBackup(received, {})).record.receivedCopy, received.receivedCopy);
  });
});

describe('Phase 7B wiring: read-only, nothing added to the library', () => {
  const modal = read('src/components/CompareWithModal.jsx');
  const compare = read('src/components/SnapshotCompare.jsx');
  it('the chooser and the Compare window never write: no storage, no save, no project calls', () => {
    for (const src of [modal, compare]) assert.doesNotMatch(src, /restoreProject|saveActiveProject|projects\.|folderSync|writeProject|localStorage\.setItem\(\s*['"]draftline\.(?!compareMode)|set\(|setBeats/);
  });
  it('a chosen file is parsed in memory (parseBackup) and handed on; it is not restored', () => {
    assert.match(modal, /parseBackup\(await file\.text\(\)\)/);
    assert.doesNotMatch(modal, /restoreBackup|openAsNewProject/);
    assert.match(modal, /Compare a file without adding it to your library\./);
    assert.match(modal, /Possibly related/);
    assert.doesNotMatch(modal, /share ids|elements share|%/i, 'no ids, counts or percentages are shown');
  });
  it('the chooser lists the library by reading it (getAllProjects) and sorts it; opening and comparing do not touch the open script', () => {
    assert.match(app, /const library = await projects\.getAllProjects\(\);\s*return sortForCompare\(s\.blocks, s\.projectId, library\);/);
    const onScript = app.slice(app.indexOf('onScript={(p) =>'), app.indexOf('onSnapshots={() => { setCompareWithOpen(false)'));
    assert.doesNotMatch(onScript, /set\(|setBeats|applyProject|restoreProject|switchProject|saveNow|flushSave/);
    assert.match(app, /\{compareOther && \(\s*<Suspense fallback=\{null\}>\s*<SnapshotCompare\s+key=\{`\$\{compareOther\.kind\}:\$\{compareOther\.title\}`\}\s+other=\{compareOther\}\s+current=\{blocks\}/);
  });
  it('opening a shared file stamps the label from the file itself and never trusts one written in the project', () => {
    assert.match(app, /const received = cleanReceived\(parsed\.sharedFrom\) \|\| cleanReceived\(parsed\.record\.receivedCopy\);/);
    assert.match(app, /delete incoming\.receivedCopy;\s*if \(received\) incoming\.receivedCopy = received;/);
  });
  it('the notice is worded without ids or counts, and only appears for a shared copy', () => {
    assert.match(app, /This shared copy may be related to your existing project, ‘\{name\}\.’/);
    assert.match(app, /if \(received\) \{\s*const \{ related \} = sortForCompare\(record\.script, record\.id, library\);/);
  });
  it('snapshot Compare is unchanged in what it shows when there is no `other`', () => {
    assert.match(compare, /Snapshot from \{when\(revision\.timestamp\)\} → the current draft\./);
    assert.match(compare, /\[`Snapshot · \$\{revision\.label\}`, 'Current draft'\]/);
  });
  it('switching scripts closes the chooser and any open comparison', () => {
    assert.match(app, /setCompareId\(null\);\s*setCompareWithOpen\(false\);\s*setCompareOther\(null\);/);
  });
  it('File menu has Compare with…, Projects shows the quiet label', () => {
    assert.match(app, /onCompareWith: \(\) => setCompareWithOpen\(true\)/);
    assert.match(read('src/components/ProjectsDrawer.jsx'), /Shared copy · \{sharedDate\(p\.receivedCopy\.at\)\}/);
  });
});
