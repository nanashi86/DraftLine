// Phase 6 against the Scene Board's existing behaviour: a scene moved with the Scenes list (Cut → Paste) must
// leave the Board exactly as an equivalent manual Board move would — in both act structures, through 3 ⇄ 4
// switching (Synopsis and Treatment), Live Act Pacing and every card's content — and change nothing else.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { actPacing, byAct, moveBeat, structureFor } from '../src/lib/beats.js';
import { convertNotesActs, defaultStoryNotes } from '../src/lib/bible.js';
import { actLabelFor, sceneActs } from '../src/lib/sceneActs.js';
import { moveSceneAfter } from '../src/lib/sceneOps.js';
import { moveCardAndScene, placeCardForMovedScene, renumberSceneCards } from '../src/lib/sceneSync.js';

const IDS = ['s1', 's2', 's3', 's4', 's5', 's6'];
const script = () => IDS.map((id, i) => ({ id, type: 'scene', text: `INT. PLACE ${i + 1} - DAY` }));
const mk = (id, sceneId, act, extra = {}) => ({
  id, title: sceneId ? `${IDS.indexOf(sceneId) + 1}. INT. PLACE ${IDS.indexOf(sceneId) + 1} - DAY` : `own ${id}`, synopsis: `syn ${id}`, tags: ['plot', 'conflict'], act, sceneId, ...extra,
});
const board = () => [
  mk('k1', 's1', 0, { valueShift: 'hope', emotion: 'calm' }), mk('k2', 's2', 0), mk('own1', null, 1, { synopsis: 'an independent idea' }),
  mk('k3', 's3', 1), mk('k4', 's4', 1, { valueShift: 'dread', emotion: 'fear' }), mk('k5', 's5', 2), mk('k6', 's6', 3),
];
const eighths = (id) => ({ s1: 8, s2: 16, s3: 8, s4: 24, s5: 8, s6: 16 }[id]);
const scenesMeta = (blocks) => blocks.map((b) => ({ id: b.id, eighths: eighths(b.id) }));
const sig = (beats) => beats.map((b) => `${b.id}:${b.act}`).join(' ');

/** The Scenes-list route: move the scene, then its card follows. */
const viaList = (id, after) => {
  const blocks = moveSceneAfter(script(), id, after);
  const placed = placeCardForMovedScene(board(), blocks, id);
  return { blocks, beats: renumberSceneCards(placed.beats, blocks), move: placed.move };
};
/** The Board route: drag the same card to the same place. */
const viaBoard = (id, to) => {
  const card = board().find((b) => b.sceneId === id);
  const r = moveCardAndScene(board(), script(), card.id, to.act, to.index);
  return { blocks: r.blocks, beats: r.beats };
};

const CASES = [
  ['cross-act, up', 's4', 's1'],
  ['cross-act, down', 's1', 's5'],
  ['same act', 's3', 's4'],
  ['to the front', 's6', null],
  ['to the end', 's1', 's6'],
  ['at an act boundary', 's2', 's3'],
];

describe('a Scenes-list move equals the equivalent Board move', () => {
  for (const [name, id, after] of CASES) {
    it(name, () => {
      const a = viaList(id, after);
      assert.ok(a.move, 'the card follows');
      const b = viaBoard(id, a.move.to);
      assert.deepEqual(a.blocks.map((x) => x.id), b.blocks.map((x) => x.id), 'same script order');
      assert.equal(sig(a.beats), sig(b.beats), 'same card acts and order');
      assert.deepEqual(a.beats, b.beats, 'same cards, field for field (titles renumbered the same)');
    });
  }
});

describe('both act structures', () => {
  for (const mode of [3, 4]) {
    for (const [name, id, after] of CASES) {
      it(`${mode} acts · ${name}: the Scenes list shows the acts in order, and matches the Board route`, () => {
        const a = viaList(id, after);
        const labels = sceneActs(a.blocks.map((x) => x.id), a.beats, mode).map((x) => x.label);
        const order = structureFor(mode).map((c) => c.label);
        const idx = labels.filter(Boolean).map((l) => order.indexOf(l));
        assert.deepEqual(idx, [...idx].sort((x, y) => x - y), `no act repeats: ${labels.join(' ')}`);
        const b = viaBoard(id, a.move.to);
        assert.deepEqual(labels, sceneActs(b.blocks.map((x) => x.id), b.beats, mode).map((x) => x.label));
      });
      it(`${mode} acts · ${name}: Live Act Pacing is what the existing calculation gives for those cards`, () => {
        const a = viaList(id, after);
        const b = viaBoard(id, a.move.to);
        const pa = actPacing(a.beats, scenesMeta(a.blocks), mode);
        assert.deepEqual(pa, actPacing(b.beats, scenesMeta(b.blocks), mode));
        // and it is simply the share of each act's scenes (every scene counts once, in its card's act)
        const total = IDS.reduce((s, x) => s + eighths(x), 0);
        structureFor(mode).forEach((col, i) => {
          const sum = a.beats.filter((c) => c.sceneId && col.acts.includes(c.act)).reduce((s, c) => s + eighths(c.sceneId), 0);
          assert.equal(pa[i].eighths, sum);
          assert.equal(pa[i].pct, Math.round((sum / total) * 100));
        });
      });
    }
  }
  it('a card in Act 2B keeps its lane when 3 acts shows it as Act 2, and moving a scene to it uses that lane', () => {
    const a = viaList('s1', 's5'); // after the card in underlying act 2 (2B)
    assert.equal(a.beats.find((c) => c.id === 'k1').act, 2);
    assert.equal(actLabelFor(2, 3), 'Act 2');
    assert.equal(actLabelFor(2, 4), 'Act 2B');
  });
});

