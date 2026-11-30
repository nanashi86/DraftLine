import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { actHeaders } from '../lib/sceneActs.js';
import './Navigator.css';

/**
 * Left sidebar listing every scene in order with its number, start page and length
 * in eighths. Clicking a scene scrolls the editor to it.
 *
 * `acts` (lib/sceneActs.js sceneActs) labels the scenes with the Scene Board's acts: a quiet
 * ACT 1 / ACT 2A… label between dashed rules above the first scene of each act. Labels only: the
 * scenes' order, numbers and pages are the script's own. While searching, a label shows above the
 * first match in its act, so no empty act is drawn.
 *
 * Keyboard: the list is one Tab stop (the current scene, else the first row); ↑ ↓ Home End move between rows,
 * ↓ from the search box goes into the list, Enter jumps.
 */
export default function Navigator({ open, scenes, acts = null, pageCount, currentSceneId, onJump, onClose, coverVisible, onShowCover }) {
  const [query, setQuery] = useState('');
  const listRef = useRef(null);
  const q = query.trim().toLowerCase();
  const visible = q
    ? scenes.filter((s) => s.heading.toLowerCase().includes(q) || s.snippet.toLowerCase().includes(q))
    : scenes;
  const headers = useMemo(() => (acts ? actHeaders(acts, visible.map((s) => s.id)) : null), [acts, visible]);
  const [rover, setRover] = useState(null); // the row that holds the list's one Tab stop, once the keyboard moved
  const rowKeys = [...(!q ? ['cover'] : []), ...visible.map((s) => s.id)];
  const tabKey = rowKeys.includes(rover) ? rover : rowKeys.includes(currentSceneId) ? currentSceneId : rowKeys[0];
  const rows = () => [...(listRef.current?.querySelectorAll('.nav-item') || [])];
  const moveTo = (e, k) => {
    const list = rows();
    if (!list.length) return;
    e.preventDefault();
    const el = list[Math.max(0, Math.min(list.length - 1, k))];
    setRover(el.dataset.scene || 'cover');
    el.focus();
  };
  const onListKey = (e) => {
    const list = rows();
    const i = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') moveTo(e, i + 1);
    else if (e.key === 'ArrowUp') moveTo(e, i - 1);
    else if (e.key === 'Home') moveTo(e, 0);
    else if (e.key === 'End') moveTo(e, list.length - 1);
  };

  // Keep the current scene in view as the writer moves through the script.
  useEffect(() => {
    if (!open || !currentSceneId) return;
    const el = listRef.current?.querySelector(`[data-scene="${currentSceneId}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [open, currentSceneId]);

  return (
    <aside className={`nav${open ? ' is-open' : ''}`} aria-hidden={!open} inert={!open} aria-label="Scenes">
      <header className="nav-head">
        <div>
          <h2>Scenes</h2>
          <p className="nav-sub">
            {scenes.length} {scenes.length === 1 ? 'scene' : 'scenes'} · {pageCount} {pageCount === 1 ? 'page' : 'pages'}
          </p>
        </div>
        <button className="icon-btn" onClick={onClose} title="Collapse (Alt+S)" aria-label="Collapse scene list">
          ‹
        </button>
      </header>

      <div className="nav-tools">
        <input
          className="nav-search"
          type="search"
          placeholder="Find a scene…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown') return;
            const list = rows();
            const at = list.findIndex((el) => (el.dataset.scene || 'cover') === tabKey);
            moveTo(e, Math.max(0, at));
          }}
        />
      </div>

      <ol className="nav-list" ref={listRef} onKeyDown={onListKey}>
        {!q && (
          <li className="nav-cover-row">
            <button className="nav-item nav-cover" onClick={onShowCover} title="Show the title page above Page 1" tabIndex={tabKey === 'cover' ? 0 : -1}>
              <span className="nav-num">0</span>
              <span className="nav-body">
                <span className="nav-heading">Title Page</span>
                <span className="nav-snippet">{coverVisible ? 'Showing above Page 1' : 'Click to view at full size'}</span>
              </span>
              <span className="nav-meta"><span>p.0</span></span>
            </button>
          </li>
        )}
        {scenes.length === 0 && <li className="nav-empty">No scene headings yet.</li>}
        {scenes.length > 0 && visible.length === 0 && <li className="nav-empty">No matches.</li>}
        {visible.map((s) => (
          <Fragment key={s.id}>
          {headers?.has(s.id) && <li className="nav-act">{headers.get(s.id).toUpperCase()}</li>}
          <li>
            <button
              data-scene={s.id}
              tabIndex={tabKey === s.id ? 0 : -1}
              className={`nav-item${s.id === currentSceneId ? ' is-current' : ''}`}
              onClick={() => onJump(s.id)}
            >
              <span className="nav-num">{s.number}</span>
              <span className="nav-body">
                <span className="nav-heading">{s.heading || 'Untitled scene'}</span>
                {s.snippet && <span className="nav-snippet">{s.snippet}</span>}
              </span>
              <span className="nav-meta">
                <span title={`Starts on page ${s.page}`}>p.{s.page}</span>
                <span className="nav-len" title="Scene length in eighths of a page">{s.length}</span>
              </span>
            </button>
          </li>
          </Fragment>
        ))}
      </ol>
    </aside>
  );
}
