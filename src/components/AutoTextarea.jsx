import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { measureTextarea, queueFirstMeasure } from '../lib/measure.js';

/** A textarea that grows to fit its content (no scrollbars, no fixed rows). */
export default function AutoTextarea({
  value, measureKey, snapToLines = false, fitOnResize = false, ref: externalRef, ...rest
}) {
  const inner = useRef(null);
  const queued = useRef(false);
  const last = useRef(value); // the value this line was last sized for
  const settle = useRef(0);
  useEffect(() => () => clearTimeout(settle.current), []);

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    if (snapToLines) {
      // A script line: on mount, measured with every other line mounting in the same commit
      // (lib/measure.js); after that, on its own — and if it isn't laid out (Board view), when shown.
      if (!queued.current) {
        queued.current = true;
        queueFirstMeasure(el);
        last.current = value;
      } else {
        // One character typed into a line that still fits its height can't change how many lines it needs: no
        // measuring (which lays the page out twice) until the line overflows, or typing pauses. Any other change
        // (a deletion, a paste, a replacement) is measured at once, as before.
        const typed = typeof value === 'string' && typeof last.current === 'string' && value.length === last.current.length + 1
          && el.offsetParent && el.scrollHeight <= el.clientHeight;
        last.current = value;
        if (typed) {
          clearTimeout(settle.current);
          settle.current = setTimeout(() => { if (el.isConnected && !measureTextarea(el, true)) el.dataset.stale = '1'; }, 160);
        } else {
          clearTimeout(settle.current);
          if (!measureTextarea(el, true)) el.dataset.stale = '1';
        }
      }
      return;
    }
    // Hidden (e.g. the editor while Board view is showing): measure when shown.
    if (!el.offsetParent) {
      el.dataset.stale = '1';
      return;
    }
    measureTextarea(el, snapToLines);
  }, [value, measureKey, snapToLines]);

  // Re-fit when the textarea's width changes (e.g. board columns in Split view).
  useEffect(() => {
    const el = inner.current;
    if (!fitOnResize || !el) return undefined;
    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth && el.offsetParent) {
        lastWidth = el.clientWidth;
        measureTextarea(el, snapToLines);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitOnResize, snapToLines]);

  const setRef = useCallback(
    (el) => {
      inner.current = el;
      if (typeof externalRef === 'function') externalRef(el);
      else if (externalRef) externalRef.current = el;
    },
    [externalRef],
  );

  return <textarea ref={setRef} rows={1} value={value} {...rest} />;
}
