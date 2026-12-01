import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { isShortcutHint } from '../lib/mobile.js';

/**
 * Small dropdown menu: a button that opens a list of actions. `items` can be a function,
 * called each time the menu opens — for menus whose contents depend on the page right then.
 * Keyboard, as a menu button should: Enter, Space or ↓ on the button opens it on the first item (↑ on
 * the last); ↑ ↓ Home End move between items; Esc closes it and returns to the button.
 *
 * `floating` draws the list on the page itself (a portal, fixed to the button) instead of inside the
 * menu's own box, for a button in a scrolling or transformed container (the Scenes list): it opens
 * downward, or upward when there is no room, stays on screen, and closes when the page scrolls or resizes.
 */
export default function Menu({
  label, title, items, align = 'left', className = 'btn', caret = true, ariaLabel, floating = false, onToggle = null, tabIndex,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const focusOnOpen = useRef(null); // 'first' | 'last' when opened from the keyboard

  const menuItems = () => [...((floating ? popRef.current : rootRef.current)?.querySelectorAll(floating ? '[role="menuitem"]:not(:disabled)' : '.menu-pop [role="menuitem"]:not(:disabled)') || [])];
  const inside = (node) => !!node && (rootRef.current?.contains(node) || popRef.current?.contains(node));
  useEffect(() => { onToggle?.(open); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // Floating: place the list under the button (above it when there is no room), inside the window.
  useLayoutEffect(() => {
    if (!floating || !open || !popRef.current || !btnRef.current) return;
    const b = btnRef.current.getBoundingClientRect();
    const pop = popRef.current;
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = Math.max(8, Math.min(vw - w - 8, align === 'right' ? b.right - w : b.left));
    const below = b.bottom + 6;
    const top = below + h > vh - 8 && b.top - 6 - h >= 8 ? b.top - 6 - h : Math.max(8, Math.min(below, vh - h - 8));
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    pop.style.visibility = 'visible';
  }, [open, floating, align]);
  useLayoutEffect(() => {
    if (!open || !focusOnOpen.current) return;
    const list = menuItems();
    (focusOnOpen.current === 'last' ? list[list.length - 1] : list[0])?.focus();
    focusOnOpen.current = null;
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const onButtonKey = (e) => {
    if (open || !['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    focusOnOpen.current = e.key === 'ArrowUp' ? 'last' : 'first';
    setOpen(true);
  };
  const onMenuKey = (e) => {
    const list = menuItems();
    const i = list.indexOf(document.activeElement);
    const go = (k) => { e.preventDefault(); list[(k + list.length) % list.length]?.focus(); };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i < 0 ? list.length - 1 : i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(list.length - 1);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!inside(e.target)) setOpen(false);
    };
    const onMove = (e) => { if (!popRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const within = inside(document.activeElement);
      setOpen(false);
      if (within) btnRef.current?.focus(); // back to the button, not lost on the page
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    if (floating) {
      window.addEventListener('scroll', onMove, true);
      window.addEventListener('resize', onMove);
    }
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open, floating]);

  const wrap = (node) => (floating ? createPortal(node, document.body) : node);
  return (
    <div className="menu" ref={rootRef}>
      <button
        ref={btnRef}
        className={`${className}${open ? ' is-on-subtle' : ''}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onButtonKey}
        aria-haspopup="menu"
        aria-expanded={open}
        title={title}
        aria-label={ariaLabel}
        tabIndex={tabIndex}
      >
        {label}
        {caret && <span className="dropdown-caret" aria-hidden="true">▾</span>}
      </button>
      {open && wrap(
        <div
          ref={popRef}
          className={`menu-pop menu-${align}${floating ? ' menu-floating' : ''}`}
          role="menu"
          onKeyDown={onMenuKey}
          style={floating ? { visibility: 'hidden' } : undefined}
        >
          {(typeof items === 'function' ? items() : items).map((it, i) => (it.divider ? (
            <div key={`d${i}`} className="menu-divider" role="separator" />
          ) : it.heading ? (
            <div key={`h${i}`} className="menu-heading">{it.heading}</div>
          ) : (
            <button
              key={it.label}
              role="menuitem"
              className={`menu-item${it.danger ? ' is-danger' : ''}`}
              disabled={it.disabled}
              title={it.title}
              onClick={() => {
                setOpen(false);
                it.onSelect();
              }}
            >
              {it.sub ? (
                <span className="menu-label">
                  <span>{it.label}</span>
                  <small className="menu-sub">{it.sub}</small>
                </span>
              ) : <span>{it.label}</span>}
              {it.hint && <span className={`menu-hint${isShortcutHint(it.hint) ? ' is-kbd' : ''}`}>{it.hint}</span>}
              {it.ext && <span className="menu-hint menu-ext">{it.ext}</span>}
            </button>
          )))}
        </div>
      )}
    </div>
  );
}
