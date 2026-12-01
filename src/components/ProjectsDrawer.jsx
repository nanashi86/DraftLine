import { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, LockOpen } from 'lucide-react';
import Menu from './Menu.jsx';
import { relativeTime } from '../lib/projectStorage.js';
import { projectsClickCloses } from '../lib/projectsDismiss.js';
import { sharedDate } from '../lib/relatedScripts.js';
import './ProjectsDrawer.css';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function NewScriptForm({ onCreate, onCancel }) {
  const [title, setTitle] = useState('');
  return (
    <form
      className="pd-new"
      onSubmit={(e) => {
        e.preventDefault();
        onCreate(title.trim() || 'Untitled');
      }}
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title of the new script"
        aria-label="Title of the new script"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onCancel();
          }
        }}
      />
      <button type="submit" className="btn btn-primary">Create</button>
      <button type="button" className="btn" onClick={onCancel}>Cancel</button>
    </form>
  );
}

function RenameInput({ initial, onDone }) {
  const [v, setV] = useState(initial);
  const finished = useRef(false);
  const finish = (value) => {
    if (finished.current) return;
    finished.current = true;
    onDone(value);
  };
  return (
    <input
      className="pd-rename"
      autoFocus
      value={v}
      aria-label="Script title"
      onFocus={(e) => e.target.select()}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => finish(v.trim() || initial)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') finish(v.trim() || initial);
        if (e.key === 'Escape') finish(null);
      }}
    />
  );
}

/**
 * Projects drawer: every script in the local library, most recently edited first.
 * Click a card to switch; ⋮ on a card to rename, duplicate, export or delete it. The padlock beside ⋮
 * locks a script (Project Lock): it can't be deleted, and imports or snapshot restores never overwrite it.
 * `live` carries the open script's unsaved title/author/counts so its card is current.
 */
