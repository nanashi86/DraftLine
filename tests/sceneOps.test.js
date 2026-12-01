import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  copyBreakdown, freshCopy, insertScene, moveSceneAfter, removeScene, sceneBlocks,
} from '../src/lib/sceneOps.js';
import { sceneMenuItems, sceneKeyCommand, pasteState } from '../src/lib/sceneMenu.js';
import {
  placeCardForMovedScene, relinkSceneCards, renumberSceneCards, sceneNumbersOf, splitScenes,
} from '../src/lib/sceneSync.js';
import { byAct, moveBeat } from '../src/lib/beats.js';
import { moveSceneForBeats } from '../src/lib/sceneSync.js';
import { addNeed, assignScene, changedParts, normalizeProduction, applySlice, sliceOf, unattachedScenes } from '../src/lib/productionData.js';
import { addSite } from '../src/lib/productionData.js';

const B = (id, type, text = '', extra = {}) => ({ id, type, text, ...extra });
const script = () => [
  B('fade', 'transition', 'FADE IN:'),
  B('s1', 'scene', 'INT. HOUSE - DAY'), B('a1', 'action', 'One.', { note: 'tighten', noteAt: 5, noteLog: [{ at: 1, text: 'old' }] }),
  B('s2', 'scene', 'EXT. YARD - DAY'), B('a2', 'action', 'Two.'),
  B('s3', 'scene', 'INT. CAR - NIGHT'), B('a3', 'action', 'Three.'),
  B('t', 'transition', 'FADE OUT.'), B('end', 'centered', 'THE END'),
];
const order = (bl) => bl.filter((b) => b.type === 'scene').map((b) => b.id);
const ids = (bl) => bl.map((b) => b.id);


describe('sceneOps: copies', () => {
  it('a scene is its heading and what follows, without the closing ending', () => {
    assert.deepEqual(ids(sceneBlocks(script(), 's3')), ['s3', 'a3']);
    assert.equal(sceneBlocks(script(), 'nope'), null);
  });
  it('freshCopy gives every block a new id and keeps the rest', () => {
    const c = freshCopy(sceneBlocks(script(), 's1'));
    assert.equal(c.length, 2);
    assert.ok(c.every((b, i) => b.id !== ['s1', 'a1'][i]));
    assert.deepEqual(c.map((b) => b.text), ['INT. HOUSE - DAY', 'One.']);
    assert.equal(new Set(c.map((b) => b.id)).size, 2);
  });
  it('same-project copies keep the note text and drop its history; cross-project copies drop notes', () => {
    const same = freshCopy(sceneBlocks(script(), 's1'), { notes: 'current' })[1];
    assert.equal(same.note, 'tighten');
    assert.equal(same.noteAt, 5);
    assert.equal('noteLog' in same, false);
    const cross = freshCopy(sceneBlocks(script(), 's1'), { notes: 'none' })[1];
    assert.deepEqual(Object.keys(cross).sort(), ['id', 'text', 'type']);
  });
  it('the original is untouched by copying', () => {
    const bl = script();
    const c = sceneBlocks(bl, 's1');
    freshCopy(c);
    assert.deepEqual(bl, script());
  });
});

describe('sceneOps: insert', () => {
  const copy = () => freshCopy(sceneBlocks(script(), 's1'));
  it('after a scene; the lead-in and the ending stay put', () => {
    const c = copy();
    const out = insertScene(script(), c, 's3');
    assert.deepEqual(order(out), ['s1', 's2', 's3', c[0].id]);
    assert.equal(out[0].id, 'fade');
    assert.deepEqual(ids(out.slice(-4, -2)), [c[0].id, c[1].id], 'the copy sits just before the closing FADE OUT / THE END');
    assert.deepEqual(ids(out.slice(-2)), ['t', 'end']);
  });
  it('null puts it before the first scene, after FADE IN:', () => {
    const c = copy();
    const out = insertScene(script(), c, null);
    assert.deepEqual(ids(out.slice(0, 3)), ['fade', c[0].id, c[1].id]);
    assert.deepEqual(order(out), [c[0].id, 's1', 's2', 's3']);
  });
  it('a missing scene is refused, not guessed', () => {
    assert.equal(insertScene(script(), copy(), 'gone'), null);
  });
});

