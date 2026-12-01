import { Dialog } from './Snapshots.jsx';

/**
 * Bring back a whole deleted scene (Compare → Bring back scene…). One question, answered before anything
 * is written: does the scene come back as the scene it was, reconnected to whatever is still stored for it,
 * or as a new one?
 *
 *   history  — the label of a snapshot of THIS project that has the scene, or null: the only evidence we go by.
 *              Nothing else (a heading's text, a file's name, how alike two scripts look) is taken for it.
 *   waiting  — { breakdown, day, card } still stored for it (lib/selectiveRestore.js waitingUnder); each is
 *              null when there is none, and only what exists is listed.
 *   source   — where the scene is taken from, for the "From …" line when there is no history.
 */
export default function RestoreSceneDialog({ action, history, waiting, source, onChoose, onClose }) {
  const items = [
    waiting.breakdown && ['Breakdown', waiting.breakdown],
    waiting.day && ['Shooting day', waiting.day],
    waiting.card && ['Board card', `“${waiting.card}”`],
  ].filter(Boolean);
  const anything = items.length > 0;
  const size = `${action.count} ${action.count === 1 ? 'element' : 'elements'}`;
  const where = action.where ? `, ${action.where}` : '';
  const heading = (action.heading || 'this scene').trim();
  return (
    <Dialog className="df-confirm" labelledBy="dfc-title" onClose={onClose}>
      <header className="sn-head">
        <h2 id="dfc-title">Bring back “{heading}”?</h2>
        <p>{history ? `${size}${where}.` : `From ${source}, ${size}${where}.`}</p>
      </header>
      <div className="dfc-body">
        {history ? (
          <>
            <section>
              <h3>Found in your script’s history</h3>
              <p>This scene was saved in the snapshot “{history}” and can be restored.</p>
            </section>
            <section>
              <h3>What will be reconnected</h3>
              {anything ? (
                <>
                  <ul className="dfc-list">
                    {items.map(([k, v]) => <li key={k}>{k}: {v}</li>)}
                  </ul>
                  <p className="dfc-fine">Nothing you have now is changed. The budget counts the scene again, without repeating any cost.</p>
                </>
              ) : (
                <p>Nothing. No breakdown, shooting day or Board card is waiting for this scene.</p>
              )}
            </section>
          </>
        ) : (
          <section>
            <h3>Not found in your script’s history</h3>
            <p>Nothing in this project shows this scene was ever here, so it can’t be reconnected to a breakdown, shooting day or Board card.</p>
            <p>It comes back as a new scene, and no card is matched to it by its heading.</p>
          </section>
        )}
      </div>
      <footer className="dfc-foot">
        <button type="button" className="btn" onClick={onClose} autoFocus>Cancel</button>
        {history && anything && <button type="button" className="btn" data-choice="new" onClick={() => onChoose(false)}>Bring back as a new scene</button>}
        {history && anything && <button type="button" className="btn btn-primary" data-choice="same" onClick={() => onChoose(true)}>Restore scene and connections</button>}
        {history && !anything && <button type="button" className="btn btn-primary" data-choice="same" onClick={() => onChoose(true)}>Restore scene</button>}
        {!history && <button type="button" className="btn btn-primary" data-choice="new" onClick={() => onChoose(false)}>Bring back as a new scene</button>}
      </footer>
    </Dialog>
  );
}
