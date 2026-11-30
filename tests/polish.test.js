// Phase 3 refinements: the pure parts (scriptDiff changedScenes, beats placedByPageTargets, focusReturn
// returnTarget) and the wiring that the browser suite (tests/browser/polish.browser.js) exercises end to end.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { changedScenes, diffScripts } from '../src/lib/scriptDiff.js';
import { placedByPageTargets } from '../src/lib/beats.js';
import { returnTarget } from '../src/lib/focusReturn.js';

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const sc = (id, text) => ({ id, type: 'scene', text });
const ac = (id, text) => ({ id, type: 'action', text });

describe('Compare: which scenes changed', () => {
  const before = [ac('o', 'FADE IN:'), sc('s1', 'INT. A - DAY'), ac('a1', 'One.'), sc('s2', 'INT. B - DAY'), ac('a2', 'Two.'), sc('s3', 'INT. C - DAY'), ac('a3', 'Three.')];
  it('numbers in the current draft; new and cut scenes said so', () => {
    const after = [ac('o', 'FADE IN:'), sc('s1', 'INT. A - DAY'), ac('a1', 'One, changed.'), sc('n', 'INT. NEW - DAY'), ac('an', 'New.'), sc('s3', 'INT. C - DAY'), ac('a3', 'Three.')];
    const t = changedScenes(diffScripts(before, after).rows);
    assert.deepEqual(t.map((x) => [x.number, x.kind]), [[1, 'changed'], [2, 'new']]);
    assert.equal(t[1].heading, 'INT. NEW - DAY');
  });
  it('nothing changed: nothing listed; a change before the first heading is the opening', () => {
    assert.deepEqual(changedScenes(diffScripts(before, before).rows), []);
    const t = changedScenes(diffScripts(before, [ac('o', 'FADE IN ON:'), ...before.slice(1)]).rows);
    assert.deepEqual(t.map((x) => [x.number, x.kind]), [[0, 'changed']]);
  });
});

describe('Scene Board: acts placed by page count', () => {
  const scenes = [{ id: 'a', page: 5 }, { id: 'b', page: 40 }, { id: 'c', page: 60 }, { id: 'd', page: 95 }];
  const card = (sceneId, act) => ({ id: `c${sceneId}`, sceneId, act });
  it('true only when every scene card sits in its page-target act', () => {
    assert.equal(placedByPageTargets([card('a', 0), card('b', 1), card('c', 2), card('d', 3)], scenes, 4, 100), true);
    assert.equal(placedByPageTargets([card('a', 0), card('b', 0), card('c', 2), card('d', 3)], scenes, 4, 100), false, 'the writer moved an act break');
    assert.equal(placedByPageTargets([{ id: 'beat', act: 0 }], scenes, 4, 100), false, 'beat cards only: no pacing to explain');
    assert.equal(placedByPageTargets([card('a', 0), card('b', 1), card('c', 2), card('d', 3)], scenes, 3, 100), true, '3 acts: Act 2 holds 2A and 2B');
  });
  it('the board shows the note only then, with the way to set real act breaks', () => {
    const b = read('components/BeatBoard.jsx');
    assert.match(b, /pacing\.length > 0 && placedByPageTargets\(beats, scenes, actMode, pageCount\)/);
    assert.match(b, /Acts placed by page count, so pacing matches the targets\. Set your real act breaks with Import Scenes → Manually\s+Assign to check your structure\./);
  });
});

describe('focus after a dialog', () => {
  const el = (o = {}) => ({ isConnected: true, disabled: false, offsetParent: {}, focus() {}, closest: () => null, ...o });
  it('back to where it was; else a script line; never something gone, hidden or inside a dialog', () => {
    const line = el({ tag: 'line' });
    const doc = { querySelector: () => line };
    const btn = el({ tag: 'btn' });
    assert.equal(returnTarget(btn, doc), btn);
    assert.equal(returnTarget(el({ isConnected: false }), doc), line);
    assert.equal(returnTarget(el({ offsetParent: null }), doc), line);
    assert.equal(returnTarget(el({ closest: () => ({}) }), doc), line);
    assert.equal(returnTarget(null, { querySelector: () => null }), null);
  });
  it('installed once, before the app renders', () => {
    assert.match(read('main.jsx'), /installFocusReturn\(\)\n\ncreateRoot/);
  });
});

