// Pasting into Action: blank-line-separated paragraphs become separate Action elements, as if the
// writer had pressed Enter between them, so each paragraph edits, moves and paginates on its own
// (an Action element shorter than a page is never split across pages). Single line breaks inside a
// paragraph are kept. A paste with one paragraph is left to the browser, exactly as before.

import { shiftMarks, sliceMarks, withMarks } from './formatting.js';
import { makeBlock } from './screenplay.js';

/**
 * The paragraphs of pasted text, or null when there's only one (the browser's own paste then).
 * Windows (\r\n) and old Mac (\r) line endings count as line breaks; blank lines before the first
 * paragraph and after the last are dropped, and so are spaces at the end of a paragraph.
 */
export function pasteParagraphs(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  const text = raw.replace(/\r\n?/g, '\n');
  const paras = text
    .split(/\n[ \t]*\n(?:[ \t]*\n)*/)
    .map((p) => p.replace(/^(?:[ \t]*\n)+/, '').replace(/\s+$/, ''))
    .filter((p) => p.trim() !== '');
  return paras.length > 1 ? paras : null;
}

/**
 * `block` (an Action element) with `paras` pasted over [start, end) of its text. The first
 * paragraph joins the text before the selection (the element keeps its id, notes and formatting);
 * each paragraph after it is a new Action element, and the last one carries the text after the
 * selection, with that text's formatting. Returns { blocks, caret }: caret is in the last block,
 * right after the pasted text.
 */
export function pasteIntoAction(block, start, end, paras) {
  const { text } = block;
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  const first = withMarks({ ...block, text: text.slice(0, s) + paras[0] }, sliceMarks(block.marks, 0, s));
  const middle = paras.slice(1, -1).map((p) => makeBlock('action', p));
  const lastPara = paras[paras.length - 1];
  const last = withMarks(makeBlock('action', lastPara + text.slice(e)), shiftMarks(sliceMarks(block.marks, e), lastPara.length));
  return { blocks: [first, ...middle, last], caret: lastPara.length };
}
