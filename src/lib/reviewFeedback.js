// Reviewer feedback (Phase 7C): margin notes from a returned DraftLine copy, brought into the original script.
//
// A reviewer's note never becomes (or changes) one of the writer's own notes. It is stored beside them on the
// same element, in its own list:
//
//   block.reviewNotes — [{ key, by, at, text, log?, done?, was?, ofYours? } | { key, gone: true }]
//     key     — a fingerprint of (element id, reviewer name, the note's own time, text): what makes a second
//               import of the same returned file recognisable, so nothing is ever added twice
//     by      — the name the reviewer signed with ('' when unsigned)
//     at      — when the reviewer last edited the note (their clock, kept exactly)
//     text    — their note
//     log     — their earlier versions, as they sent them [{ at, text }] (at most NOTE_LOG_LIMIT)
//     done    — when they resolved it (their clock); the writer can also resolve or reopen an entry (that sets/clears this)
//     was     — fingerprints of earlier versions of this entry that were replaced by a newer import from the same name
//     ofYours — the note started from one of the writer's own notes (the reviewer edited it)
//     gone    — the writer removed the entry; only the fingerprint stays, so the same file can't bring it back
//
// A reviewer is never identified by name alone: entries are separate unless a note is plainly an edited version of one already here.
// Matching is strictly by exact element id (ids only DraftLine itself writes), never by text, position or
// guessing. A note whose element is no longer in the script is reported, not placed. Nothing about the
// script's text, formatting, title page, Board, Plan, Synopsis or Story Bible is read for writing, let
// alone changed: `applyImport` returns the same blocks with only `reviewNotes` altered.

import { ELEMENT_META } from './screenplay.js';
import { NOTE_LOG_LIMIT, hasNote } from './editorialNotes.js';
import { possiblyRelated } from './relatedScripts.js';

const ID_SHAPE = /^b[a-z0-9]{4,14}$/;

/** A short, stable fingerprint (FNV-1a, two lanes) of any string. Not security: just "have I seen this one". */
export function fingerprint(s) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b + c + i, 0x85ebca6b) >>> 0;
  }
  return `${a.toString(36)}${b.toString(36)}`;
}

export const noteKey = (id, by, at, text) => fingerprint(`${id}\n${by}\n${at ?? ''}\n${text}`);

const cleanName = (s) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, 40) : '');

/** The entries a writer sees (the removed ones are only fingerprints). */
export const reviewEntries = (b) => (Array.isArray(b?.reviewNotes) ? b.reviewNotes.filter((e) => e && !e.gone && typeof e.text === 'string') : []);
const seenKeys = (b) => {
  const out = new Set();
  for (const e of Array.isArray(b?.reviewNotes) ? b.reviewNotes : []) {
    if (!e) continue;
    if (e.key) out.add(e.key);
    for (const k of e.was || []) out.add(k);
  }
  return out;
};
export const isEntryDone = (e) => Number.isFinite(e?.done);

/** Reviewer feedback still open on this element. */
export const hasFeedback = (b) => reviewEntries(b).some((e) => !isEntryDone(e));
export const hasAnyFeedback = (b) => reviewEntries(b).length > 0;

export function feedbackCounts(blocks) {
  let open = 0;
  let resolved = 0;
  for (const b of blocks) for (const e of reviewEntries(b)) (isEntryDone(e) ? (resolved += 1) : (open += 1));
  return { open, resolved };
}

