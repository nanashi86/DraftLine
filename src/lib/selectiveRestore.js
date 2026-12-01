// Selective restore (Compare → Restore this line / Bring back): take ONE whole element, or one whole
// deleted scene, from the other side of a comparison (a snapshot, another script, a returned file)
// into the open script, and leave everything else exactly as it is.
//
// All pure: blocks in, blocks out, nothing mutated. The caller writes the result as one undo step.
//
// Deliberately narrow:
//   · the script text only. Board cards, Plan breakdowns, the schedule, the budget, the title page,
//     the Story Bible and every margin note are never read or written here;
//   · whole elements only (no word-level pick, no multi-select, no bulk);
//   · nothing is offered on lines that exist only in your draft (that would delete newer work), nor on
//     elements that merely moved (they are in your draft, only somewhere else).
//
// Which side is which: the Compare window can be swapped, so a row's `old` / `new` may be either script.
// `swapped` says so, and every function here goes by "source" (the script being taken from) and "draft"
// (the open script, always the destination), never by left and right.

import { jsonCopy } from './passThrough.js';
import { newId } from './screenplay.js';
import { sceneNumbersOf, splitScenes } from './sceneSync.js';
import { insertScene } from './sceneOps.js';

/** The margin-note fields. A restored line never carries notes in (a note belongs to the script it was written in). */
const NOTE_FIELDS = ['note', 'noteAt', 'noteLog', 'noteDone', 'noteBy', 'reviewNotes'];

/** Text, formatting marks, type and dual flag: the four things "Restore this line" replaces, together. */
const LINE_FIELDS = ['text', 'marks', 'type', 'dual'];

export const REASONS = {
  sceneSwap: 'A scene heading can’t be swapped with another kind of line here.',
  noAnchor: 'Nothing next to this line is in your draft, so there is no place to put it.',
  noSceneAnchor: 'No scene next to this one is in your draft, so there is no place to put it.',
  partScene: 'Part of this scene is still in your draft. Bring back its lines one at a time.',
  moved: 'Moved in your draft. Nothing to bring back.',
  gone: 'This line is no longer in the comparison. Close and reopen it.',
  same: 'Your draft already has this.',
};

const byId = (blocks) => new Map(blocks.map((b) => [b.id, b]));
const idSet = (blocks) => new Set(blocks.map((b) => b.id));
const stripNotes = (b) => {
  const out = jsonCopy(b);
  for (const k of NOTE_FIELDS) delete out[k];
  return out;
};

/**
 * The element after which (or, failing that, before which) `id` should sit in the draft: the nearest
 * element before it in the source that the draft still has (by id), else the nearest one after it.
 * { after: id } | { before: id } | null.
 */
export function anchorFor(source, draft, id) {
  const k = source.findIndex((b) => b.id === id);
  if (k < 0) return null;
  const have = idSet(draft);
  for (let i = k - 1; i >= 0; i--) if (have.has(source[i].id)) return { after: source[i].id };
  for (let i = k + 1; i < source.length; i++) if (have.has(source[i].id)) return { before: source[i].id };
  return null;
}

/**
 * Where a whole scene goes: a scene boundary, never the middle of a scene. After the nearest scene before it
 * (in the source) that the draft still has, else before the nearest one after it. { afterId } with afterId
 * null meaning "first"; null when the two scripts share no scene.
 */
export function sceneAnchorFor(source, draft, sceneId) {
  const heads = source.filter((b) => b.type === 'scene').map((b) => b.id);
  const k = heads.indexOf(sceneId);
  if (k < 0) return null;
  const live = draft.filter((b) => b.type === 'scene').map((b) => b.id);
  const have = new Set(live);
  for (let i = k - 1; i >= 0; i--) if (have.has(heads[i])) return { afterId: heads[i] };
  for (let i = k + 1; i < heads.length; i++) {
    if (have.has(heads[i])) {
      const at = live.indexOf(heads[i]);
      return { afterId: at > 0 ? live[at - 1] : null };
    }
  }
  return null;
}

const sourceChunk = (source, sceneId) => splitScenes(source).chunks.find((c) => c.id === sceneId)?.blocks || null;

/**
 * "Restore this line" / "Use this version": the draft element `dstId` takes the source element `srcId`'s
 * text, marks, type and dual flag, all together (marks are positions in the text, so they always travel with
 * it). Its id, notes and everything around it stay. { blocks } or { error }.
 */