describe('sceneOps: move (the no-op rule)', () => {
  it('after its next neighbour is a real reorder', () => {
    const out = moveSceneAfter(script(), 's1', 's2');
    assert.deepEqual(order(out), ['s2', 's1', 's3']);
    assert.deepEqual(ids(out.slice(0, 2)), ['fade', 's2']);
  });
  it('only a result that leaves the order alone is a no-op: itself, or the scene it already follows', () => {
    const bl = script();
    assert.equal(moveSceneAfter(bl, 's2', 's2'), bl);
    assert.equal(moveSceneAfter(bl, 's2', 's1'), bl);
    assert.equal(moveSceneAfter(bl, 's1', null), bl);
  });
  it('to the start, and to the end, keeping pre and ending in place', () => {
    const first = moveSceneAfter(script(), 's3', null);
    assert.deepEqual(order(first), ['s3', 's1', 's2']);
    assert.equal(first[0].id, 'fade');
    assert.deepEqual(ids(first.slice(-2)), ['t', 'end']);
    const last = moveSceneAfter(script(), 's1', 's3');
    assert.deepEqual(order(last), ['s2', 's3', 's1']);
    assert.deepEqual(ids(last.slice(-2)), ['t', 'end']);
  });
  it('keeps the scene’s identity and blocks; missing scenes are refused', () => {
    const out = moveSceneAfter(script(), 's1', 's3');
    assert.deepEqual(ids(sceneBlocks(out, 's1')), ['s1', 'a1']);
    assert.equal(out.find((b) => b.id === 'a1').noteLog.length, 1, 'the history travels with a moved (not copied) scene');
    assert.equal(moveSceneAfter(script(), 'gone', 's1'), null);
    assert.equal(moveSceneAfter(script(), 's1', 'gone'), null);
  });
  it('every block survives a move exactly once', () => {
    const before = ids(script()).sort();
    assert.deepEqual(ids(moveSceneAfter(script(), 's2', null)).sort(), before);
  });
});

describe('sceneOps: delete', () => {
  it('removes the scene and nothing else', () => {
    const out = removeScene(script(), 's2');
    assert.deepEqual(ids(out), ['fade', 's1', 'a1', 's3', 'a3', 't', 'end']);
    assert.equal(removeScene(script(), 'gone'), null);
  });
  it('deleting the last remaining scene leaves the blank-script convention: one empty scene heading', () => {
    const one = [B('s1', 'scene', 'INT. A'), B('a', 'action', 'x')];
    const out = removeScene(one, 's1');
    assert.equal(out.length, 1);
    assert.equal(out[0].type, 'scene');
    assert.equal(out[0].text, '');
    assert.notEqual(out[0].id, 's1');
  });
  it('keeps the lead-in and ending around the blank scene', () => {
    const out = removeScene([B('f', 'transition', 'FADE IN:'), B('s1', 'scene', 'A')], 's1');
    assert.deepEqual(out.map((b) => b.type), ['transition', 'scene']);
  });
});

