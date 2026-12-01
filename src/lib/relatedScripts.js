// Shared copies and "Possibly related" scripts (Phase 7B).
//
// Two small, local ideas, both deliberately modest:
//
//  1. A shared copy knows it is one. Share a Copy writes a top-level `sharedFrom { at, app }`; when
//     such a file is opened, the new project keeps `receivedCopy { at, app }` so Projects can show a
//     quiet "Shared copy · Nov 20" label. Nothing about the sender (no project id, name or address)
//     is in the file, so nothing about the sender can be shown.
//
//  2. Two scripts in your library might be versions of the same script. Share a Copy keeps every
//     element's id, so a script someone returned to you shares ids with the one you sent. That is
//     evidence, not proof: ids are random per element, but a duplicate, a restored backup or a
//     script copied by hand also shares them, and a heavily rewritten script shares few. So the
//     result is only ever called "Possibly related", it is never stored, and it is worked out on
//     demand from what is in your library. DraftLine does not claim to know.
//
// Safeguards against false suggestions (each is tested in tests/relatedScripts.test.js):
//   - only ids in DraftLine's own element-id shape count (a hand-numbered or imported id doesn't);
//   - an element counts only when its type matches too, and it isn't blank;
//   - scenes pasted from elsewhere (`copied`) never count, even though they were given fresh ids;
//   - there must be at least MIN_SHARED such elements, at least MIN_SHARE of the smaller script,
//     and some of them must still read exactly the same: a handful of shared ids is not enough.

export const MIN_SHARED = 6;
export const MIN_SHARE = 0.25;
export const MIN_SAME_TEXT = 3;

/** DraftLine's element ids (screenplay.js newId): "b" + a 5-character session seed + a counter. */
const ID_SHAPE = /^b[a-z0-9]{4,14}$/;

const counted = (b) => b && typeof b.id === 'string' && ID_SHAPE.test(b.id) && b.copied !== true
  && typeof b.text === 'string' && b.text.trim() !== '';

/** What a script has in common with another, for the checks above. Counts stay inside DraftLine. */
export function sharedElements(a = [], b = []) {
  const mine = new Map();
  let mineCount = 0;
  for (const x of a) {
    if (!counted(x)) continue;
    mine.set(x.id, x);
    mineCount += 1;
  }
  let theirCount = 0;
  let shared = 0;
  let sameText = 0;
  for (const y of b) {
    if (!counted(y)) continue;
    theirCount += 1;
    const x = mine.get(y.id);
    if (!x || x.type !== y.type) continue;
    shared += 1;
    if (x.text === y.text) sameText += 1;
  }
  return { shared, sameText, smaller: Math.min(mineCount, theirCount) };
}

/** True when two scripts share enough to be worth suggesting as "Possibly related". */
export function possiblyRelated(a, b) {
  const { shared, sameText, smaller } = sharedElements(a, b);
  return shared >= MIN_SHARED && sameText >= MIN_SAME_TEXT && smaller > 0 && shared / smaller >= MIN_SHARE;
}

/** 0–1: how much of the smaller script still reads the same. Only used to order suggestions. */
export function shareOf(a, b) {
  const { sameText, smaller } = sharedElements(a, b);
  return smaller ? sameText / smaller : 0;
}

/**
 * The library's scripts for the Compare with… list, split in two: the ones that are possibly related to
 * `script` (most alike first) and the rest (most recently edited first). The open script itself is left out.
 * `library` is [{ id, title, script, updatedAt, receivedCopy? }].
 */
export function sortForCompare(script, activeId, library = []) {
  const related = [];
  const others = [];
  for (const p of library) {
    if (!p || p.id === activeId || !Array.isArray(p.script)) continue;
    (possiblyRelated(script, p.script) ? related : others).push(p);
  }
  related.sort((x, y) => shareOf(script, y.script) - shareOf(script, x.script) || (y.updatedAt || 0) - (x.updatedAt || 0));
  others.sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0));
  return { related, others };
}

/** `sharedFrom` / `receivedCopy` as stored: { at: ISO date string, app: short text }, or null if it isn't one. */
export function cleanReceived(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  if (typeof v.at !== 'string' || Number.isNaN(Date.parse(v.at))) return null;
  const app = typeof v.app === 'string' ? v.app.slice(0, 60) : '';
  return { at: new Date(v.at).toISOString(), app };
}

/** "Nov 20" (with the year when it isn't this year) for the Shared copy label. */
export function sharedDate(iso, now = new Date()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const opts = d.getFullYear() === now.getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' };
  return d.toLocaleDateString('en-US', opts);
}
