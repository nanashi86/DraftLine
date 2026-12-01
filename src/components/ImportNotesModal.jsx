import { useMemo, useState } from 'react';
import { Dialog } from './Snapshots.jsx';
import { planImport, unplacedList } from '../lib/reviewFeedback.js';
import './ImportNotesModal.css';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const when = (ms) => (ms ? new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '');
const itemKey = (i) => `${i.id}:${i.key}`;

function Row({ item, checked, onToggle, note }) {
  return (
    <li className="inn-row">
      <label>
        {onToggle ? <input type="checkbox" checked={checked} onChange={onToggle} /> : <span className="inn-dot" aria-hidden="true" />}
        <span className="inn-body">
          <span className="inn-who">
            <b>{item.by || 'Unsigned'}</b>
            <span>{item.at ? when(item.at) : ''}{item.done ? ' · resolved in their copy' : ''}</span>
          </span>
          <span className="inn-line">{item.label ? `${item.label} — ` : ''}<span>{item.excerpt || item.theirLine}</span></span>
          <span className="inn-text">{item.text}</span>
          {note && <span className="inn-sub">{note}</span>}
        </span>
      </label>
    </li>
  );
}

/**
 * File → Bring in Notes…: the review step and the report for reviewers' margin notes coming back from a
 * returned copy. Nothing is written until "Add" is pressed; what is written is only `reviewNotes` on
 * elements that exist here, beside the writer's own notes (lib/reviewFeedback.js).
 * `file` is the parsed returned copy ({ title, script }), read in memory; `onApply(items)` adds the chosen
 * notes (one undo step) and returns { added, updated }; `onOpenNotes` shows the Notes drawer.
 */
