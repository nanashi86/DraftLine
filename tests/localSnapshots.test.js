// Automatic snapshots and recently deleted scripts kept in this browser (lib/localSnapshots.js; App.jsx wires them).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AUTO_KEEP, MIN_CHANGE_CHARS, SAFETY_KEEP, TRASH_DAYS, createLocalSnapshots, pruneAutos, scriptChange } from '../src/lib/localSnapshots.js';

const store = () => {
  const m = new Map();
  return { m, getSetting: async (k) => (m.has(k) ? structuredClone(m.get(k)) : null), setSetting: async (k, v) => { m.set(k, structuredClone(v)); } };
};
const rev = (i, reason) => ({ id: `r${i}`, label: 'Auto', timestamp: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(), script: [{ id: 'a', type: 'action', text: 'x' }], auto: true, ...(reason ? { reason } : {}) });
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

describe('retention', () => {
  it('keeps the newest interval snapshots and, separately, the newest safety ones', () => {
    const list = [...Array.from({ length: 14 }, (_, i) => rev(i)), ...Array.from({ length: 13 }, (_, i) => rev(100 + i, 'Replace All'))];
    const kept = pruneAutos(list);
    assert.equal(kept.filter((r) => !r.reason).length, AUTO_KEEP);
    assert.equal(kept.filter((r) => r.reason).length, SAFETY_KEEP);
    assert.ok(kept.some((r) => r.id === 'r13') && !kept.some((r) => r.id === 'r3'), 'the oldest go first');
    assert.ok(kept.some((r) => r.id === 'r100' + '') === false && kept.some((r) => r.id === 'r112'));
  });
  it('a burst of interval snapshots never pushes out a safety one', () => {
    const list = [rev(0, 'deleting'), ...Array.from({ length: 30 }, (_, i) => rev(1 + i))];
    assert.ok(pruneAutos(list).some((r) => r.id === 'r0'));
  });
});

describe('meaningful change', () => {
  const a = [{ id: '1', text: 'Rosa counts the boxes.' }, { id: '2', text: 'Seven.' }];
  it('counts only what changed, not the whole element', () => {
    assert.equal(scriptChange(a, a), 0);
    assert.equal(scriptChange(a, [{ id: '1', text: 'Rosa counts the crates.' }, a[1]]), 4, '"box" → "crat"');
    assert.ok(scriptChange(a, a) < MIN_CHANGE_CHARS);
  });
  it('added and removed elements count whole', () => {
    assert.equal(scriptChange(a, [a[0]]), 6);
    assert.equal(scriptChange(a, [...a, { id: '3', text: 'x'.repeat(60) }]), 60);
  });
});

describe('the store', () => {
  it('add / list / remove per script, pruned on the way in', async () => {
    const s = store();
    const ls = createLocalSnapshots(s);
    for (let i = 0; i < 12; i++) await ls.add('p1', rev(i));
    await ls.add('p2', rev(50));
    assert.equal((await ls.list('p1')).length, AUTO_KEEP);
    assert.equal((await ls.list('p2')).length, 1);
    await ls.remove('p1', 'r11');
    assert.ok(!(await ls.list('p1')).some((r) => r.id === 'r11'));
  });
  it('a deleted script keeps its record and automatic snapshots for TRASH_DAYS, then is let go', async () => {
    const s = store();
    const ls = createLocalSnapshots(s);
    await ls.add('p1', rev(1, 'deleting'));
    const t0 = Date.UTC(2026, 5, 1);
    await ls.trash({ id: 'p1', title: 'Low Water', script: [] }, t0);
    assert.deepEqual(await ls.list('p1'), [], 'its snapshots go with it');
    assert.deepEqual((await ls.trashed(t0 + 86400000)).map((t) => [t.id, t.title]), [['p1', 'Low Water']]);
    const back = await ls.untrash('p1');
    assert.equal(back.record.title, 'Low Water');
    assert.equal((await ls.list('p1')).length, 1, 'and come back with it');
    assert.deepEqual(await ls.trashed(t0), []);
    await ls.trash({ id: 'p2', title: 'Old' }, t0);
    assert.deepEqual(await ls.trashed(t0 + (TRASH_DAYS + 1) * 86400000), [], 'past TRASH_DAYS: gone');
    assert.equal(s.m.get('trash:p2'), null);
  });
});

describe('App: one safety net in either mode, never twice', () => {
  it('without a folder, automatic and safety snapshots go to this browser; with one, to the folder only', () => {
    assert.match(app, /if \(!sync\.active\) \{\n\s+\/\/ In this browser \(localSnapshots\.js\)/);
    assert.match(app, /const t = setInterval\(\(\) => autoSnapshotRef\.current\(null\), AUTO_SNAPSHOT_INTERVAL_MS\);\n\s+return \(\) => clearInterval\(t\);\n\s+\}, \[\]\);/, 'the 15-minute snapshot runs in both modes');
    for (const why of ["'Replace All'", "mode === 'append' ? 'append' : 'import'", "'deleting'"]) assert.ok(app.includes(`autoSnapshotRef.current(${why}`), why);
  });
  it('a tab that takes another tab’s version in place doesn’t snapshot it again', () => {
    assert.match(app, /const adoptFromOtherTab = useCallback\(\(rec, \{ quiet = false \} = \{\}\) => \{\n\s+rebaselineAuto\.current = true;/);
  });
  it('a deleted script is kept (App Storage), and Projects can bring it back', () => {
    assert.match(app, /const kept = sync\.active \? null : await projects\.getProject\(d\.id\)/);
    assert.match(app, /if \(kept\) await localSnaps\.trash\(kept\)/);
    assert.match(app, /loadTrash=\{sync\.active \? null : \(\) => localSnaps\.trashed\(\)\}/);
  });
});
