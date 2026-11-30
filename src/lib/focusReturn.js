// Focus goes back where it came from when a dialog closes.
//
// DraftLine's dialogs are native <dialog>s opened with showModal(), but most close by being taken out of the page
// (React unmounts them), and a removed dialog leaves the focus on <body>: the next Tab started at the top of the
// page, 65 stops from the script. So, once for the whole app: remember the last thing focused outside any dialog,
// and when a dialog closes or disappears with the focus left nowhere, put it back there. A script line gets its
// caret back exactly as it was (a textarea keeps its selection). If that element is gone or hidden, the script's
// first line of the open page takes it instead, so the keyboard is never stranded at the top.

const inDialog = (el) => !!el?.closest?.('dialog');
const usable = (el) => !!el && el.isConnected && !el.disabled && el.offsetParent !== null && typeof el.focus === 'function';

/** Where focus should go after a dialog closes: the remembered element, else a script line, else nothing. */
export function returnTarget(remembered, doc = globalThis.document) {
  if (usable(remembered) && !inDialog(remembered)) return remembered;
  const line = doc?.querySelector?.('.sheet textarea.el-input');
  return usable(line) ? line : null;
}

/** Install once (main.jsx). Returns an uninstall function (tests). */
export function installFocusReturn(doc = globalThis.document) {
  if (!doc?.body) return () => {};
  let remembered = null;
  let queued = false;
  const onFocusIn = (e) => {
    if (!inDialog(e.target)) remembered = e.target;
  };
  const check = () => {
    queued = false;
    const a = doc.activeElement;
    if (a && a !== doc.body && a !== doc.documentElement) return; // focus already landed somewhere
    if (doc.querySelector('dialog[open]')) return; // another dialog is up: it holds the focus
    returnTarget(remembered, doc)?.focus({ preventScroll: true });
  };
  const later = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(check);
  };
  const onClose = (e) => { if (e.target?.tagName === 'DIALOG') later(); };
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      for (const n of r.removedNodes) {
        if (n.nodeType === 1 && (n.tagName === 'DIALOG' || n.getElementsByTagName('dialog').length)) {
          later();
          return;
        }
      }
    }
  });
  doc.addEventListener('focusin', onFocusIn, true);
  doc.addEventListener('close', onClose, true);
  mo.observe(doc.body, { childList: true, subtree: true });
  return () => {
    doc.removeEventListener('focusin', onFocusIn, true);
    doc.removeEventListener('close', onClose, true);
    mo.disconnect();
  };
}