describe('sceneOps: Plan breakdown of a copy', () => {
  const planned = () => {
    let p = normalizeProduction(null);
    const gun = addNeed(p, 's1', 'props', { name: 'Revolver' });
    p = gun.production;
    p = addNeed(p, 's1', 'cast', { name: 'MARA' }).production;
    const site = addSite(p, { name: 'Old house' });
    p = assignScene(site.production, 's1', site.id).production;
    p = { ...p, schedule: { days: [{ id: 'd1', sceneIds: ['s1'], date: null, note: '' }], pagesTarget: null } };
    return { p, gun: gun.id };
  };
  it('links the same shared elements from a new entry: no element, no budget line, nothing scheduled', () => {
    const { p } = planned();
    const out = copyBreakdown(p, 's1', 'copy1');
    const parts = changedParts(p, out);
    assert.deepEqual(parts.sceneIds, ['copy1']);
    assert.deepEqual(parts.elementIds, [], 'no new element');
    assert.equal(parts.budget, null, 'no budget line');
    assert.deepEqual(out.schedule, p.schedule, 'unscheduled');
    assert.deepEqual(Object.keys(out.elements), Object.keys(p.elements));
    assert.deepEqual(out.scenes.copy1.links, p.scenes.s1.links);
    assert.equal(out.locations.scenes.copy1, out.locations.scenes.s1);
  });
  it('the original is left exactly as it was', () => {
    const { p } = planned();
    const out = copyBreakdown(p, 's1', 'copy1');
    assert.deepEqual(out.scenes.s1, p.scenes.s1);
  });
  it('a scene with no breakdown changes nothing', () => {
    const { p } = planned();
    assert.equal(copyBreakdown(p, 's2', 'copy2'), p);
  });
  it('undo and redo put back exactly the copy’s entry (slices)', () => {
    const { p } = planned();
    const out = copyBreakdown(p, 's1', 'copy1');
    const parts = changedParts(p, out);
    const before = sliceOf(p, parts);
    const after = sliceOf(out, parts);
    const undone = applySlice(out, before);
    assert.deepEqual(undone.scenes.copy1?.links || {}, {}, 'undo takes the copy’s links away');
    assert.deepEqual(applySlice(undone, after).scenes.copy1.links, out.scenes.copy1.links);
  });
  it('deleting a scene keeps its breakdown (unattached) and a shooting day; undo needs nothing', () => {
    const { p } = planned();
    const left = removeScene(script(), 's1');
    assert.deepEqual(unattachedScenes(p, left).map((u) => u.id), ['s1']);
  });
});

describe('sceneOps: Board cards and identical headings', () => {
  const card = (id, title, sceneId, act = 0) => ({ id, act, title, body: '', sceneId });
  it('a copy never claims a "Scene removed" card, even with an identical heading', () => {
    const bl = script();
    const copy = freshCopy(sceneBlocks(bl, 's1'));
    assert.equal(copy[0].copied, true);
    const next = insertScene(removeScene(bl, 's1'), copy, null);
    const beats = [card('c1', '1. INT. HOUSE - DAY', 's1')];
    assert.equal(relinkSceneCards(beats, next), beats, 'the card stays unlinked');
    const unmarked = next.map((b) => (b.id === copy[0].id ? { ...b, copied: undefined } : b));
    assert.equal(relinkSceneCards(beats, unmarked)[0].sceneId, copy[0].id, 'an ordinary heading with the same text would take it (recovery)');
  });
  it('the protection is in the block, so it needs no session: it holds after saving and reloading', () => {
    const bl = script();
    const copy = freshCopy(sceneBlocks(bl, 's1'));
    const saved = JSON.parse(JSON.stringify(removeScene(insertScene(bl, copy, 's1'), 's1')));
    const beats = [card('c1', '1. INT. HOUSE - DAY', 's1')];
    assert.equal(relinkSceneCards(beats, saved), beats);
  });
  it('a copy keeps legitimate exact-id links (a card made for it later) and the position pass skips it', () => {
    const bl = script();
    const copy = freshCopy(sceneBlocks(bl, 's2'));
    const next = insertScene(bl, copy, 's2');
    const own = [card('c1', '1. INT. HOUSE - DAY', 's1'), card('cc', '2. EXT. YARD - DAY', copy[0].id)];
    assert.equal(relinkSceneCards(own, next), own);
    // a retyped heading between two linked cards is still found by position, but never a flagged copy
    const beats = [card('c1', '1. INT. HOUSE - DAY', 's1'), card('cx', 'Gone', 'dead'), card('c3', '3. INT. CAR - NIGHT', 's3')];
    const bl2 = insertScene([...bl.filter((b) => b.id !== 's2' && b.id !== 'a2')], copy, 's1');
    assert.equal(relinkSceneCards(beats, bl2), beats);
  });
  it('ordinary recovery is unchanged: a rebuilt heading with a new id is found by its text', () => {
    const bl = script().map((b) => (b.id === 's2' ? { ...b, id: 'rebuilt' } : b));
    const beats = [card('c2', '2. EXT. YARD - DAY', 's2')];
    assert.equal(relinkSceneCards(beats, bl)[0].sceneId, 'rebuilt');
  });
  it('duplicating keeps the original’s card on the original', () => {
    const bl = script();
    const copy = freshCopy(sceneBlocks(bl, 's1'));
    const next = insertScene(bl, copy, 's1');
    const beats = [card('c1', '1. INT. HOUSE - DAY', 's1')];
    assert.equal(relinkSceneCards(beats, next), beats);
  });
  it('generated card titles renumber after a move or an insert', () => {
    const bl = script();
    const beats = [card('c1', '1. INT. HOUSE - DAY', 's1'), card('c2', '2. EXT. YARD - DAY', 's2'), card('c3', 'My own title', 's3')];
    const moved = moveSceneAfter(bl, 's1', 's3');
    const out = renumberSceneCards(beats, moved);
    assert.equal(out[0].title, '3. INT. HOUSE - DAY');
    assert.equal(out[1].title, '1. EXT. YARD - DAY');
    assert.equal(out[2].title, 'My own title');
    assert.equal(out[0].sceneId, 's1', 'cards keep their scene');
  });
  it('scene numbers follow the new order', () => {
    assert.deepEqual(sceneNumbersOf(moveSceneAfter(script(), 's3', null)), { s3: 1, s1: 2, s2: 3 });
  });
});

