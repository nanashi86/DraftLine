import { useEffect, useMemo, useState } from 'react';
import { changedScenes, foldRows } from '../lib/scriptDiff.js';
import { diffScriptsAsync } from '../lib/scriptDiffAsync.js';
import { CompareRows } from './CompareRows.js';
import { Dialog } from './Snapshots.jsx';
import { snapshotTime as when } from '../lib/revisions.js';
import './SnapshotCompare.css';

const MODE_KEY = 'draftline.compareMode';
const readMode = () => {
  try { return localStorage.getItem(MODE_KEY) === 'split' ? 'split' : 'unified'; } catch { return 'unified'; }
};
const saveMode = (m) => {
  try { localStorage.setItem(MODE_KEY, m); } catch { /* private window: just this session */ }
};

const count = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/**
 * Compare with… (File menu) reuses this window for another script or a .draftline file: pass `other`
 * ({ title, kind: 'script' | 'file', fileName? }, with its `script` blocks) instead of a snapshot. Same
 * rows, same read-only guarantee; plus Swap sides, which only changes which side is on the left.
 * Neither side is ever written to.
 *
 * Snapshots → Compare: a snapshot's script against the current draft, read-only, in its own
 * modal over the Snapshots list. Inline or Side by Side; Close Comparison (or Esc) goes back
 * to the list. The diff runs off the main thread (scriptDiffAsync); nothing here can change
 * the script, the snapshot or what's saved.
 */
export default function SnapshotCompare({ revision, other = null, current, onClose }) {
  const [mode, setMode] = useState(readMode);
  const [done, setDone] = useState(null); // { swapped, r }: the diff for one orientation
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(() => new Set());
  // What's on screen when Compare was clicked: the modal makes the editor inert while it's open.
  const [draft] = useState(current);
  const [swapped, setSwapped] = useState(false);
  const before = other ? other.script : revision.script;

  useEffect(() => {
    const ctrl = new AbortController();
    diffScriptsAsync(swapped ? draft : before, swapped ? before : draft, { signal: ctrl.signal }).then(
      (r) => setDone({ swapped, r }),
      (err) => { if (err?.name !== 'AbortError') setError(err); },
    );
    return () => ctrl.abort();
  }, [before, draft, swapped]);

  const result = done && done.swapped === swapped ? done.r : null; // the other orientation's diff is stale
  const rows = useMemo(() => (result ? foldRows(result.rows, { open }) : []), [result, open]);
  const pick = (m) => { setMode(m); saveMode(m); };
  const s = result?.stats;
  const touched = useMemo(() => (result ? changedScenes(result.rows) : []), [result]);
  const identical = s && !s.added && !s.deleted && !s.changed;
  const name = other ? other.title : revision.label;
  const sideNames = other
    ? [other.kind === 'file' ? `File · ${other.fileName || other.title}` : other.title, 'Current draft']
    : [`Snapshot · ${revision.label}`, 'Current draft'];
  if (swapped) sideNames.reverse();

  return (
    <Dialog className="sn-compare" labelledBy="df-title" onClose={onClose}>
      <header className="df-head">
        <div className="df-title">
          <h2 id="df-title">Compare “{name}”</h2>
          {other ? (
            <p>
              {swapped ? `Your current draft → “${other.title}”` : `“${other.title}” → your current draft`}. Script only, read-only:
              nothing here changes either script
              {other.kind === 'file' ? ', and the file isn’t added to your library' : ''}.
            </p>
          ) : (
            <p>
              Snapshot from {when(revision.timestamp)} → the current draft. Script only, read-only: nothing here
              changes your draft or the snapshot.
            </p>
          )}
        </div>
        <button type="button" className="btn" onClick={onClose} autoFocus>Close Comparison</button>
      </header>
      <div className="df-bar">
        <div className="df-modes" role="group" aria-label="Comparison view">
          <button type="button" className={mode === 'unified' ? 'is-on' : ''} aria-pressed={mode === 'unified'} onClick={() => pick('unified')}>Inline</button>
          <button type="button" className={mode === 'split' ? 'is-on' : ''} aria-pressed={mode === 'split'} onClick={() => pick('split')}>Side by Side</button>
        </div>
        {other && (
          <button type="button" className="btn df-swap" aria-pressed={swapped} onClick={() => { setSwapped((v) => !v); setOpen(new Set()); }} title="Show the other script on the right instead of the left. Your own script is never changed.">Swap sides</button>
        )}
        <div className="df-stats" aria-live="polite">
          {!result && !error && <span className="df-busy">Comparing…</span>}
          {error && <span className="df-error">Couldn’t compare: {error.message}</span>}
          {identical && <span>{other ? 'No differences in the script' : 'No changes to the script since this snapshot'}</span>}
          {s && !identical && (
            <>
              {s.added > 0 && <span className="df-chip is-add">+{count(s.added, 'added', 'added')}</span>}
              {s.deleted > 0 && <span className="df-chip is-del">−{count(s.deleted, 'deleted', 'deleted')}</span>}
              {s.changed > 0 && <span className="df-chip is-change">~{count(s.changed, 'changed', 'changed')}</span>}
            </>
          )}
        </div>
      </div>
      {touched.length > 0 && (
        <p className="df-scenes">
          <span className="df-scenes-label">Scenes with changes:</span>{' '}
          {touched.map((t, i) => (
            <span key={`${t.kind}${t.number}${i}`} title={t.heading || 'Before the first scene'}>
              {i > 0 && ', '}
              {t.number ? (t.kind === 'cut' ? `cut (was ${t.number})` : `${t.number}${t.kind === 'new' ? ' (new)' : ''}`) : 'opening'}
            </span>
          ))}
        </p>
      )}
      <div className="df-scroll" aria-busy={!result && !error}>
        {result && (
          <CompareRows
            rows={rows}
            mode={mode}
            oldLabel={sideNames[0]}
            newLabel={sideNames[1]}
            onOpenFold={(from) => setOpen((o) => new Set(o).add(from))}
          />
        )}
      </div>
    </Dialog>
  );
}
