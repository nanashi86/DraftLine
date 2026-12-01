import { useEffect, useRef, useState } from 'react';
import { hasNote, isResolved, noteHistory, notedLines } from '../lib/editorialNotes.js';
import './NotesDrawer.css';

const stamp = (ms) => (ms ? new Date(ms).toLocaleString(undefined, {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
}) : '');
const day = (ms) => (ms ? new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '');

/**
 * "Sign my notes as": a quiet line at the foot of the drawer, opened only when asked. The name is optional,
 * kept on this device, and stamped on notes you start from then on.
 */
function Signature({ value, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef(null);
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);
  const finish = (name) => {
    onSave(name);
    setEditing(false);
  };
  if (!editing) {
    return (
      <footer className="nd-sign">
        <span>{value ? `Signed as ${value}` : 'Notes are unsigned'}</span>
        <button type="button" className="nd-link" onClick={() => { setDraft(value); setEditing(true); }}>
          {value ? 'Change' : 'Sign my notes…'}
        </button>
      </footer>
    );
  }
  return (
    <footer className="nd-sign is-editing">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          finish(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            setEditing(false);
          }
        }}
      >
        <label htmlFor="nd-sign-input">Name on my notes <small>(optional)</small></label>
        <div className="nd-sign-row">
          <input id="nd-sign-input" ref={inputRef} value={draft} maxLength={40} onChange={(e) => setDraft(e.target.value)} placeholder="Your name or initials" autoComplete="off" />
          <button type="submit" className="btn">Save</button>
          {value && <button type="button" className="btn" onClick={() => finish('')}>Remove</button>}
          <button type="button" className="btn" onClick={() => setEditing(false)}>Cancel</button>
        </div>
        <p>Kept on this device only. Added to notes you start from now on, and it travels with them if you share notes. Existing notes aren’t changed.</p>
      </form>
    </footer>
  );
}

/**
 * Margin Notes: the right-dock drawer for private editorial notes. With a note open it shows the
 * line it belongs to, the note editor, and the note's earlier versions; below, every note in the
 * script. Notes never print and aren't in PDF or Fountain; Final Draft export includes them only when
 * asked, and Backup Project (the whole project) keeps them.
 */
