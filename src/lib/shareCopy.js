// File → Share a Copy: an editable .draftline for a reader or co-writer. Backup Project stays the
// complete copy; this one is built from an explicit list of what may leave, and each optional part
// is simply never written unless the writer ticked it.
//
// Always included: the script, the title page and its formatting. Optional (all off by default,
// and never remembered, since every copy may go to someone different):
//   notes      — margin notes (block.note, noteAt, noteLog, noteDone, noteBy)
//   snapshots  — Snapshots (project.revisions). A snapshot that goes carries only the parts that
//                were ticked: with "notes" off its script has no margin notes, with "bible" off it
//                has no Story Bible, and so on, so nothing excluded hides inside an included one.
//   bible      — Story DNA, notes and character bios
//   board      — Scene Board cards (and the 3- or 4-act view)
//   production — Plan breakdowns, schedule and budget
//
// Notes from reviewers (block.reviewNotes, Phase 7C) are never in the list: they belong to the writer who brought them in, and a copy
// that carries them would pass one reviewer's words to the next.
//
// Script elements are rebuilt from a named list of fields (BLOCK_FIELDS) too, so a field no one has
// named never travels by accident. The cost: a field a future DraftLine adds to elements is left out
// of shared copies until it is added to that list (Backup Project still carries it).
//
// The file is a normal backup (backup.js): the project gets a brand-new id (so opening it can never
// replace the original), clean timestamps, no Project Lock or Viewing flag, no Story Glossary wording
// and none of the original's unrecognised fields. Provenance is a top-level `sharedFrom` that holds
// only the date and the DraftLine version.

import { BACKUP_FORMAT, BACKUP_VERSION } from './backup.js';
import { META_FIELDS, PROJECT_SCHEMA_VERSION, newProjectId } from './projectStorage.js';
import { normalizeStoryNotes } from './bible.js';
import { normalizeStoryDna } from './storyDna.js';
import { emptyProduction, normalizeProduction } from './productionData.js';

export const SHARE_PARTS = ['notes', 'snapshots', 'bible', 'board', 'production'];
/** Nothing is ticked to begin with. */
export const NO_PARTS = Object.freeze({ notes: false, snapshots: false, bible: false, board: false, production: false });