describe('sceneMenu', () => {
  const base = { projectId: 'p1', editable: true, run: () => {} };
  const by = (items, cmd) => items.find((i) => i.cmd === cmd);
  it('a scene row: five commands in order, with shortcut hints', () => {
    const items = sceneMenuItems({ ...base, scene: { id: 's1' }, clipboard: null });
    assert.deepEqual(items.filter((i) => i.cmd).map((i) => i.cmd), ['cut', 'copy', 'paste', 'duplicate', 'delete']);
    assert.equal(by(items, 'copy').hint, 'Ctrl+C');
    assert.equal(sceneMenuItems({ ...base, mac: true, scene: { id: 's1' }, clipboard: null }).find((i) => i.cmd === 'copy').hint, '⌘C');
    assert.equal(by(items, 'delete').danger, true);
  });
  it('Paste is off with nothing held', () => {
    assert.equal(by(sceneMenuItems({ ...base, scene: { id: 's1' }, clipboard: null }), 'paste').disabled, true);
  });
  it('Viewing: Copy works, everything that changes the script is off', () => {
    const items = sceneMenuItems({ ...base, editable: false, scene: { id: 's1' }, clipboard: { kind: 'copy', projectId: 'p1', sceneId: 's2', heading: 'X' } });
    for (const c of ['cut', 'paste', 'duplicate', 'delete']) assert.equal(by(items, c).disabled, true, c);
    assert.ok(!by(items, 'copy').disabled);
  });
  it('the paste preview says what will happen', () => {
    const h = 'INT. HOUSE - DAY';
    assert.match(pasteState({ clipboard: { kind: 'copy', projectId: 'p1', heading: h }, projectId: 'p1', editable: true }).sub, /^Copy “INT. HOUSE - DAY” after this scene · with its Plan breakdown/);
    assert.match(pasteState({ clipboard: { kind: 'copy', projectId: 'p2', heading: h }, projectId: 'p1', editable: true }).sub, /after this scene · script only/);
    assert.match(pasteState({ clipboard: { kind: 'cut', projectId: 'p1', heading: h }, projectId: 'p1', editable: true, atStart: true }).sub, /^Move “INT. HOUSE - DAY” before the first scene/);
    assert.match(pasteState({ clipboard: { kind: 'cut', projectId: 'p1', heading: h }, projectId: 'p1', editable: true }).sub, /^Move “INT. HOUSE - DAY” after this scene/);
    const cross = pasteState({ clipboard: { kind: 'cut', projectId: 'p2', heading: h }, projectId: 'p1', editable: true });
    assert.equal(cross.disabled, true, 'a cut moves within its own script');
  });
  it('the Title Page row offers only Paste, labelled as the first scene', () => {
    const items = sceneMenuItems({ ...base, scene: null, clipboard: { kind: 'copy', projectId: 'p1', sceneId: 's2', heading: 'X' } });
    assert.equal(items.length, 1);
    assert.equal(items[0].cmd, 'paste');
    assert.match(items[0].sub, /before the first scene/);
  });
  it('a marked cut can be dropped again', () => {
    const items = sceneMenuItems({ ...base, scene: { id: 's1' }, clipboard: { kind: 'cut', projectId: 'p1', sceneId: 's1', heading: 'X' } });
    assert.match(by(items, 'cut').label, /marked/);
  });
  it('select runs the command', () => {
    const ran = [];
    const items = sceneMenuItems({ ...base, run: (c) => ran.push(c), scene: { id: 's1' }, clipboard: null });
    by(items, 'copy').onSelect();
    by(items, 'delete').onSelect();
    assert.deepEqual(ran, ['copy', 'delete']);
  });
});

