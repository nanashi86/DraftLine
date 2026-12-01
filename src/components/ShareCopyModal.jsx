import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { NO_PARTS } from '../lib/shareCopy.js';
import './ExportPdfModal.css';

const ICON = { size: 15, strokeWidth: 1.75, 'aria-hidden': true };
const plural = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/**
 * File → Share a Copy: choose what goes into an editable .draftline for someone else. Every choice
 * starts off and is never remembered (each copy may go to someone different). The script, title
 * page and formatting are always included.
 *   counts — shareCounts(record): what the script has to include (an option with nothing is disabled)
 */
export default function ShareCopyModal({ counts, onDownload, onClose }) {
  const dialogRef = useRef(null);
  const [parts, setParts] = useState({ ...NO_PARTS });

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
  }, []);

  const bibleText = counts.characters
    ? `${plural(counts.characters, 'character', 'characters')}, Story DNA and notes`
    : 'Story DNA and notes';
  const options = [
    {
      id: 'notes',
      title: 'Margin notes',
      has: counts.notes > 0,
      text: `${plural(counts.notes, 'note', 'notes')}${counts.signedNotes > 0 ? '. Names you signed notes with go with them' : ''}${counts.reviewerNotes > 0 ? '. Notes from reviewers always stay with you' : ''}`,
    },
    { id: 'snapshots', title: 'Snapshots and earlier drafts', has: counts.snapshots > 0, text: plural(counts.snapshots, 'snapshot', 'snapshots') },
    { id: 'bible', title: 'Story Bible and characters', has: counts.bible, text: bibleText },
    { id: 'board', title: 'Scene Board', has: counts.cards > 0, text: plural(counts.cards, 'card', 'cards') },
    { id: 'production', title: 'Production planning and budget', has: counts.production, text: 'Breakdowns, schedule and budget' },
  ];

  return (
    <dialog
      ref={dialogRef}
      className="xp-modal sc-modal"
      aria-labelledby="sc-title"
      aria-describedby="sc-intro"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onDownload({ ...parts });
        }}
      >
        <h2 id="sc-title" className="xp-title">Share a Copy</h2>
        <p id="sc-intro" className="sc-intro">
          Your screenplay, title page and formatting are always included. Choose what else to share. Your original project stays unchanged.
        </p>

        <div className="sc-options">
          {options.map((o) => (
            <label key={o.id} className="xp-option">
              <input
                type="checkbox"
                checked={parts[o.id] && o.has}
                disabled={!o.has}
                onChange={(e) => setParts((p) => ({ ...p, [o.id]: e.target.checked }))}
              />
              <span>
                <b>{o.title}</b>
                <small>{o.has ? o.text : 'None in this script'}</small>
              </span>
            </label>
          ))}
        </div>

        <footer className="xp-foot">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn xp-download" autoFocus>
            <Download {...ICON} />
            Download .draftline
          </button>
        </footer>
      </form>
    </dialog>
  );
}
