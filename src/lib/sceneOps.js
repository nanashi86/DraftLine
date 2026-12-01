// Scene-level editing (Scenes list ⋯ menu): Copy, Cut, Paste, Duplicate and Delete a whole scene.
//
// A scene is its heading plus every block up to the next heading (sceneSync.splitScenes), so a scene
// travels with its action, dialogue, transitions and margin notes. Everything before the first heading
// (FADE IN:) and a closing THE END stay where they are, exactly as a Scene Board move leaves them.
//
// All pure: blocks in, blocks out. The same array comes back when an operation would change nothing,
// so the caller can tell a real change from a no-op by identity (the rule: only an operation whose
// result leaves the script in the same order is a no-op; moving a scene after its next neighbour is a
// real reorder).
//
// Copies are new elements: every block gets a fresh id, so the copy is a scene of its own for the
// Scene Board, the Plan and the schedule. Cut never copies anything: the move keeps the original
// ids, and with them the scene's card, breakdown and shooting day.

import { makeBlock, newId } from './screenplay.js';
import { splitScenes } from './sceneSync.js';
import { assignScene, normalizeProduction, setSceneEntry } from './productionData.js';
import { jsonCopy } from './passThrough.js';

const NOTE_LOG = 'noteLog';

/** The blocks of scene `sceneId` (heading first), or null when there is no such scene. */
export function sceneBlocks(blocks, sceneId) {
  const c = splitScenes(blocks).chunks.find((x) => x.id === sceneId);
  return c ? c.blocks.map((b) => ({ ...b })) : null;
}

/**
 * Fresh copies of a scene's blocks: new ids all through.
 *   notes 'current' — keep each note's current text, when it changed, whether it is resolved and who signed it; drop its history
 *   notes 'none'    — script only: no margin notes at all (a copy into another project)
 * A copied heading is marked `copied: true`: the one small stored field that keeps a Board card whose scene was
 * deleted from relinking to a copy with the same heading text (it survives saving, snapshots and backups).
 */
export function freshCopy(chunk, { notes = 'current' } = {}) {
  return chunk.map((b) => {
    const { [NOTE_LOG]: log, reviewNotes, ...rest } = b; // eslint-disable-line no-unused-vars -- reviewers' notes stay with the original lines
    const out = { ...jsonCopy(rest), id: newId() };
    if (b.type === 'scene') out.copied = true; // a copy no Board card may claim by heading text (sceneSync relink)
    if (notes === 'none') {
      delete out.note;
      delete out.noteAt;
      delete out.noteDone;
      delete out.noteBy;
    }
    return out;
  });
}

const join = ({ pre, chunks, ending }) => [...pre, ...chunks.flatMap((c) => c.blocks), ...ending];

/**
 * Insert `chunk` (a scene's blocks, heading first) after scene `afterId`; null puts it first, after
 * any lead-in before the first heading. Returns the new blocks, or null when `afterId` is no longer a scene.
 */
export function insertScene(blocks, chunk, afterId = null) {
  const parts = splitScenes(blocks);
  let at = 0;
  if (afterId !== null) {
    const k = parts.chunks.findIndex((c) => c.id === afterId);
    if (k < 0) return null;
    at = k + 1;
  }
  parts.chunks.splice(at, 0, { id: chunk[0].id, blocks: chunk });
  return join(parts);
}

/**
 * Move scene `sceneId` to sit after scene `afterId` (null: first). The same array comes back when that
 * leaves the order as it is (after itself, or after the scene it already follows); null when either
 * scene no longer exists.
 */
export function moveSceneAfter(blocks, sceneId, afterId = null) {
  const parts = splitScenes(blocks);
  const from = parts.chunks.findIndex((c) => c.id === sceneId);
  if (from < 0) return null;
  if (afterId === sceneId) return blocks;
  const [chunk] = parts.chunks.splice(from, 1);
  let at = 0;
  if (afterId !== null) {
    const k = parts.chunks.findIndex((c) => c.id === afterId);
    if (k < 0) return null;
    at = k + 1;
  }
  if (at === from) return blocks;
  parts.chunks.splice(at, 0, chunk);
  return join(parts);
}

/**
 * Delete scene `sceneId`. Deleting the only scene leaves DraftLine's blank script (one empty scene
 * heading), as File → New does. null when there is no such scene.
 */
export function removeScene(blocks, sceneId) {
  const parts = splitScenes(blocks);
  const k = parts.chunks.findIndex((c) => c.id === sceneId);
  if (k < 0) return null;
  parts.chunks.splice(k, 1);
  if (!parts.chunks.length) {
    const blank = makeBlock('scene');
    parts.chunks.push({ id: blank.id, blocks: [blank] });
  }
  return join(parts);
}

/**
 * The Plan breakdown of a copy: the same shared elements, linked from a new entry under the copy's
 * heading id (and a per-scene location override, if the original had one). No element is created and
 * no budget line is added, so reusable resources are never paid for twice; what the budget makes of
 * a scene's needs is the existing rules' (lib/budget.js), the copy simply being one more scene using them.
 * The copy is on no shooting day. The production unchanged when the original has no breakdown.
 */
export function copyBreakdown(production, fromId, toId) {
  const p = normalizeProduction(production);
  const entry = p.scenes[fromId];
  let out = production;
  if (entry) out = setSceneEntry(out, toId, entry);
  const site = p.locations?.scenes?.[fromId];
  if (site) {
    const r = assignScene(out, toId, site);
    if (!r.error) out = r.production;
  }
  return out;
}