describe('sceneKeyCommand: shortcuts that never get in the way', () => {
  const k = (key, o = {}) => sceneKeyCommand({ key, ...o });
  it('Ctrl/⌘ C X V D and Delete', () => {
    assert.equal(k('c', { ctrlKey: true }), 'copy');
    assert.equal(k('x', { metaKey: true }), 'cut');
    assert.equal(k('V', { ctrlKey: true }), 'paste');
    assert.equal(k('d', { ctrlKey: true }), 'duplicate');
    assert.equal(k('Delete'), 'delete');
    assert.equal(k('Backspace', { metaKey: true }), 'delete');
  });
  it('plain Backspace and letters, Shift and Alt combinations, are left alone', () => {
    assert.equal(k('Backspace'), null);
    assert.equal(k('c'), null);
    assert.equal(k('c', { ctrlKey: true, shiftKey: true }), null);
    assert.equal(k('d', { ctrlKey: true, altKey: true }), null);
    assert.equal(k('Delete', { shiftKey: true }), null);
    assert.equal(k('Backspace', { ctrlKey: true }), null);
  });
  it('selected text keeps ordinary Copy and Cut; IME composition is never touched', () => {
    assert.equal(sceneKeyCommand({ key: 'c', ctrlKey: true }, { selection: 'abc' }), null);
    assert.equal(sceneKeyCommand({ key: 'x', ctrlKey: true }, { selection: 'abc' }), null);
    assert.equal(sceneKeyCommand({ key: 'Delete', isComposing: true }), null);
    assert.equal(sceneKeyCommand({ key: 'v', ctrlKey: true, keyCode: 229 }), null);
  });
});

describe('splitScenes assumption', () => {
  it('a closing THE END is not part of the last scene', () => {
    assert.deepEqual(splitScenes(script()).ending.map((b) => b.id), ['t', 'end']);
  });
});

