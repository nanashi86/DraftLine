// Pasting paragraphs into Action (lib/pasteAction.js; wired in components/Editor.jsx).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pasteIntoAction, pasteParagraphs } from '../src/lib/pasteAction.js';

describe('pasteParagraphs: blank lines separate paragraphs', () => {
  it('one paragraph (with or without line breaks) is left to the browser', () => {
    assert.equal(pasteParagraphs('Rosa stirs a pot.'), null);
    assert.equal(pasteParagraphs('Line one.\nLine two.'), null);
    assert.equal(pasteParagraphs('\n\nOnly this.\n\n'), null, 'blank lines around one paragraph');
    assert.equal(pasteParagraphs(''), null);
    assert.equal(pasteParagraphs(undefined), null);
    assert.equal(pasteParagraphs('\n \n\t\n'), null);
  });
  it('splits on blank lines, keeps single line breaks, drops blank lines at the ends', () => {
    assert.deepEqual(pasteParagraphs('\n\nA one.\nA two.\n\nB.\n\n\n\nC.\n\n'), ['A one.\nA two.', 'B.', 'C.']);
  });
  it('Windows and old Mac line endings, and blank lines holding spaces or tabs', () => {
    assert.deepEqual(pasteParagraphs('A.\r\n\r\nB.\r\nB2.'), ['A.', 'B.\nB2.']);
    assert.deepEqual(pasteParagraphs('A.\r\rB.'), ['A.', 'B.']);
    assert.deepEqual(pasteParagraphs('A.  \n \t \nB.\t\n'), ['A.', 'B.']);
  });
  it('a 45-paragraph paste is 45 paragraphs', () => {
    const text = Array.from({ length: 45 }, (_, i) => `Beat ${i + 1}.`).join('\n\n');
    assert.equal(pasteParagraphs(text).length, 45);
  });
});

describe('pasteIntoAction: around the caret or selection', () => {
  const block = { id: 'a1', type: 'action', text: 'Mist over the water. Gulls argue.', note: 'keep me' };
  it('text before joins the first paragraph, text after the last; the element keeps its id and note', () => {
    const r = pasteIntoAction(block, 21, 21, ['One.', 'Two.', 'Three. ']);
    assert.deepEqual(r.blocks.map((b) => [b.type, b.text]), [['action', 'Mist over the water. One.'], ['action', 'Two.'], ['action', 'Three. Gulls argue.']]);
    assert.equal(r.blocks[0].id, 'a1');
    assert.equal(r.blocks[0].note, 'keep me');
    assert.equal(r.blocks[2].note, undefined);
    assert.equal(new Set(r.blocks.map((b) => b.id)).size, 3);
    assert.equal(r.caret, 'Three. '.length, 'the caret: right after the pasted text');
  });
  it('a selection is replaced', () => {
    const r = pasteIntoAction(block, 21, 26, ['X.', 'Y']);
    assert.deepEqual(r.blocks.map((b) => b.text), ['Mist over the water. X.', 'Y argue.']);
    assert.equal(r.caret, 1);
  });
  it('at the start and end of an element, and in an empty one', () => {
    assert.deepEqual(pasteIntoAction(block, 0, 0, ['A.', 'B. ']).blocks.map((b) => b.text), ['A.', `B. ${block.text}`]);
    assert.deepEqual(pasteIntoAction(block, 99, 99, [' A.', 'B.']).blocks.map((b) => b.text), [`${block.text} A.`, 'B.']);
    assert.deepEqual(pasteIntoAction({ id: 'e', type: 'action', text: '' }, 0, 0, ['A.', 'B.']).blocks.map((b) => b.text), ['A.', 'B.']);
  });
  it('formatting stays on the words it was on', () => {
    const b = { id: 'f', type: 'action', text: 'Bold here, italic there', marks: { b: [[0, 4]], i: [[11, 17]] } };
    const r = pasteIntoAction(b, 10, 10, ['P1', 'P2']);
    assert.equal(r.blocks[0].text, 'Bold here,P1');
    assert.deepEqual(r.blocks[0].marks, { b: [[0, 4]] });
    assert.equal(r.blocks[1].text, 'P2 italic there');
    assert.deepEqual(r.blocks[1].marks, { i: [[3, 9]] });
  });
});

describe('the editor: Action only, one commit', () => {
  const ed = readFileSync(new URL('../src/components/Editor.jsx', import.meta.url), 'utf8');
  it('only an Action element, never a locked script; otherwise the browser pastes as before', () => {
    assert.match(ed, /if \(!b \|\| b\.type !== 'action'\) return;/);
    assert.match(ed, /const handlePaste = useCallback\(\(e, id\) => \{\n\s+if \(lockedRef\.current\) return;/);
    assert.match(ed, /if \(!paras\) return;\n\s+e\.preventDefault\(\);/);
  });
  it('one commit (one undo step), the caret after the pasted text', () => {
    assert.match(ed, /commit\(splice\(cur, idx, 1, \.\.\.r\.blocks\), \{ id: r\.blocks\[r\.blocks\.length - 1\]\.id, caret: r\.caret \}\);/);
  });
});