export function restoreLine(draft, source, { srcId, dstId }) {
  const from = source.find((b) => b.id === srcId);
  const at = draft.findIndex((b) => b.id === dstId);
  if (!from || at < 0) return { error: REASONS.gone };
  const to = draft[at];
  if ((from.type === 'scene') !== (to.type === 'scene')) return { error: REASONS.sceneSwap };
  const next = { ...to };
  for (const k of LINE_FIELDS) {
    if (from[k] === undefined) delete next[k];
    else next[k] = jsonCopy(from[k]);
  }
  if (JSON.stringify(next) === JSON.stringify(to)) return { error: REASONS.same };
  const blocks = draft.slice();
  blocks[at] = next;
  return { blocks, count: 1 };
}

/**
 * "Bring back" / "Add this line": one element the draft doesn't have, put next to the line it followed
 * (anchorFor). It keeps its id when the draft has no such id, otherwise it gets a fresh one. Never a scene
 * heading (a whole scene goes through bringBackScene). { blocks } or { error }.
 */
export function bringBack(draft, source, { id }) {
  const from = source.find((b) => b.id === id);
  if (!from) return { error: REASONS.gone };
  if (from.type === 'scene') return { error: REASONS.sceneSwap };
  const where = anchorFor(source, draft, id);
  if (!where) return { error: REASONS.noAnchor };
  const made = stripNotes(from);
  if (draft.some((b) => b.id === made.id)) made.id = newId();
  const k = draft.findIndex((b) => b.id === (where.after ?? where.before));
  const blocks = draft.slice();
  blocks.splice(where.after ? k + 1 : k, 0, made);
  return { blocks, count: 1 };
}

/**
 * Whether scene `sceneId` can come back whole: the heading and every line under it are absent from the
 * draft. (When part of it is still there, those lines would be duplicated or reordered, so it isn't offered.)
 */
export function wholeSceneMissing(source, draft, sceneId) {
  const chunk = sourceChunk(source, sceneId);
  if (!chunk) return false;
  const have = idSet(draft);
  return chunk.every((b) => !have.has(b.id));
}

/**
 * "Bring back scene": the deleted scene's heading and lines, after the scene it followed.
 *   reuse: true  — every element keeps its old id (when free), so a Board card, Plan breakdown or shooting day
 *                  still waiting under the heading's id reattaches by itself. Only for a scene this project
 *                  had, which the caller establishes (see the dialog); never assumed.
 *   reuse: false — a new scene: fresh ids all through and the heading marked `copied`, so no card is ever
 *                  matched to it by heading text (the same rule as Paste Scene).
 * Notes are never carried. { blocks, count } or { error }.
 */
export function bringBackScene(draft, source, { sceneId, reuse = false }) {
  const chunk = sourceChunk(source, sceneId);
  if (!chunk) return { error: REASONS.gone };
  if (!wholeSceneMissing(source, draft, sceneId)) return { error: REASONS.partScene };
  const where = sceneAnchorFor(source, draft, sceneId);
  if (!where) return { error: REASONS.noSceneAnchor };
  const made = chunk.map((b) => {
    const out = stripNotes(b);
    if (!reuse) out.id = newId();
    return out;
  });
  if (!reuse) made[0].copied = true;
  const blocks = insertScene(draft, made, where.afterId);
  if (!blocks) return { error: REASONS.noSceneAnchor };
  return { blocks, count: made.length };
}

// ---- What a Compare row offers ---------------------------------------------------------------------------

/**
 * What is waiting under a scene id in this project once it comes back with that id: its Plan breakdown,
 * its shooting day, the Board card that still points at it. Read only.
 */
export function waitingUnder(sceneId, { production, beats } = {}) {
  const entry = production?.scenes?.[sceneId];
  const KINDS = [
    ['extras', 'extra', 'extras'], ['props', 'prop', 'props'], ['wardrobe', 'wardrobe item', 'wardrobe items'], ['makeup', 'makeup item', 'makeup items'],
    ['vehicles', 'vehicle', 'vehicles'], ['stunts', 'stunt', 'stunts'], ['sfx', 'SFX item', 'SFX items'], ['vfx', 'VFX item', 'VFX items'],
  ];
  const parts = [];
  for (const [key, one, many] of KINDS) {
    // The links to shared elements are the source of truth; the plain lists are what older files carry.
    const linked = Array.isArray(entry?.links?.[key]) ? entry.links[key].length : 0;
    const listed = Array.isArray(entry?.[key]) ? entry[key].length : 0;
    const n = Math.max(linked, listed);
    if (n) parts.push(`${n} ${n === 1 ? one : many}`);
  }
  if (typeof entry?.notes === 'string' && entry.notes.trim()) parts.push('production notes');
  const days = Array.isArray(production?.schedule?.days) ? production.schedule.days : [];
  const k = days.findIndex((d) => Array.isArray(d?.sceneIds) && d.sceneIds.includes(sceneId));
  const card = (beats || []).find((b) => b.sceneId === sceneId);
  return {
    breakdown: parts.length ? parts.join(', ') : null,
    day: k >= 0 ? `Day ${k + 1}` : null,
    card: card ? (card.title || 'Untitled card') : null,
  };
}

