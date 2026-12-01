import { useEffect, useMemo, useRef, useState } from 'react';
import { changedScenes, foldRows } from '../lib/scriptDiff.js';
import { applyAction, makeRestorer } from '../lib/selectiveRestore.js';
import RestoreSceneDialog from './RestoreSceneDialog.jsx';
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
 * The other side (a snapshot, a script, a file) is never written to.
 *
 * Selective restore (`restore` prop, lib/selectiveRestore.js): each row where the other side has something to
 * bring offers one whole-element action into the OPEN script, whichever side Swap puts it on. Each is one undo
 * step, the comparison is re-run against the live draft afterwards, and nothing but script text is written.
 *   restore = { blocked: reason | null, historyFor(sceneId) → snapshot label | null, waitingFor(sceneId) → {…},
 *               apply(fn) → fn's result, undo() }
 *
 * Snapshots → Compare: a snapshot's script against the current draft, read-only, in its own
 * modal over the Snapshots list. Inline or Side by Side; Close Comparison (or Esc) goes back
 * to the list. The diff runs off the main thread (scriptDiffAsync); nothing here can change
 * the script, the snapshot or what's saved.
 */
export default function SnapshotCompare({ revision, other = null, current, onClose, restore = null }) {
  const [mode, setMode] = useState(readMode);
  const [done, setDone] = useState(null); // { swapped, r }: the diff for one orientation
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(() => new Set());
  // The live draft: the modal makes the editor inert, so it only changes through a restore from here (or its undo).
  const draft = current;
  const [swapped, setSwapped] = useState(false);
  const before = other ? other.script : revision.script;
  const [confirm, setConfirm] = useState(null); // a whole scene waiting for its confirmation: the row's action
  const [status, setStatus] = useState(null); // { text, error?, undo?, after }
  const statusRef = useRef(null);

  useEffect(() => {
    const ctrl = new AbortController();
    diffScriptsAsync(swapped ? draft : before, swapped ? before : draft, { signal: ctrl.signal }).then(
      (r) => setDone({ swapped, r, draft }),
      (err) => { if (err?.name !== 'AbortError') setError(err); },
    );
    return () => ctrl.abort();
  }, [before, draft, swapped]);

  const result = done && done.swapped === swapped ? done.r : null; // the other orientation's diff is stale
  const fresh = !!done && done.draft === draft; // rows on screen were made from the draft as it is now
  const rows = useMemo(() => (result ? foldRows(result.rows, { open }) : []), [result, open]);
  const restorer = useMemo(
    () => (restore ? makeRestorer({ source: before, draft, swapped, other: !!other, blocked: restore.blocked || null }) : null),
    [restore, before, draft, swapped, other],
  );
  useEffect(() => { if (status) statusRef.current?.focus({ preventScroll: true }); }, [status?.text]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = (action, opts = {}) => {
    setConfirm(null);
    const r = restore.apply((live) => applyAction(live, before, action, opts));
    if (!r || r.error || !r.blocks) {
      setStatus({ text: r?.error || 'Nothing was changed.', error: true });
      return;
    }
    const n = r.count || 1;
    const what = action.kind === 'scene'
      ? `${other ? 'Added' : 'Brought back'} a scene (${n} ${n === 1 ? 'element' : 'elements'})${opts.reuse && opts.waiting ? ' and its connections' : ''}`
      : action.kind === 'line' ? (other ? 'Used this version of 1 line' : 'Restored 1 line') : (other ? 'Added 1 line' : 'Brought back 1 line');
    setOpen(new Set()); // folds are by row number, and the rows are about to be renumbered
    setStatus({ text: what, undo: true, after: r.blocks }); // the undo offer lasts while the draft is exactly what the restore made it
  };
  const onAction = (row, action) => {
    if (!restore || !fresh) return;
    if (action.kind === 'scene') setConfirm(action);
    else run(action);
  };
  const undoable = !!status?.undo && status.after === draft;
  const undo = () => {
    restore.undo();
    setStatus({ text: 'Undone' });
  };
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
    <Dialog className="sn-compare" labelledBy="df-title" onClose={() => (confirm ? setConfirm(null) : onClose())}>
      <header className="df-head">
        <div className="df-title">
          <h2 id="df-title">Compare “{name}”</h2>
          {other ? (
            <p>
              {swapped ? `Your current draft compared with “${other.title}”.` : `“${other.title}” compared with your current draft.`}{' '}
              {!restore
                ? `Script only, read-only: nothing here changes either script${other.kind === 'file' ? ', and the file isn’t added to your library' : ''}.`
                : restore.blocked
                  ? <span className="df-blocked">Restoring is off: {restore.blocked}</span>
                  : `Restore lines or scenes into your draft; “${other.title}” is never changed${other.kind === 'file' ? ' and isn’t added to your library' : ''}.`}
            </p>
          ) : (
            <p>
              Snapshot from {when(revision.timestamp)}.{' '}
              {!restore
                ? 'Script only, read-only: nothing here changes your draft or the snapshot.'
                : restore.blocked
                  ? <span className="df-blocked">Restoring is off: {restore.blocked}</span>
                  : 'Restore lines or scenes into your current draft; the snapshot is never changed.'}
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
          <button type="button" className="btn df-swap" aria-pressed={swapped} onClick={() => { setSwapped((v) => !v); setOpen(new Set()); }} title={restore ? 'Show the other script on the right instead of the left. Restoring always goes into your own script.' : 'Show the other script on the right instead of the left. Your own script is never changed.'}>Swap sides</button>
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
      {status && (
        <p className={`df-done${status.error ? ' is-error' : ''}`} role="status" ref={statusRef} tabIndex={-1}>
          <span>{status.text}</span>
          {undoable && <button type="button" className="btn df-undo" onClick={undo}>Undo</button>}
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
            actionFor={restorer ? (row) => restorer.actionFor(row) : undefined}
            onAction={onAction}
            busy={!fresh}
          />
        )}
      </div>
      {confirm && restore && (() => {
        const history = other ? restore.historyFor(confirm.sceneId) : revision.label;
        const waiting = history ? restore.waitingFor(confirm.sceneId) : { breakdown: null, day: null, card: null };
        return (
          <RestoreSceneDialog
            action={confirm}
            history={history}
            waiting={waiting}
            source={other ? (other.kind === 'file' ? `“${other.title}” (file)` : `“${other.title}”`) : `“${revision.label}”`}
            onChoose={(reuse) => run(confirm, { reuse, waiting: !!(reuse && (waiting.breakdown || waiting.day || waiting.card)) })}
            onClose={() => setConfirm(null)}
          />
        );
      })()}
    </Dialog>
  );
}