export default function NotesDrawer({
  open, blocks, noteId, pageOf, projectTitle, signature = '', onSelect, onChange, onDelete, onRestoreVersion, onResolve, onReopen,
  onSign, onJump, onClose,
}) {
  const panelRef = useRef(null);
  const editorRef = useRef(null);
  const [confirmId, setConfirmId] = useState(null); // the note asking "Delete?"
  const block = noteId ? blocks.find((b) => b.id === noteId) : null;
  const current = block && hasNote(block) ? block : null;
  const all = notedLines(blocks, pageOf);
  const openCount = all.filter((l) => !l.done).length;
  const resolvedCount = all.length - openCount;
  // Which list the drawer shows. It follows the note you open: a resolved note from the margin shows Resolved.
  const [view, setView] = useState('open');
  const currentDone = current ? isResolved(current) : null;
  const [synced, setSynced] = useState(null); // "id:done" of the note the view last followed
  const followKey = current ? `${current.id}:${currentDone}` : null;
  if (followKey && followKey !== synced) { // adjust during render: no extra paint with the wrong list
    setSynced(followKey);
    setView(currentDone ? 'resolved' : 'open');
  }
  const shown = resolvedCount === 0 && view === 'resolved' && !current ? 'open' : view;
  const lines = all.filter((l) => (shown === 'resolved') === l.done);
  const showCurrent = current && (shown === 'resolved') === currentDone;
  const at = showCurrent ? lines.findIndex((l) => l.id === current.id) : -1;
  const info = showCurrent ? all.find((l) => l.id === current.id) : null;
  const history = showCurrent ? noteHistory(current) : [];
  const confirmDelete = !!showCurrent && confirmId === current.id;
  const setConfirmDelete = (on) => setConfirmId(on && current ? current.id : null);

  // Focus the editor whenever a (different) note opens.
  useEffect(() => {
    if (!open || !current) return undefined;
    const t = requestAnimationFrame(() => {
      const el = editorRef.current;
      if (el && document.activeElement !== el) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
    return () => cancelAnimationFrame(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, current?.id]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented && panelRef.current?.contains(document.activeElement)) {
        e.preventDefault();
        if (confirmId) setConfirmId(null);
        else onClose(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, confirmId]);

  const go = (dir) => {
    if (!lines.length) return;
    const i = at < 0 ? (dir < 0 ? lines.length - 1 : 0) : (at + dir + lines.length) % lines.length;
    onSelect(lines[i].id);
  };

  return (
    <aside
      ref={panelRef}
      className={`pb nd-drawer${open ? ' is-open' : ''}`}
      aria-label="Margin Notes"
      aria-hidden={!open}
      inert={open ? undefined : true}
    >
      <header className="pb-head">
        <div>
          <h2>Margin Notes</h2>
          <div className="pb-sub">
            {projectTitle?.trim() || 'Untitled'} ·{' '}
            {resolvedCount > 0 ? `${openCount} open · ${resolvedCount} resolved` : `${all.length} ${all.length === 1 ? 'note' : 'notes'}`}
            {' '}· private: not in PDF or Fountain, kept in backups
          </div>
        </div>
        <button type="button" className="btn btn-icon pb-close" onClick={() => onClose(false)} aria-label="Close Margin Notes" title="Close (Esc)">×</button>
      </header>

      {(resolvedCount > 0 || shown === 'resolved') && (
        <div className="nd-seg" role="group" aria-label="Show notes">
          <button type="button" className={shown === 'open' ? 'is-on' : ''} aria-pressed={shown === 'open'} onClick={() => setView('open')}>Open · {openCount}</button>
          <button type="button" className={shown === 'resolved' ? 'is-on' : ''} aria-pressed={shown === 'resolved'} onClick={() => setView('resolved')}>Resolved · {resolvedCount}</button>
        </div>
      )}

      <div className="pb-scroll">
        {showCurrent ? (
          <section className="nd-current" aria-label="This note">
            <div className="nd-nav">
              <button type="button" className="btn btn-icon" onClick={() => go(-1)} disabled={lines.length < 2} aria-label="Previous note" title="Previous note">‹</button>
              <span>{at + 1} of {lines.length}</span>
              <button type="button" className="btn btn-icon" onClick={() => go(1)} disabled={lines.length < 2} aria-label="Next note" title="Next note">›</button>
              <span className="nd-spacer" />
              {currentDone ? (
                <button type="button" className="btn nd-resolve" onClick={() => onReopen(current.id)}>Reopen</button>
              ) : (
                <button
                  type="button"
                  className="btn nd-resolve is-primary"
                  disabled={!current.note.trim()}
                  title={current.note.trim() ? 'Mark this note resolved: it stays in the script, under Resolved' : 'Write the note first'}
                  onClick={() => onResolve(current.id)}
                >
                  Resolve
                </button>
              )}
              {confirmDelete ? (
                <span className="nd-confirm" role="group" aria-label="Delete this note?">
                  Delete note and its history?
                  <button type="button" className="btn nd-danger" onClick={() => { setConfirmDelete(false); onDelete(current.id); }}>Delete</button>
                  <button type="button" className="btn" onClick={() => setConfirmDelete(false)}>Keep</button>
                </span>
              ) : (
                <button type="button" className="btn nd-del" onClick={() => setConfirmDelete(true)}>Delete note</button>
              )}
            </div>
            <button type="button" className="nd-anchor" onClick={() => onJump(current.id)} title="Go to this line in the script">
              <span className="nd-anchor-type">
                {info?.label}{info?.page ? ` · p. ${info.page}` : ''}
              </span>
              <span className="nd-anchor-text">{info?.excerpt}</span>
            </button>
            <textarea
              ref={editorRef}
              className={`nd-editor${currentDone ? ' is-done' : ''}`}
              value={current.note}
              placeholder="Editorial feedback, a reminder, a foreshadowing note… only you see it."
              aria-label="Margin note"
              onChange={(e) => onChange(current.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.altKey && e.code === 'KeyN') {
                  e.preventDefault();
                  onClose(true);
                }
                if (e.key !== 'Escape') e.stopPropagation(); // keep editor/global shortcuts out of the note
              }}
            />
            <p className="nd-meta">
              {currentDone && <span className="nd-done-chip">Resolved {day(current.noteDone)}</span>}
              {currentDone ? ' · ' : ''}
              {info?.by ? `${info.by} · ` : ''}
              {current.noteAt ? `Edited ${stamp(current.noteAt)}` : 'New note'} · Esc returns to the script
            </p>
            {history.length > 0 && (
              <details className="nd-history" open>
                <summary>History · {history.length} earlier {history.length === 1 ? 'version' : 'versions'}</summary>
                <ol>
                  {history.map((h) => (
                    <li key={`${h.at}-${h.index}`}>
                      <div className="nd-history-head">
                        <time dateTime={new Date(h.at).toISOString()}>{stamp(h.at)}</time>
                        <button type="button" className="nd-link" onClick={() => onRestoreVersion(current.id, h.index)}>Restore</button>
                      </div>
                      <p>{h.text}</p>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </section>
        ) : all.length > 0 ? (
          <p className="nd-hint">
            {lines.length === 0
              ? (shown === 'open' ? 'No open notes. ' : 'No resolved notes yet. ')
              : ''}
            {lines.length === 0 && shown === 'open' && resolvedCount > 0 && (
              <button type="button" className="nd-link" onClick={() => setView('resolved')}>Show resolved</button>
            )}
            {lines.length > 0 && 'Choose a note below to read or edit it.'}
          </p>
        ) : (
          <p className="nd-hint">
            Hover a line and click <b>＋</b> in the left margin — or press <kbd>Alt+N</kbd>, with words selected to
            quote them — to add a note. Notes are private: they never appear in print, PDFs, or .fountain / .fdx exports.
          </p>
        )}

        {lines.length > 0 && (
          <section className="nd-all" aria-label={shown === 'resolved' ? 'Resolved notes' : 'Open notes'}>
            <h3>{shown === 'resolved' ? 'Resolved notes' : resolvedCount > 0 ? 'Open notes' : 'All notes'}</h3>
            <ol>
              {lines.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    className={`nd-row${l.id === current?.id ? ' is-on' : ''}${l.done ? ' is-done' : ''}`}
                    onClick={() => onSelect(l.id)}
                    aria-current={l.id === current?.id ? 'true' : undefined}
                  >
                    <span className="nd-row-head">
                      <span>{l.label}{l.page ? ` · p. ${l.page}` : ''}</span>
                      {l.versions > 0 && <small>{l.versions} earlier</small>}
                    </span>
                    <span className="nd-row-line">{l.excerpt}</span>
                    <span className="nd-row-note">{l.by ? `${l.by} · ` : ''}{l.preview}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
      {(all.length > 0 || signature) && <Signature key={signature} value={signature} onSave={onSign} />}
    </aside>
  );
}