describe('placeCardForMovedScene: the card follows the scene when that is unambiguous', () => {
  const six = () => ['s1', 's2', 's3', 's4', 's5', 's6'].map((id) => B(id, 'scene', id));
  const mk = (id, sceneId, act, extra = {}) => ({ id, title: `t-${id}`, synopsis: `syn-${id}`, tags: ['plot'], act, sceneId, ...extra });
  const board = () => [mk('k1', 's1', 0), mk('k2', 's2', 0), mk('free', null, 1), mk('k3', 's3', 1), mk('k4', 's4', 1, { valueShift: 'x', emotion: 'e' }), mk('k5', 's5', 2), mk('k6', 's6', 3)];
  const placed = (id, after, beats = board()) => {
    const next = moveSceneAfter(six(), id, after);
    return { next, ...placeCardForMovedScene(beats, next, id) };
  };
  it('cross-act: into the act of the scene it follows, right after that scene’s card', () => {
    const r = placed('s4', 's1');
    assert.equal(r.beats.find((b) => b.id === 'k4').act, 0);
    assert.deepEqual(byAct(r.beats)[0].map((b) => b.id), ['k1', 'k4', 'k2']);
    assert.deepEqual(r.move.from, { act: 1, index: 2 });
    assert.deepEqual(r.move.to, { act: 0, index: 1 });
  });
  it('only that card changes: content, metadata, the independent card and every other card are identical', () => {
    const r = placed('s4', 's1');
    const strip = (b) => { const { act, ...rest } = b; return rest; }; // eslint-disable-line no-unused-vars
    const before = board();
    for (const b of before) assert.deepEqual(strip(r.beats.find((x) => x.id === b.id)), strip(b), b.id);
    for (const b of before.filter((x) => x.id !== 'k4')) assert.equal(r.beats.find((x) => x.id === b.id).act, b.act);
    assert.deepEqual(byAct(r.beats)[1].map((b) => b.id), ['free', 'k3'], 'the independent card keeps its place among the rest');
  });
  it('the Board’s own rule reads the same order back: dragging that card there would leave the script as pasted', () => {
    const r = placed('s4', 's1');
    assert.equal(moveSceneForBeats(r.next, r.beats, 's4'), r.next, 'the Board → script rule finds nothing left to move');
    for (const [id, after] of [['s6', null], ['s1', 's6'], ['s2', 's5']]) {
      const q = placed(id, after);
      assert.equal(moveSceneForBeats(q.next, q.beats, id), q.next, `${id} after ${after}`);
    }
  });
  it('to the front: before the card of the scene it now precedes', () => {
    const r = placed('s6', null);
    assert.equal(r.beats.find((b) => b.id === 'k6').act, 0);
    assert.deepEqual(byAct(r.beats)[0].map((b) => b.id), ['k6', 'k1', 'k2']);
  });
  it('to the end: the act of the last scene', () => {
    const r = placed('s1', 's6');
    assert.equal(r.beats.find((b) => b.id === 'k1').act, 3);
    assert.deepEqual(byAct(r.beats)[3].map((b) => b.id), ['k6', 'k1']);
  });
  it('a card in the same act only reorders; a scene whose neighbour has no card leaves its card alone', () => {
    const same = placed('s3', 's4'); // both in 2A
    assert.equal(same.move.from.act, same.move.to.act);
    assert.deepEqual(byAct(same.beats)[1].map((b) => b.id), ['free', 'k4', 'k3']);
    const few = [mk('k1', 's1', 0), mk('k3', 's3', 1), mk('k6', 's6', 3)];
    const r = placed('s6', 's2', few); // s2 has no card
    assert.equal(r.move, null);
    assert.equal(r.beats, few);
  });
  it('a scene with no card, or no cards at all, changes nothing; no card is ever created', () => {
    assert.equal(placed('s2', 's6', [mk('k1', 's1', 0), mk('k3', 's3', 1)]).move, null);
    const none = placed('s2', 's5', []);
    assert.deepEqual(none.beats, []);
  });
  it('undo and redo by moveBeat restore the board exactly', () => {
    const r = placed('s4', 's1');
    const back = moveBeat(r.beats, r.move.id, r.move.from.act, r.move.from.index);
    assert.deepEqual(back.map((b) => `${b.id}:${b.act}`), board().map((b) => `${b.id}:${b.act}`));
    const again = moveBeat(back, r.move.id, r.move.to.act, r.move.to.index);
    assert.deepEqual(again.map((b) => `${b.id}:${b.act}`), r.beats.map((b) => `${b.id}:${b.act}`));
  });
});