describe('switching 3 ⇄ 4 acts after a scene move', () => {
  const make = () => {
    const acts = (o) => ({ act1: '', act2: '', act2b: '', act3: '', ...o });
    return { ...defaultStoryNotes(), synopsis: acts({ act1: 'Setup.', act2: 'Escalation.\n\nMore.', act2b: 'Fall.\n\nCrisis.', act3: 'End.' }), treatment: acts({ act2: 'Sequence A.', act2b: 'Sequence B.' }) };
  };
  const NOTES = make(); // one object: default sections get random ids
  const notes = () => NOTES;
  for (const [name, id, after] of CASES) {
    it(`${name}: 4 → 3 → 4 gives back the Synopsis and Treatment exactly, as with the Board route`, () => {
      const a = viaList(id, after);
      const b = viaBoard(id, a.move.to);
      const three = convertNotesActs(notes(), 4, 3, { beats: a.beats, blocks: a.blocks });
      const back = convertNotesActs(three, 3, 4, { beats: a.beats, blocks: a.blocks });
      assert.deepEqual(back.synopsis, notes().synopsis);
      assert.deepEqual(back.treatment, notes().treatment);
      assert.deepEqual(back, convertNotesActs(convertNotesActs(notes(), 4, 3, { beats: b.beats, blocks: b.blocks }), 3, 4, { beats: b.beats, blocks: b.blocks }));
    });
  }
  it('3 → 4 with nothing remembered finds Act 2B from the Board and the script as it always did, the same for both routes', () => {
    const joined = { ...notes(), synopsis: { act1: 'A.', act2: 'Escalation.\n\nFall.', act2b: '', act3: 'End.' }, treatment: { act1: '', act2: '', act2b: '', act3: '' } };
    for (const [, id, after] of CASES) {
      const a = viaList(id, after);
      const b = viaBoard(id, a.move.to);
      assert.deepEqual(convertNotesActs(joined, 3, 4, { beats: a.beats, blocks: a.blocks }), convertNotesActs(joined, 3, 4, { beats: b.beats, blocks: b.blocks }));
    }
  });
  it('switching never moves a card (the Board’s own rule): the act numbers are not touched by the label change', () => {
    const a = viaList('s4', 's1');
    const before = sig(a.beats);
    convertNotesActs(notes(), 4, 3, { beats: a.beats, blocks: a.blocks });
    assert.equal(sig(a.beats), before);
  });
});

describe('cards, content and metadata', () => {
  it('linked and independent cards keep every field; only the moved card’s act and order change', () => {
    const a = viaList('s4', 's1');
    for (const orig of board()) {
      const now = a.beats.find((c) => c.id === orig.id);
      const { act, title, ...rest } = now; // eslint-disable-line no-unused-vars
      const { act: oa, title: ot, ...orest } = orig; // eslint-disable-line no-unused-vars
      assert.deepEqual(rest, orest, orig.id);
      if (orig.id !== 'k4') assert.equal(now.act, orig.act, `${orig.id} stays in its act`);
    }
    assert.deepEqual(byAct(a.beats)[1].map((c) => c.id), ['own1', 'k3'], 'the independent card keeps its place');
  });
  it('no card is created, none removed', () => {
    for (const [, id, after] of CASES) assert.equal(viaList(id, after).beats.length, board().length);
  });
  it('a scene whose neighbour has no card is left exactly as before (existing behaviour)', () => {
    const few = [mk('k1', 's1', 0), mk('k5', 's5', 2)];
    const blocks = moveSceneAfter(script(), 's5', 's2');
    const r = placeCardForMovedScene(few, blocks, 's5');
    assert.equal(r.beats, few);
  });
  it('moveBeat itself is unchanged: act and order only', () => {
    const moved = moveBeat(board(), 'k4', 0, 1);
    assert.deepEqual({ ...moved.find((c) => c.id === 'k4'), act: 1 }, board().find((c) => c.id === 'k4'));
  });
});
