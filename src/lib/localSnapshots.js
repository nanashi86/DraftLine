// Automatic snapshots and recently deleted scripts kept in this browser (App Storage: no Linked Folder).
//
// With a folder linked, automatic snapshots are files in <folder>/Snapshots (folderSync.js) and deleted scripts go
// to the folder's Trash; nothing here is used then, so nothing is kept twice. Without one, the same safety net
// lives in the library's own settings store, beside the projects but outside them:
//   - not inside the project record, so an autosave never carries megabytes of old drafts, and Backup Project
//     stays the size of the work (automatic snapshots are a local safety net; manual ones travel with backups);
//   - in this browser only. They are not a backup: clearing site data removes them with everything else.
//
//   autosnaps:<projectId>  → [revision + { auto: true, reason }]   newest last
//   trash:index            → [{ id, title, deletedAt }]             newest first
//   trash:<projectId>      → { record, autos, deletedAt }
//
// Retention: the newest AUTO_KEEP interval snapshots and the newest SAFETY_KEEP safety ones (taken right before
// Replace All, Fix All, an import, an append, a delete) per script; snapshots you take yourself live in the project
// and are never pruned. A deleted script is kept TRASH_DAYS days, then let go.

export const AUTO_KEEP = 10;
export const SAFETY_KEEP = 10;
export const TRASH_DAYS = 30;
/** An interval snapshot needs at least this many characters of script changed (or any change outside the script). */
export const MIN_CHANGE_CHARS = 50;

const autosKey = (projectId) => `autosnaps:${projectId}`;
const TRASH_INDEX = 'trash:index';
const trashKey = (projectId) => `trash:${projectId}`;
const list = (v) => (Array.isArray(v) ? v : []);

/** Which of `autos` to keep: the newest AUTO_KEEP interval ones and the newest SAFETY_KEEP safety ones. */
export function pruneAutos(autos, { keep = AUTO_KEEP, safetyKeep = SAFETY_KEEP } = {}) {
  const byTime = [...list(autos)].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const interval = byTime.filter((r) => !r.reason);
  const safety = byTime.filter((r) => r.reason);
  const kept = new Set([...interval.slice(-keep), ...safety.slice(-safetyKeep)]);
  return byTime.filter((r) => kept.has(r));
}

/**
 * Roughly how many characters of the script changed between two block lists: for each element, the span that
 * differs between its old and new text (common start and end left out), plus whole elements added or removed.
 */
export function scriptChange(before = [], after = []) {
  const old = new Map(before.map((b) => [b.id, b.text || '']));
  let n = 0;
  const seen = new Set();
  for (const b of after) {
    const a = old.get(b.id);
    const t = b.text || '';
    seen.add(b.id);
    if (a === undefined) { n += Math.max(1, t.length); continue; }
    if (a === t) continue;
    let s = 0;
    while (s < a.length && s < t.length && a[s] === t[s]) s += 1;
    let e = 0;
    while (e < a.length - s && e < t.length - s && a[a.length - 1 - e] === t[t.length - 1 - e]) e += 1;
    n += Math.max(a.length - s - e, t.length - s - e, 1);
  }
  for (const [id, t] of old) if (!seen.has(id)) n += Math.max(1, t.length);
  return n;
}

/** The store: anything with getSetting / setSetting (projectStorage's library, or a fake in tests). */
export function createLocalSnapshots(store) {
  return {
    async list(projectId) {
      return list(await store.getSetting(autosKey(projectId)));
    },
    /** Add `rev` (already marked auto) to `projectId`'s automatic snapshots, pruned. Resolves the kept list. */
    async add(projectId, rev) {
      const next = pruneAutos([...list(await store.getSetting(autosKey(projectId))), rev]);
      await store.setSetting(autosKey(projectId), next);
      return next;
    },
    async remove(projectId, id) {
      const cur = list(await store.getSetting(autosKey(projectId)));
      await store.setSetting(autosKey(projectId), cur.filter((r) => r.id !== id));
    },
    /** Keep a deleted script (its record and automatic snapshots) for TRASH_DAYS. */
    async trash(record, now = Date.now()) {
      if (!record?.id) return;
      const autos = list(await store.getSetting(autosKey(record.id)));
      const deletedAt = new Date(now).toISOString();
      await store.setSetting(trashKey(record.id), { record, autos, deletedAt });
      await store.setSetting(autosKey(record.id), null);
      const index = list(await store.getSetting(TRASH_INDEX)).filter((t) => t.id !== record.id);
      await store.setSetting(TRASH_INDEX, [{ id: record.id, title: record.title || 'Untitled', deletedAt }, ...index]);
    },
    /** Recently deleted scripts, newest first; anything older than TRASH_DAYS is let go on the way. */
    async trashed(now = Date.now()) {
      const index = list(await store.getSetting(TRASH_INDEX));
      const limit = now - TRASH_DAYS * 86400000;
      const keep = index.filter((t) => Date.parse(t.deletedAt) >= limit);
      if (keep.length !== index.length) {
        for (const t of index) if (!keep.includes(t)) await store.setSetting(trashKey(t.id), null);
        await store.setSetting(TRASH_INDEX, keep);
      }
      return keep;
    },
    /** Take a deleted script back out: resolves { record, autos } (the caller puts the record back), or null. */
    async untrash(projectId) {
      const entry = await store.getSetting(trashKey(projectId));
      await store.setSetting(trashKey(projectId), null);
      await store.setSetting(TRASH_INDEX, list(await store.getSetting(TRASH_INDEX)).filter((t) => t.id !== projectId));
      if (!entry?.record) return null;
      if (entry.autos?.length) await store.setSetting(autosKey(projectId), entry.autos);
      return { record: entry.record, autos: entry.autos || [] };
    },
  };
}