export default function ProjectsDrawer({
  open, activeId, live, loadProjects, onClose, onSwitch, onCreate, onRename, onDuplicate, onExport, onDelete, onToggleLock, libraryRev = 0,
  loadTrash = null, // () → recently deleted scripts kept in this browser [{ id, title, deletedAt }] (no folder linked)
  onUntrash = null, // (id) → put one back
  sync = null, // folder sync state (lib/folderSync.js): the subtitle, the folder badges and the footer. Where
  // scripts are kept is chosen in Settings → Storage & Backup (components/SettingsModal.jsx), not here.
}) {
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState(null);
  const [busy, setBusy] = useState(false);
  const panelRef = useRef(null);
  const [now, setNow] = useState(() => Date.now());
  const [trash, setTrash] = useState([]);

  const refresh = useCallback(async () => {
    try {
      setList(await loadProjects());
      setError(null);
    } catch (e) {
      setError(e.message || 'Could not read your projects');
    }
    setNow(Date.now());
  }, [loadProjects]);

  // Re-read when the drawer opens, when a folder is linked, changed or allowed (its scripts join the
  // list), and when the app changes the library itself (libraryRev: e.g. a deletion confirmed in its dialog).
  const syncKey = sync ? `${sync.active}|${sync.folderName}` : '';
  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    loadProjects().then(
      (l) => {
        if (!live) return;
        setList(l);
        setError(null);
        setNow(Date.now());
      },
      (e) => live && setError(e.message || 'Could not read your projects'),
    );
    const t = setInterval(() => setNow(Date.now()), 30_000);
    // Move focus into the drawer (the active card) so the keyboard follows it.
    const f = requestAnimationFrame(() => panelRef.current?.querySelector('.pd-card.is-active, .pd-card')?.focus());
    return () => {
      live = false;
      clearInterval(t);
      cancelAnimationFrame(f);
    };
  }, [open, loadProjects, syncKey, libraryRev]);

  // Recently deleted (App Storage only: a linked folder has its own Trash/).
  useEffect(() => {
    if (!open || !loadTrash) return undefined;
    let live = true;
    loadTrash().then((t) => live && setTrash(t || []), () => live && setTrash([]));
    return () => {
      live = false;
    };
  }, [open, loadTrash ? 1 : 0, libraryRev]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      // Esc closes an open card menu first (the menu handles that), then the drawer.
      const menuOpen = panelRef.current?.querySelector('.menu [aria-expanded="true"]');
      if (e.key === 'Escape' && !creating && !renaming && !menuOpen) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, creating, renaming, onClose]);

  // Click outside to close. Projects is a quick picker, not a workspace: a click on the top bar (it
  // isn't dimmed) closes it and still does what you clicked (File opens and works, Bold bolds); a
  // click on the dimmed area only closes it (the backdrop), so a dismissing click can't land on a
  // card or button under the dim. A rename in progress is kept: its field saves when it loses focus.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (projectsClickCloses(e.target, panelRef.current)) onClose();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [open, onClose]);

  /** Run an action, then re-read the library. */
  const act = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
      refresh();
    }
  };

  // The open script's card shows its live (possibly not-yet-saved) state.
  const rows = (list || []).map((p) => (p.id === activeId && live ? { ...p, ...live } : p));
  const count = rows.length;

  return (
    <>
      <div className={`pd-backdrop${open ? ' is-open' : ''}`} onMouseDown={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        className={`pd${open ? ' is-open' : ''}`}
        aria-label="Projects"
        aria-hidden={!open}
        inert={open ? undefined : true}
      >
        <header className="pd-head">
          <div>
            <h2>Projects</h2>
            <div className="pd-count">
              {list ? plural(count, 'Script') : 'Loading…'} · saved in this browser
              {sync?.active ? ` · synced to ${sync.folderName}` : ''}
            </div>
          </div>
          <button type="button" className="btn btn-icon pd-close" onClick={onClose} aria-label="Close projects" title="Close (Esc)">×</button>
        </header>

        <div className="pd-actions">
          {creating ? (
            <NewScriptForm
              onCancel={() => setCreating(false)}
              onCreate={(title) => {
                setCreating(false);
                act(() => onCreate(title));
              }}
            />
          ) : (
            <button type="button" className="btn pd-new-btn" onClick={() => setCreating(true)} disabled={busy}>
              <span aria-hidden="true">+</span> New Script
            </button>
          )}
        </div>

        {error && <p className="pd-error" role="alert">{error}</p>}

        <ul className="pd-list" aria-busy={busy}>
          {rows.map((p) => {
            const isActive = p.id === activeId;
            const title = p.title?.trim() || 'Untitled';
            return (
              <li key={p.id}>
                <div
                  role="button"
                  tabIndex={0}
                  className={`pd-card${isActive ? ' is-active' : ''}`}
                  aria-current={isActive ? 'true' : undefined}
                  title={isActive ? 'The script you’re working on' : `Switch to “${title}”`}
                  onClick={() => !busy && renaming !== p.id && act(() => onSwitch(p.id))}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
                      e.preventDefault();
                      if (!busy) act(() => onSwitch(p.id));
                    }
                  }}
                >
                  <div className="pd-card-top">
                    {renaming === p.id ? (
                      <RenameInput
                        initial={title}
                        onDone={(v) => {
                          setRenaming(null);
                          if (v && v !== title) act(() => onRename(p.id, v));
                        }}
                      />
                    ) : (
                      <span className="pd-title">{title}</span>
                    )}
                    {isActive && <span className="pd-badge">Active</span>}
                    {p.source === 'folder' && !isActive && (
                      <span className="pd-badge is-folder" title={`Only in ${sync?.folderName || 'the synced folder'} so far — open it to add it to this browser`}>In folder</span>
                    )}
                    {p.fileMissing && (
                      <span className="pd-badge is-missing" title={`Its .draftline file isn’t in ${sync?.folderName ? `“${sync.folderName}”` : 'the synced folder'} any more (deleted or moved outside DraftLine). This browser’s copy is safe: the file is written again the next time this script is saved.`}>File missing on disk</span>
                    )}
                    {p.source === 'folder-newer' && !isActive && (
                      <span className="pd-badge is-folder" title="The copy in the synced folder is newer (edited on another computer?) — opening the script loads it">Newer in folder</span>
                    )}
                    {onToggleLock && (
                      <button
                        type="button"
                        className={`pd-lock${p.isLocked ? ' is-locked' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!busy) act(() => onToggleLock(p.id));
                        }}
                        onKeyDown={(e) => e.stopPropagation()}
                        aria-pressed={p.isLocked === true}
                        aria-label={p.isLocked ? `Unlock “${title}”` : `Lock “${title}”`}
                        title={p.isLocked ? 'Project locked (Deletions and overwrites disabled)' : 'Lock project'}
                      >
                        {p.isLocked
                          ? <Lock size={14} strokeWidth={2} aria-hidden />
                          : <LockOpen size={14} strokeWidth={1.75} aria-hidden />}
                      </button>
                    )}
                    <div className="pd-more" onClick={(e) => e.stopPropagation()}>
                      <Menu
                        label={<span aria-hidden="true">⋮</span>}
                        caret={false}
                        className="btn btn-icon"
                        align="right"
                        ariaLabel={`Actions for ${title}`}
                        title="Rename, duplicate, export or delete"
                        items={[
                          { label: 'Rename', onSelect: () => setRenaming(p.id) },
                          { label: 'Duplicate', onSelect: () => act(() => onDuplicate(p.id)) },
                          { divider: true },
                          { label: 'Export Final Draft', hint: '.fdx', onSelect: () => onExport(p.id, 'fdx') },
                          { label: 'Export Fountain', hint: '.fountain', onSelect: () => onExport(p.id, 'fountain') },
                          { label: 'Backup Project', hint: '.draftline', onSelect: () => onExport(p.id, 'draftline') },
                          { divider: true },
                          {
                            label: 'Delete…',
                            danger: true,
                            disabled: count <= 1 || p.isLocked === true,
                            hint: p.isLocked ? 'locked' : count <= 1 ? 'only script' : undefined,
                            title: p.isLocked ? 'Unlock the script (the padlock) to delete it' : undefined,
                            onSelect: () => act(() => onDelete(p.id, title)),
                          },
                        ]}
                      />
                    </div>
                  </div>
                  <div className="pd-author">{p.author?.trim() ? `by ${p.author.trim()}` : 'No author yet'}</div>
                  <div className="pd-stats">
                    <span>{plural(p.pages ?? 1, 'page')}</span>
                    <span>{plural(p.scenes ?? 0, 'scene')}</span>
                    <span className="pd-when" title={p.updatedAt ? new Date(p.updatedAt).toLocaleString() : ''}>
                      {isActive && live?.dirty ? 'Saving…' : `Last edited ${relativeTime(p.updatedAt, now)}`}
                    </span>
                  </div>
                  {p.receivedCopy?.at && (
                    <div className="pd-shared" title="This script was opened from a copy someone shared with you (File → Share a Copy)">Shared copy · {sharedDate(p.receivedCopy.at)}</div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {loadTrash && trash.length > 0 && (
          <details className="pd-trash">
            <summary>Recently deleted ({trash.length})</summary>
            <p className="pd-trash-note">Kept in this browser for 30 days, then removed.</p>
            <ul>
              {trash.map((t) => (
                <li key={t.id}>
                  <span className="pd-trash-title" title={t.title}>{t.title}</span>
                  <span className="pd-trash-when">Deleted {relativeTime(Date.parse(t.deletedAt), now)}</span>
                  <button type="button" className="btn btn-outline" onClick={async () => { await onUntrash?.(t.id); setTrash((l) => l.filter((x) => x.id !== t.id)); }} aria-label={`Restore ${t.title}`}>Restore</button>
                </li>
              ))}
            </ul>
          </details>
        )}
        <footer className="pd-foot">
          {sync?.destination === 'folder'
            ? 'Scripts are saved directly to your chosen folder and mirrored locally for instant offline editing.'
            : sync?.supported === false
              ? 'Scripts are saved privately in this browser on this device. Use Backup to keep a copy as a file.'
              : 'Scripts are saved privately in this browser on this device. Link a folder in ⋮ → Settings to keep physical files on your drive.'}
        </footer>
      </aside>
    </>
  );
}