export default function ImportNotesModal({ blocks, file, onApply, onOpenNotes, onClose }) {
  const [snapshot] = useState(blocks); // the script as it was when this opened; a modal, so it can't change underneath
  const plan = useMemo(() => planImport(snapshot, file), [snapshot, file]);
  const offered = useMemo(() => [...plan.ready, ...plan.changed], [plan]);
  const [ticked, setTicked] = useState(() => new Set(plan.related ? plan.ready.map(itemKey) : []));
  const [report, setReport] = useState(null); // { added, updated, left }
  const [copied, setCopied] = useState(false);
  const toggle = (it) => setTicked((s) => {
    const n = new Set(s);
    const k = itemKey(it);
    if (n.has(k)) n.delete(k); else n.add(k);
    return n;
  });
  const chosen = offered.filter((i) => ticked.has(itemKey(i)));
  const notAdded = [...plan.missing, ...plan.ambiguous];

  const add = () => {
    const r = onApply(chosen);
    const left = [...plan.changed.filter((i) => !ticked.has(itemKey(i))), ...plan.ready.filter((i) => !ticked.has(itemKey(i))), ...notAdded];
    setReport({ ...r, left });
  };
  const copy = async () => {
    const text = unplacedList(report.left, file.title);
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); }
  };
  const title = file.title?.trim() || 'the returned copy';

  if (report) {
    const n = report.added + report.updated;
    return (
      <Dialog key="report" className="inn" labelledBy="inn-title" onClose={onClose}>
        <header className="inn-head">
          <h2 id="inn-title">{n === 0 ? 'No notes added' : `Added ${plural(n, 'note')}`}</h2>
          <p>{n === 0
            ? 'Nothing in your script was changed.'
            : 'They’re under From reviewers in Margin Notes, beside your own. Your notes and your script are unchanged. You can undo this in one step.'}
          </p>
        </header>
        <div className="inn-scroll">
          {report.left.length > 0 && (
            <section aria-label="Needs a look">
              <h3>Needs a look · {report.left.length}</h3>
              <p className="inn-hint">These weren’t added, and nothing was guessed. Each is listed here so you can place it by hand.</p>
              <ul className="inn-list">
                {report.left.map((i) => (
                  <Row key={itemKey(i)} item={i} note={i.status === 'missing' ? 'That line isn’t in your script' : i.status === 'ambiguous' ? 'Their file lists this line more than once' : i.status === 'changed' ? 'The line has changed since they copied it' : 'Not ticked'} />
                ))}
              </ul>
            </section>
          )}
        </div>
        <footer className="inn-foot">
          {report.left.length > 0 && <button type="button" className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy this list'}</button>}
          <span className="inn-spacer" />
          {n > 0 && <button type="button" className="btn" onClick={onOpenNotes}>Open Margin Notes</button>}
          <button type="button" className="btn is-primary" autoFocus onClick={onClose}>Done</button>
        </footer>
      </Dialog>
    );
  }

  const names = plan.reviewers.map((r) => r || 'an unsigned reviewer');
  const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const summary = [plan.ready.length && `${plan.ready.length} ready to add`, plan.changed.length && `${plan.changed.length} on a line that changed`, notAdded.length && `${notAdded.length} can’t be placed`].filter(Boolean).join(', ');
  return (
    <Dialog key="review" className="inn" labelledBy="inn-title" onClose={onClose}>
      <header className="inn-head">
        <h2 id="inn-title">Bring in notes from “{title}”</h2>
        <p>
          {plan.fresh > 0
            ? `${plural(plan.fresh, 'note')} in this copy${names.length ? `, from ${list(names)}` : ''}. ${summary}. Added notes go beside your own; your script and your notes aren’t changed.`
            : 'Nothing new to add.'}
        </p>
        {!plan.related && plan.noteCount > 0 && plan.fresh > 0 && (
          <p className="inn-warn" role="note">This file doesn’t look much like a copy of your script, so nothing is ticked. Check each note before adding it.</p>
        )}
      </header>
      <div className="inn-scroll">
        {plan.noteCount === 0 && <p className="inn-hint">This copy has no margin notes. Notes only come back if the reviewer wrote some.</p>}
        {plan.ready.length > 0 && (
          <section aria-label="Ready to add">
            <h3>Ready to add · {plan.ready.length}</h3>
            <ul className="inn-list">
              {plan.ready.map((i) => (
                <Row key={itemKey(i)} item={i} checked={ticked.has(itemKey(i))} onToggle={() => toggle(i)} note={i.updates ? 'Replaces their earlier note on this line; the earlier text goes into its history' : i.ofYours ? 'They edited a note of yours. Yours stays as it is' : null} />
              ))}
            </ul>
          </section>
        )}
        {plan.changed.length > 0 && (
          <section aria-label="The line changed">
            <h3>The line changed · {plan.changed.length}</h3>
            <p className="inn-hint">Your line no longer reads the way it did in their copy, so the note may be out of date. Tick any you still want.</p>
            <ul className="inn-list">
              {plan.changed.map((i) => (
                <Row key={itemKey(i)} item={i} checked={ticked.has(itemKey(i))} onToggle={() => toggle(i)} note={i.ofYours ? 'They edited a note of yours. Yours stays as it is' : null} />
              ))}
            </ul>
          </section>
        )}
        {notAdded.length > 0 && (
          <section aria-label="Not added">
            <h3>Not added · {notAdded.length}</h3>
            <ul className="inn-list">
              {notAdded.map((i) => (
                <Row key={itemKey(i)} item={i} note={i.status === 'ambiguous' ? 'Their file lists this line more than once, so it can’t be placed safely' : 'That line isn’t in your script, so there’s nowhere safe to put it'} />
              ))}
            </ul>
          </section>
        )}
        {(plan.imported.length > 0 || plan.own.length > 0) && (
          <p className="inn-hint">
            {[plan.imported.length > 0 && `${plural(plan.imported.length, 'note')} already brought in`, plan.own.length > 0 && `${plural(plan.own.length, 'note')} of yours coming back, skipped`].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>
      <footer className="inn-foot">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <span className="inn-spacer" />
        <button type="button" className="btn is-primary" disabled={chosen.length === 0} onClick={add}>
          {chosen.length === 0 ? 'Add notes' : `Add ${plural(chosen.length, 'note')}`}
        </button>
      </footer>
    </Dialog>
  );
}
