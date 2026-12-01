import { useEffect, useRef, useState } from 'react';
import { Dialog } from './Snapshots.jsx';
import { BACKUP_ACCEPT, isBackupFile, looksLikeBackup, parseBackup } from '../lib/backup.js';
import { relativeTime } from '../lib/projectStorage.js';
import { sharedDate } from '../lib/relatedScripts.js';
import './CompareWithModal.css';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function Choice({ title, lines, tag, related, onClick, buttonRef }) {
  return (
    <li>
      <button type="button" ref={buttonRef} className={`cw-choice${related ? ' is-related' : ''}`} onClick={onClick}>
        <span className="cw-top">
          <b className="cw-title">{title}</b>
          {tag && <span className="cw-tag">{tag}</span>}
        </span>
        {lines.map((l, i) => <small key={i}>{l}</small>)}
      </button>
    </li>
  );
}

/**
 * File → Compare with…: pick what to compare the open script with. Read-only from start to finish:
 *   - another script in your library (those that look like versions of this one come first, labelled
 *     "Possibly related", never "the same"),
 *   - one of this script's own snapshots (opens the Snapshots list, which already compares), or
 *   - a .draftline file, read in memory only: it is never added to your library.
 * `loadChoices()` → { related, others } (lib/relatedScripts.js sortForCompare); `onScript(record)`,
 * `onFile({ title, script, fileName, receivedCopy })` and `onSnapshots()` carry the choice out.
 * With `notes` the same list picks the returned copy to bring reviewers' notes in from (no snapshots; the file is
 * still read in memory only).
 */
export default function CompareWithModal({ loadChoices, onScript, onFile, onSnapshots, onClose, notes = false }) {
  const [choices, setChoices] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const firstRef = useRef(null);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    let live = true;
    loadChoices().then((c) => live && setChoices(c), (e) => live && (setChoices({ related: [], others: [] }), setError(e?.message || 'Couldn’t read your library')));
    return () => { live = false; };
  }, [loadChoices]);

  useEffect(() => {
    if (choices) firstRef.current?.focus();
  }, [choices]);

  const readFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const text = await file.text();
      // A project file is recognised by its name or by what is inside (phones rename downloads), then fully validated.
      if (!isBackupFile(file.name) && !looksLikeBackup(text)) {
        setError('Choose a DraftLine project file (File → Backup Project or Share a Copy makes one).');
        setBusy(false);
        return;
      }
      const parsed = parseBackup(text);
      onFile({ title: parsed.record.title?.trim() || file.name.replace(/\.draftline(\.json|\.txt)?$/i, ''), script: parsed.record.script, fileName: file.name });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const scriptLines = (p) => [
    [plural(p.scenes ?? 0, 'scene'), plural(p.pages ?? 1, 'page'), `edited ${relativeTime(p.updatedAt, now)}`].join(' · '),
  ];
  const label = (p) => p.title?.trim() || 'Untitled';
  const received = (p) => (p.receivedCopy?.at ? `Shared copy · ${sharedDate(p.receivedCopy.at)}` : null);
  const rows = choices ? [...choices.related.map((p) => ({ p, related: true })), ...choices.others.map((p) => ({ p, related: false }))] : [];

  return (
    <Dialog className="cw" labelledBy="cw-title" onClose={onClose}>
      <header className="cw-head">
        <h2 id="cw-title">{notes ? 'Bring in notes from…' : 'Compare with…'}</h2>
        <p>{notes
          ? 'Choose the copy your reviewer sent back. You’ll see their notes first; nothing is added until you say so, and your script’s text is never changed.'
          : 'Read-only. Nothing in your script changes, and nothing is added to your library.'}
        </p>
      </header>
      <div className="cw-body" aria-busy={!choices}>
        {!choices && <p className="cw-note">Looking through your scripts…</p>}
        {choices && (
          <ul className="cw-list">
            {rows.map(({ p, related }, i) => (
              <Choice
                key={p.id}
                buttonRef={i === 0 ? firstRef : undefined}
                related={related}
                title={label(p)}
                tag={related ? 'Possibly related' : null}
                lines={[...(received(p) ? [received(p)] : []), ...scriptLines(p)]}
                onClick={() => onScript(p)}
              />
            ))}
            {!notes && (
              <Choice
                buttonRef={rows.length === 0 ? firstRef : undefined}
                title="Your snapshots…"
                lines={['Compare a past version of this script']}
                onClick={onSnapshots}
              />
            )}
            <Choice
              buttonRef={notes && rows.length === 0 ? firstRef : undefined}
              title="Choose a .draftline file…"
              lines={[notes ? 'Read their notes from the file without adding it to your library.' : 'Compare a file without adding it to your library.']}
              onClick={() => fileRef.current?.click()}
            />
          </ul>
        )}
        {choices && rows.length === 0 && <p className="cw-note">{notes ? 'You have no other scripts here yet. A returned file can still be chosen.' : 'You have no other scripts here yet. A snapshot or a file can still be compared.'}</p>}
        {error && <p className="cw-error" role="alert">{error}</p>}
        <input ref={fileRef} type="file" accept={BACKUP_ACCEPT} hidden onChange={readFile} data-testid="cw-file" />
      </div>
      <footer className="cw-foot">
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
      </footer>
    </Dialog>
  );
}