/**
 * The action, if any, that a Compare row offers: null (nothing), or
 *   { kind: 'line' | 'element' | 'scene', label, disabled, hint, … }
 * `hint` is the one line shown beside a disabled or informational action ("Moved…").
 *
 *   rows are those of diffScripts(before, after); `swapped` says that `before` is the draft.
 *   other: true for another script or a file (wording "Use this version", "Add this line").
 *   blocked: a reason string when the draft can't be changed now (Viewing, locked), else null.
 */
export function makeRestorer({ source, draft, swapped = false, other = false, blocked = null }) {
  const sideSrc = swapped ? 'new' : 'old';
  const sideDst = swapped ? 'old' : 'new';
  const inDraft = idSet(draft);
  const inSource = byId(source);
  const missingScene = new Map(); // sceneId → whether the whole scene can come back
  const covered = new Set(); // lines inside a scene that is offered whole: no action of their own
  const heads = source.filter((b) => b.type === 'scene');
  for (const h of heads) {
    if (inDraft.has(h.id)) continue;
    const whole = wholeSceneMissing(source, draft, h.id);
    missingScene.set(h.id, whole);
    if (whole) for (const b of sourceChunk(source, h.id).slice(1)) covered.add(b.id);
  }
  const numbers = sceneNumbersOf(draft);
  const sceneAfterLabel = (afterId) => (afterId ? `after scene ${numbers[afterId]}` : 'at the start');

  const off = (a) => (blocked ? { ...a, disabled: true, blocked: true } : a);

  return {
    actionFor(row) {
      if (!row || row.kind === 'same') return null;
      const src = row[sideSrc];
      const dst = row[sideDst];
      if (!src) return null; // only in your draft: undoing something newer is not offered
      if (dst) {
        // The same element, edited (or retyped): take the other side's text, marks, type and dual flag.
        const a = { kind: 'line', label: other ? 'Use this version' : 'Restore this line', srcId: src.id, dstId: dst.id, disabled: false };
        if ((src.type === 'scene') !== (dst.type === 'scene')) return off({ ...a, disabled: true, hint: REASONS.sceneSwap });
        return off(a);
      }
      // Only in the source: bring it back, unless it is in your draft under its own id (it only moved).
      if (inDraft.has(src.id)) return { kind: 'moved', hint: REASONS.moved, disabled: true };
      if (covered.has(src.id)) return null; // the scene's heading row carries the action for all of it
      if (src.type === 'scene') {
        const chunk = sourceChunk(source, src.id);
        if (!chunk) return null;
        const a = { kind: 'scene', label: other ? 'Add scene…' : 'Bring back scene…', sceneId: src.id, count: chunk.length, heading: src.text || '', disabled: false };
        if (!missingScene.get(src.id)) return off({ ...a, disabled: true, hint: REASONS.partScene });
        const where = sceneAnchorFor(source, draft, src.id);
        if (!where) return off({ ...a, disabled: true, hint: REASONS.noSceneAnchor });
        return off({ ...a, where: sceneAfterLabel(where.afterId), afterId: where.afterId });
      }
      if (!inSource.has(src.id)) return null;
      const a = { kind: 'element', label: other ? 'Add this line' : 'Bring back', id: src.id, disabled: false };
      if (!anchorFor(source, draft, src.id)) return off({ ...a, disabled: true, hint: REASONS.noAnchor });
      return off(a);
    },
    /** How many lines go with a scene row: its heading plus the rest of the scene (for "and 6 more elements"). */
    extra(sceneId) {
      const chunk = sourceChunk(source, sceneId);
      return chunk ? chunk.length - 1 : 0;
    },
  };
}

/** Run an action (as makeRestorer offers it) on the draft. { blocks, count } or { error }. */
export function applyAction(draft, source, action, { reuse = false } = {}) {
  if (!action || action.disabled) return { error: action?.hint || REASONS.gone };
  if (action.kind === 'line') return restoreLine(draft, source, { srcId: action.srcId, dstId: action.dstId });
  if (action.kind === 'element') return bringBack(draft, source, { id: action.id });
  if (action.kind === 'scene') return bringBackScene(draft, source, { sceneId: action.sceneId, reuse });
  return { error: REASONS.gone };
}