describe('wiring', () => {
  it('phone element bar: Undo and Redo through the same history, never taking the focus', () => {
    const bar = read('components/ElementBar.jsx');
    assert.match(bar, /aria-label="Undo" title="Undo" disabled=\{!canUndo\}\n\s+onPointerDown=\{keep\} onMouseDown=\{keep\} onClick=\{onUndo\}/);
    assert.match(read('App.jsx'), /onUndo=\{undo\} onRedo=\{redo\} canUndo=\{canUndo\} canRedo=\{canRedo\}/);
  });
  it('phone Scenes list closes after a jump; menus and the scene list move with the arrow keys; a skip link leads', () => {
    const app = read('App.jsx');
    assert.match(app, /onJump=\{phoneWidth \? \(\.\.\.args\) => \{ setNavOpen\(false\); jumpTo\(\.\.\.args\); \} : jumpTo\}/);
    assert.match(app, /className="skip-link"/);
    assert.match(read('components/Menu.jsx'), /if \(e\.key === 'ArrowDown'\) go\(i \+ 1\);/);
    assert.match(read('components/Navigator.jsx'), /tabIndex=\{tabKey === s\.id \? 0 : -1\}/);
  });
  it('a breakdown left out of an export is mentioned in its confirmation, not written into the file', () => {
    const app = read('App.jsx');
    assert.match(app, /const detachedNote = \(\) => \(unattached\.length/);
    assert.equal((app.match(/notify\(`Exported \$\{name\}\$\{note\}`, note \? 6000 : 2400\);/g) || []).length, 2);
  });
});

describe('Undo and Redo: always on screen somewhere, never needlessly twice', () => {
  it('⋮ lists them first, dimmed when unavailable, only where nothing else on screen does', async () => {
    const { moreMenuItems } = await import('../src/lib/toolbar.js');
    const base = { onSnapshots() {}, onNotes() {}, onShortcuts() {}, onAbout() {} };
    const hist = { undo() {}, redo() {}, canUndo: true, canRedo: false };
    const other = moreMenuItems({ ...base, history: null }).map((i) => i.label);
    assert.ok(!other.includes('Undo') && !other.includes('Redo'));
    const off = moreMenuItems({ ...base, history: hist });
    assert.deepEqual(off.slice(0, 3).map((i) => i.label || 'divider'), ['Undo', 'Redo', 'divider']);
    assert.equal(off[0].hint, 'Ctrl+Z');
    assert.equal(off[0].disabled, false);
    assert.equal(off[1].disabled, true, 'nothing to redo: dimmed');
    const app = read('App.jsx');
    assert.match(app, /history: !phoneView && onScreen\(statusRef\.current\?\.querySelector\('\.status-history'\)\)\n\s+\? null/, 'a touch phone always lists them; elsewhere only when the status bar’s are tucked away');
    assert.doesNotMatch(app, /history: [^\n]*eb-hist/, 'not decided by whether the element row happens to be up');
    assert.doesNotMatch(app, /bar-history|undoBarRef|tabletWidth/, 'the top bar is as it was');
    assert.doesNotMatch(read('App.css'), /bar-history/);
  });
  it('the status bar’s buttons are named, and bigger to a finger without a taller bar', () => {
    const app = read('App.jsx');
    assert.match(app, /disabled=\{!canUndo \|\| isLocked\} aria-label="Undo"/);
    assert.match(app, /disabled=\{!canRedo \|\| isLocked\} aria-label="Redo"/);
    const css = read('App.css');
    assert.match(css, /\.status-history \.mini \{ min-width: 24px; height: 24px; \}/);
    assert.match(css, /@media \(hover: none\) and \(pointer: coarse\) \{\s*\.status-history \{ gap: 0; \}\s*\.status-history \.mini \{ min-width: 40px; height: calc\(var\(--status-h\) - 1px\)/);
  });
});
