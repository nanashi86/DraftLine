// Native DraftLine files are recognised by what is inside, not only by their name (Android/iOS rename downloads:
// "Harbor-Light.draftline.json", ".txt", no extension). Recognition only decides who reads the file: parseBackup still
// does all validation, and damaged files report an error instead of being read as a screenplay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BACKUP_ACCEPT, BACKUP_MIME, NOT_A_BACKUP, backupFileName, isBackupFile, isOtherJson, looksLikeBackup, parseBackup, serializeBackup } from '../src/lib/backup.js';
import { createSharedCopy, serializeSharedCopy, NO_PARTS } from '../src/lib/shareCopy.js';
import { toRecord } from '../src/lib/projectStorage.js';
import { makeBlock } from '../src/lib/screenplay.js';

const rec = toRecord({ id: 'p1', blocks: [makeBlock('scene', 'INT. HARBOR - DAY'), makeBlock('action', 'Rain.')], meta: { title: 'Harbor Light' }, beats: [], pages: 1 });
const backup = serializeBackup(rec, { appVersion: 't' });
const shared = serializeSharedCopy(rec, NO_PARTS, { appVersion: 't' });
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('a Backup Project and a Share a Copy file are recognised whatever they are called', () => {
  for (const text of [backup, shared]) {
    assert.equal(looksLikeBackup(text), true);
    assert.equal(looksLikeBackup(`\uFEFF${text}`), true, 'with a byte-order mark');
    assert.equal(looksLikeBackup(`\n  \n${text}`), true, 'with leading blank space');
    assert.equal(parseBackup(text).record.title, 'Harbor Light');
  }
  assert.equal(isBackupFile('Harbor-Light.draftline.json'), false, 'the name test alone would miss a renamed file');
});

test('a backup whose keys are in another order is still recognised', () => {
  const o = JSON.parse(backup);
  const reordered = JSON.stringify({ project: o.project, version: o.version, exportedAt: o.exportedAt, format: o.format });
  assert.equal(looksLikeBackup(reordered), true);
  assert.equal(parseBackup(reordered).record.title, 'Harbor Light');
});

test('a damaged or cut-off backup is recognised, so it reports an error instead of becoming a script', () => {
  const cut = backup.slice(0, Math.floor(backup.length / 2));
  assert.equal(looksLikeBackup(cut), true);
  assert.throws(() => parseBackup(cut), /damaged/);
  const broken = backup.replace('"script"', '"script" oops');
  assert.equal(looksLikeBackup(broken), true);
  assert.throws(() => parseBackup(broken), /damaged/);
  const noScript = JSON.stringify({ ...JSON.parse(backup), project: { ...JSON.parse(backup).project, script: 'nope' } });
  assert.equal(looksLikeBackup(noScript), true);
  assert.throws(() => parseBackup(noScript), /script is damaged/);
});

test('a backup from a newer DraftLine is recognised and refused with the update message', () => {
  const newer = JSON.stringify({ ...JSON.parse(backup), version: 999 });
  assert.equal(looksLikeBackup(newer), true);
  assert.throws(() => parseBackup(newer), /newer DraftLine/);
});

test('ordinary screenplay text, Fountain, XML and unrelated JSON are not recognised as backups', () => {
  const texts = [
    'INT. HARBOR - DAY\n\nRain on the quay.\n\nMARA\nWe should go.',
    'Title: Harbor Light\nAuthor: Dana\n\nEXT. PIER - NIGHT\n\nThe word draftline-backup appears here in a note: "format": "draftline-backup".',
    '<?xml version="1.0"?><FinalDraft DocumentType="Script"></FinalDraft>',
    '{"name": "package", "version": "1.0.0"}',
    '{"format": "something-else", "project": {}}',
    '[{"format": "draftline-backup"}]',
    '',
    '   ',
    '{ not json at all',
    '"format": "draftline-backup"',
  ];
  for (const t of texts) assert.equal(looksLikeBackup(t), false, t.slice(0, 40));
  assert.equal(looksLikeBackup(null), false);
  assert.equal(looksLikeBackup(undefined), false);
});

test('unrelated JSON is told apart from a script, and plain text is not mistaken for JSON', () => {
  assert.equal(isOtherJson('data.json', 'anything'), true);
  assert.equal(isOtherJson('notes.txt', '{"a": 1}'), true);
  assert.equal(isOtherJson('script.txt', 'INT. HARBOR - DAY\n\nRain.'), false);
  assert.equal(isOtherJson('script.fountain', '{ this is not json'), false);
  assert.equal(isOtherJson('script.txt', '[1, 2]'), true);
  assert.match(NOT_A_BACKUP, /isn’t a DraftLine project file/);
});

test('exports keep the .draftline name, and the download type no longer invites a rename', () => {
  assert.equal(backupFileName('Harbor Light'), 'Harbor-Light.draftline');
  assert.equal(isBackupFile(backupFileName('What Happened to Haiti?')), true);
  assert.equal(BACKUP_MIME, 'application/octet-stream');
  assert.ok(!/json/.test(BACKUP_MIME));
});

test('the pickers still accept every supported format, and now the types a renamed project file carries', () => {
  for (const ext of ['.draftline', '.json', 'application/json', 'application/octet-stream']) assert.ok(BACKUP_ACCEPT.split(',').includes(ext), ext);
  const app = read('src/App.jsx');
  assert.match(app, /accept=\{`\.fountain,\.spmd,\.txt,\.fdx,\.docx,\$\{BACKUP_ACCEPT\}`\}/);
  const imp = read('src/components/ImportModal.jsx');
  assert.match(imp, /const ACCEPT = `\.docx,\.fdx,\.fountain,\.txt,\$\{BACKUP_ACCEPT\},application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document`;/);
  assert.match(read('src/components/CompareWithModal.jsx'), /accept=\{BACKUP_ACCEPT\}/);
});

test('every place that opens a file checks the content before falling back to text', () => {
  const app = read('src/App.jsx');
  const open = app.slice(app.indexOf('const openFile = async'), app.indexOf('/** Load parsed text into the editor.'));
  assert.ok(open.indexOf('looksLikeBackup(text)') > 0 && open.indexOf('looksLikeBackup(text)') < open.indexOf('(txt|text)'), 'Open File: before the .txt branch');
  assert.ok(open.indexOf('looksLikeBackup(text)') < open.indexOf('parseFountain(text)'), 'before the Fountain fallback');
  const imp = read('src/components/ImportModal.jsx');
  assert.ok(imp.indexOf('looksLikeBackup(raw)') > imp.indexOf('.doc|pdf'), 'Import: after the Word/Final Draft/PDF branches');
  assert.ok(imp.indexOf('looksLikeBackup(raw)') < imp.indexOf('setText(raw)'), 'Import: before the text is taken as a script');
  const cmp = read('src/components/CompareWithModal.jsx');
  assert.match(cmp, /!isBackupFile\(file\.name\) && !looksLikeBackup\(text\)/);
  assert.match(cmp, /parseBackup\(text\)/);
});

test('recognised files still go through the unchanged validation before anything is created', () => {
  const app = read('src/App.jsx');
  const restore = app.slice(app.indexOf('const restoreBackup = async'), app.indexOf('/** Export any project'));
  assert.ok(restore.indexOf('parseBackup(text)') < restore.indexOf('flushSave()'), 'parse first');
  assert.ok(restore.indexOf('parseBackup(text)') < restore.indexOf('projects.restoreProject'), 'nothing is stored before it is valid');
  assert.ok(createSharedCopy(rec, NO_PARTS).project.id !== rec.id, 'a shared copy still gets a new project id');
});