const clone = (v) => JSON.parse(JSON.stringify(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** True if anything the writer typed or switched on is in `v` (ids, versions and section names don't count). */
const hasContent = (v, key = '') => {
  if (['id', 'version', 'title'].includes(key)) return false;
  if (typeof v === 'string') return v.trim() !== '';
  if (v === true) return true;
  if (Array.isArray(v)) return v.some((x) => hasContent(x));
  if (v && typeof v === 'object') return Object.entries(v).some(([k, x]) => hasContent(x, k));
  return false;
};
const NOTE_FIELDS = ['note', 'noteAt', 'noteLog', 'noteDone', 'noteBy'];
// Every field a script element has today: its identity, text and formatting (`underline` is the older
// form of marks.u), the dual-dialogue flag, and the margin note with its history. Anything else on an
// element, such as a field a newer DraftLine adds, stays behind until it is named here on purpose.
// `copied` is a content-free flag (lib/sceneOps.js): a Scene Board card in the shared copy must not relink to it.
const BLOCK_FIELDS = ['id', 'type', 'text', 'marks', 'underline', 'dual', 'copied'];

/** Script elements, rebuilt from the fields above; margin notes (and their history) only if `notes`. */
function blocksFor(blocks, notes) {
  return blocks.map((b) => {
    const out = {};
    for (const k of notes ? [...BLOCK_FIELDS, ...NOTE_FIELDS] : BLOCK_FIELDS) if (b[k] !== undefined) out[k] = clone(b[k]);
    return out;
  });
}

const metaFor = (meta = {}) => {
  const out = {};
  for (const k of META_FIELDS) if (meta[k] !== undefined) out[k] = meta[k];
  out.fdxIncludeNotes = false; // a copy starts with margin notes out of Final Draft exports
  return out;
};

/** The Story Bible parts, or nothing. */
function bibleFor(src, on) {
  return on
    ? { characters: clone(src.characters || []), storyNotes: clone(src.storyNotes), storyDna: clone(src.storyDna) }
    : { characters: [] };
}

/** One snapshot, rebuilt from the parts that are going. */
function snapshotFor(rev, parts) {
  const out = {
    id: rev.id,
    label: rev.label,
    timestamp: rev.timestamp,
    script: blocksFor(rev.script, parts.notes),
    meta: metaFor(rev.meta),
    characters: [],
    beatBoard: [],
  };
  if (parts.bible) {
    out.characters = clone(rev.characters || []);
    if (rev.storyNotes !== undefined) out.storyNotes = clone(rev.storyNotes);
    if (rev.storyDna !== undefined) out.storyDna = clone(rev.storyDna);
  }
  if (parts.board) out.beatBoard = clone(rev.beatBoard || []);
  if (parts.production && rev.production) out.production = clone(rev.production);
  for (const k of ['pages', 'scenes', 'words']) if (rev[k] !== undefined) out[k] = rev[k];
  return out;
}

/** What a stored project record holds that Share a Copy can leave out (for the dialog's counts). */
export function shareCounts(record) {
  const r = record || {};
  const characters = (r.characters || []).length;
  const bibleHas = characters > 0
    || hasContent(normalizeStoryNotes(r.storyNotes))
    || hasContent(normalizeStoryDna(r.storyDna));
  return {
    notes: (r.script || []).filter((b) => typeof b?.note === 'string' && b.note.trim()).length,
    reviewerNotes: (r.script || []).reduce((n, b) => n + (Array.isArray(b?.reviewNotes) ? b.reviewNotes.filter((e) => e && !e.gone && typeof e.text === 'string').length : 0), 0),
    signedNotes: (r.script || []).filter((b) => typeof b?.note === 'string' && b.note.trim() && typeof b.noteBy === 'string' && b.noteBy.trim()).length,
    snapshots: (r.revisions || []).length,
    characters,
    bible: bibleHas,
    cards: (r.beats || []).length,
    production: !same(normalizeProduction(r.production), emptyProduction()),
  };
}

/** The .draftline object for `record` with only the ticked parts. */
export function createSharedCopy(record, parts = NO_PARTS, { actMode, appVersion = '', now = new Date(), id = newProjectId() } = {}) {
  if (!record || !Array.isArray(record.script)) throw new Error('Nothing to share');
  const p = { ...NO_PARTS, ...parts };
  const stamp = now.getTime();
  const app = appVersion ? `DraftLine ${appVersion}` : 'DraftLine';
  const project = {
    id,
    ...metaFor(record),
    script: blocksFor(record.script, p.notes),
    beats: p.board ? clone(record.beats || []) : [],
    ...bibleFor(record, p.bible),
    ...(p.production ? { production: clone(record.production || emptyProduction()) } : {}),
    revisions: p.snapshots ? (record.revisions || []).map((rev) => snapshotFor(rev, p)) : [],
    ...(Number.isFinite(record.pages) ? { pages: record.pages } : {}),
    ...(Number.isFinite(record.scenes) ? { scenes: record.scenes } : {}),
    createdAt: stamp,
    updatedAt: stamp,
    schemaVersion: PROJECT_SCHEMA_VERSION,
  };
  const copy = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    app,
    exportedAt: now.toISOString(),
    sharedFrom: { at: now.toISOString(), app },
    project,
  };
  if (p.board && (actMode === 3 || actMode === 4)) copy.board = { actMode };
  return copy;
}

export const serializeSharedCopy = (record, parts, options) => `${JSON.stringify(createSharedCopy(record, parts, options), null, 2)}\n`;