const excerpt = (text, n = 70) => {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

/** Every reviewer entry in script order, for the Notes drawer. */
export function feedbackLines(blocks, pageOf) {
  const out = [];
  for (const b of blocks) {
    for (const e of reviewEntries(b)) {
      out.push({
        id: b.id,
        key: e.key,
        label: ELEMENT_META[b.type]?.label || b.type,
        excerpt: excerpt(b.text) || '(empty line)',
        page: pageOf?.[b.id] ?? pageOf?.get?.(b.id) ?? null,
        by: e.by || '',
        at: e.at ?? null,
        text: e.text,
        log: Array.isArray(e.log) ? [...e.log].reverse() : [],
        done: isEntryDone(e),
        doneAt: isEntryDone(e) ? e.done : null,
        ofYours: !!e.ofYours,
      });
    }
  }
  return out;
}

const mapEntry = (blocks, id, key, fn) => blocks.map((b) => (b.id !== id || !Array.isArray(b.reviewNotes)
  ? b
  : { ...b, reviewNotes: b.reviewNotes.map((e) => (e && e.key === key && !e.gone ? fn(e) : e)) }));

/** The writer marks a reviewer's note dealt with. Only this entry changes. */
export const resolveReview = (blocks, id, key, now = Date.now()) => mapEntry(blocks, id, key, (e) => (isEntryDone(e) ? e : { ...e, done: now }));
export const reopenReview = (blocks, id, key) => mapEntry(blocks, id, key, (e) => {
  const { done, ...rest } = e; // eslint-disable-line no-unused-vars
  return rest;
});
/** Remove one entry. Its fingerprint stays so the same returned file can't add it again. */
export const removeReview = (blocks, id, key) => mapEntry(blocks, id, key, (e) => ({ key: e.key, ...(e.was?.length ? { was: e.was } : {}), gone: true }));

/** Entries of two merged elements, so joining two lines never loses feedback. */
export const mergeReviewNotes = (a, b) => {
  const all = [...(Array.isArray(a?.reviewNotes) ? a.reviewNotes : []), ...(Array.isArray(b?.reviewNotes) ? b.reviewNotes : [])];
  return all.length ? { reviewNotes: all } : {};
};

/**
 * What a returned file offers, without changing anything.
 * `file` is the parsed project record ({ title, script }); `blocks` is the open script.
 * Items, each with a `status`:
 *   ready      — the line is in your script and reads the same: offered, ticked
 *   changed    — the line is in your script but its text differs: offered, not ticked
 *   missing    — no such line in your script: listed, never added
 *   ambiguous  — the file lists that line more than once: listed, never added
 *   imported   — this very note was already brought in (or removed): counted, not offered again
 *   own        — it is just your own note coming back: counted, not offered
 */
export function planImport(blocks, file) {
  const mine = new Map();
  const dupMine = new Set();
  for (const b of blocks) {
    if (mine.has(b.id)) dupMine.add(b.id);
    mine.set(b.id, b);
  }
  const theirs = Array.isArray(file?.script) ? file.script : [];
  const count = new Map();
  for (const t of theirs) if (t && typeof t.id === 'string') count.set(t.id, (count.get(t.id) || 0) + 1);

  const items = [];
  let noteCount = 0;
  for (const t of theirs) {
    if (!t || typeof t.id !== 'string' || !hasNote(t) || !t.note.trim()) continue;
    noteCount += 1;
    const by = cleanName(t.noteBy);
    const at = Number.isFinite(t.noteAt) ? t.noteAt : null;
    const log = (Array.isArray(t.noteLog) ? t.noteLog : [])
      .filter((e) => e && typeof e.text === 'string' && e.text.trim() && Number.isFinite(e.at))
      .map((e) => ({ at: e.at, text: e.text })).slice(-NOTE_LOG_LIMIT);
    const base = {
      id: t.id,
      key: noteKey(t.id, by, at, t.note),
      by,
      at,
      text: t.note,
      log,
      ...(Number.isFinite(t.noteDone) ? { done: t.noteDone } : {}),
      theirLine: excerpt(t.text),
    };
    const mineB = ID_SHAPE.test(t.id) ? mine.get(t.id) : null;
    if (!mineB || dupMine.has(t.id)) { items.push({ ...base, status: 'missing' }); continue; }
    const label = ELEMENT_META[mineB.type]?.label || mineB.type;
    const line = { label, excerpt: excerpt(mineB.text) || '(empty line)' };
    if (count.get(t.id) > 1) { items.push({ ...base, ...line, status: 'ambiguous' }); continue; }
    if (hasNote(mineB) && (mineB.note === t.note || (mineB.noteLog || []).some((e) => e.text === t.note))) {
      items.push({ ...base, ...line, status: 'own' });
      continue;
    }
    if (seenKeys(mineB).has(base.key)) { items.push({ ...base, ...line, status: 'imported' }); continue; }
    const ofYours = hasNote(mineB) && (t.noteLog || []).some((e) => e?.text === mineB.note);
    // A name alone never identifies a reviewer (two people can share initials, or sign nothing). A returned note
    // replaces an earlier entry only when it carries that entry's own text in its history: the same note, edited.
    const earlier = by ? reviewEntries(mineB).find((e) => e.by === by && log.some((l) => l.text === e.text)) : null;
    const sameLine = mineB.type === t.type && mineB.text === t.text;
    items.push({ ...base, ...line, status: sameLine ? 'ready' : 'changed', ...(ofYours ? { ofYours: true } : {}), ...(earlier ? { updates: earlier.key } : {}) });
  }
  const by = (s) => items.filter((i) => i.status === s);
  return {
    items,
    ready: by('ready'),
    changed: by('changed'),
    missing: by('missing'),
    ambiguous: by('ambiguous'),
    imported: by('imported'),
    own: by('own'),
    noteCount,
    // A file that shares too little with this script is probably not a copy of it: nothing is pre-ticked.
    related: possiblyRelated(blocks, theirs),
    // Everyone whose notes are in the file and not already here, in the order they appear ('' is an unsigned reviewer).
    reviewers: [...new Set(items.filter((i) => i.status !== 'imported' && i.status !== 'own').map((i) => i.by || ''))],
    fresh: items.filter((i) => i.status !== 'imported' && i.status !== 'own').length,
  };
}

/**
 * Add the chosen notes (items from planImport with status ready or changed). Only `reviewNotes` is written;
 * every other field of every element is returned as it was, and the writer's own notes are never read or
 * touched. An edited version of a note that is already here (same name, and its history holds that entry's text)
 * replaces that entry, the older text going into its history; anything else is added beside what is there,
 * so two reviewers who share a name, or who both left no name, never overwrite each other. Returns { blocks, added, updated }.
 */
export function applyImport(blocks, chosen) {
  const byId = new Map();
  for (const it of chosen) {
    if (it.status !== 'ready' && it.status !== 'changed') continue;
    byId.set(it.id, [...(byId.get(it.id) || []), it]);
  }
  let added = 0;
  let updated = 0;
  const next = blocks.map((b) => {
    const list = byId.get(b.id);
    if (!list) return b;
    let entries = Array.isArray(b.reviewNotes) ? [...b.reviewNotes] : [];
    for (const it of list) {
      if (seenKeys({ reviewNotes: entries }).has(it.key)) continue;
      const entry = {
        key: it.key,
        by: it.by,
        at: it.at,
        text: it.text,
        ...(it.log.length ? { log: it.log } : {}),
        ...(Number.isFinite(it.done) ? { done: it.done } : {}),
        ...(it.ofYours ? { ofYours: true } : {}),
      };
      const i = it.updates ? entries.findIndex((e) => e && !e.gone && e.key === it.updates) : -1;
      if (i >= 0) {
        const old = entries[i];
        const log = [...(old.log || []), { at: old.at ?? it.at ?? 0, text: old.text }, ...entry.log || []].slice(-NOTE_LOG_LIMIT);
        entries[i] = { ...entry, log, was: [...(old.was || []), old.key] };
        updated += 1;
      } else {
        entries = [...entries, entry];
        added += 1;
      }
    }
    return { ...b, reviewNotes: entries };
  });
  return { blocks: next, added, updated };
}

const WHY = { changed: 'the line has changed', missing: 'not in your script', ambiguous: 'listed more than once in their file' };

/** The plain-text list of notes that were left out (items from planImport), for "Copy this list". */
export function unplacedList(items, title = '') {
  return [
    `Notes not added${title ? ` from “${title}”` : ''}:`,
    ...items.map((i) => `- ${i.by || 'Unsigned'} (${WHY[i.status] || 'not added'}) — ${i.label || 'Line'}: ${i.excerpt || i.theirLine || ''}\n  ${i.text.replace(/\s+/g, ' ').trim()}`),
  ].join('\n');
}
