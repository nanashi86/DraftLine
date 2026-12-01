import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHORTCUTS } from '../src/lib/shortcuts.js';
import { RENAME_CATEGORIES } from '../src/lib/renameCharacter.js';
import { BIBLE_TABS } from '../src/lib/bible.js';
import { fileMenuItems } from '../src/lib/toolbar.js';

// fileURLToPath, not .pathname: on Windows .pathname is "/C:/Users/…", which Windows reads as "C:\C:\Users\…".
const root = fileURLToPath(new URL('../src/', import.meta.url));
const files = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]));
// Everything the writer can see or hear: components, the app shell, menus, shortcut and rename labels.
const uiSources = files(root).filter((f) => /\.jsx$/.test(f) || /lib[\\/](shortcuts|renameCharacter)\.js$/.test(f));

describe('Story Bible tabs: DNA · Notes · Glossary', () => {
  it('the Glossary is its own tab, after Notes; DNA has no sub-switch any more', () => {
    assert.deepEqual(BIBLE_TABS.map((t) => [t.id, t.label]), [['dna', 'DNA'], ['notes', 'Notes'], ['glossary', 'Glossary']]);
    const dna = readFileSync(join(root, 'components/StoryDna.jsx'), 'utf8');
    assert.ok(!/dna-view|Blueprint \| Glossary|setView\(/.test(dna), 'no Blueprint | Glossary switch');
    const drawer = readFileSync(join(root, 'components/ProjectBibleDrawer.jsx'), 'utf8');
    assert.match(drawer, /\{tab === 'glossary' && <StoryGlossary dictionary=\{dictionary\} onDictionaryEdit=\{onDictionaryEdit\} showTerm=\{glossaryTerm\} \/>\}/);
    assert.match(drawer, /\{tab === 'dna' && <StoryDna dna=\{storyDna\} onChange=\{onStoryDnaChange\} dictionary=\{dictionary\} onOpenTerm=\{onOpenTerm\} \/>\}/);
    assert.match(readFileSync(join(root, 'components/TabIcon.jsx'), 'utf8'), /\n {2}glossary: \(/, 'with its own tab icon');
  });
  it('every ⓘ and Format Doctor chip opens the Glossary tab; the toolbar tooltip names the three tabs', () => {
    const app = readFileSync(join(root, 'App.jsx'), 'utf8');
    assert.match(app, /setBibleTab\('glossary'\);/);
    assert.match(app, /glossaryTerm=\{glossaryTerm\}\s*onOpenTerm=\{openGlossary\}/);
    assert.match(app, /title="Story Bible: DNA · Notes · Glossary \(Alt\+I\)"/);
  });
  it('no toggle, tab header, tooltip or aria-label says "Story Blueprint" or "Story Glossary"', () => {
    for (const f of uiSources) {
      const src = readFileSync(f, 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, ''); // code, not comments
      assert.ok(!/Story Blueprint/.test(src), `${f} still says "Story Blueprint"`);
      assert.ok(!/Story Glossary/.test(src), `${f} still says "Story Glossary"`);
    }
  });
});

describe('UI names: Story Bible, Characters and Dialogue', () => {
  it('no component, label, tooltip or aria-label says "Project Bible" or "Dialogue Tuner"', () => {
    for (const f of uiSources) {
      const src = readFileSync(f, 'utf8');
      assert.ok(!/Project Bible/.test(src), `${f} still says "Project Bible"`);
      assert.ok(!/Dialogue Tuner/.test(src), `${f} still says "Dialogue Tuner"`);
      assert.ok(!/['">`]\s*Tuner\b|\bTuner\s*['"<`]|\bthe Tuner\b|\bin the Tuner\b/.test(src), `${f} still shows "Tuner"`);
    }
  });
  it('the toolbar, panels and shortcuts use the new names', () => {
    const app = readFileSync(join(root, 'App.jsx'), 'utf8');
    assert.match(app, />\s*Story Bible\s*</);
    assert.match(app, />\s*Characters\s*</);
    assert.match(readFileSync(join(root, 'components/ProjectBibleDrawer.jsx'), 'utf8'), /<h2>Story Bible<\/h2>/);
    const chars = readFileSync(join(root, 'components/CharactersDrawer.jsx'), 'utf8');
    assert.match(chars, /<h2>Characters<\/h2>/);
    assert.match(chars, /aria-label="Characters"/);
    assert.match(readFileSync(join(root, 'components/DialogueTuner.jsx'), 'utf8'), /aria-label="Dialogue"/);
    assert.match(SHORTCUTS['Alt+I'], /^Story Bible/);
    assert.match(SHORTCUTS['Alt+C'], /^Characters/);
    assert.match(SHORTCUTS['Alt+T'], /Dialogue/);
    assert.match(app, /title="Story Bible: [^"]*\(Alt\+I\)"/);
    assert.match(app, /title="Characters: [^"]*Alt\+C[^"]*Alt\+T[^"]*"/);
    assert.equal(RENAME_CATEGORIES.find((c) => c.id === 'notes').label, 'Scene Board & Story Bible');
  });
});

describe('toolbar: File ▾ holds Print; panels stay visible on laptops', () => {
  const app = readFileSync(join(root, 'App.jsx'), 'utf8');
  const css = readFileSync(join(root, 'App.css'), 'utf8');

  it('File ▾ has Projects…, then Script, Export and Backup sections, in that order', () => {
    const calls = [];
    const h = new Proxy({}, { get: (_, k) => (k === 'snapshotCount' ? 2 : () => calls.push(k)) });
    const items = fileMenuItems(h);
    const shape = items.map((it) => (it.divider ? '---' : it.heading ? `# ${it.heading}`
      : `${it.label}${it.hint ? ` [${it.hint}]` : ''}${it.ext ? ` {${it.ext}}` : ''}`));
    assert.deepEqual(shape, [
      'Projects… [Alt+P]', '---',
      '# Script', 'New… [Ctrl+Alt+N]', 'Open… [Ctrl+O]', 'Import… [Word · Docs · PDF]', 'Sample… [The Last Ferry]',
      'Edit Title…', '---',
      '# Export Script', 'PDF {.pdf}', 'Final Draft {.fdx}', 'Fountain {.fountain}', 'Print Script… [Ctrl+P]', '---',
      '# Export Planning & Production', 'Story Bible {.pdf}', 'Scene Breakdown {.csv}', 'Budget Report {.pdf}', 'Budget Spreadsheet {.csv}', 'Spreadsheet Outline {.csv}', 'Markdown Outline {.md}',
      'Fountain Outline {.fountain}', '---',
      '# Backup & Sharing', 'Backup Project {.draftline}', 'Share a Copy… {.draftline}', 'View Snapshots [2]', 'Compare with…', 'Bring in Notes…',
    ]);
    items.filter((i) => i.onSelect).forEach((i) => i.onSelect());
    assert.deepEqual(calls, ['onProjects', 'onNew', 'onOpen', 'onImport', 'onSample', 'onTitlePage', 'onCompiledPdf', 'onFdx', 'onFountain', 'onPrint', 'onBible', 'onBreakdownCsv', 'onBudgetPdf', 'onBudgetCsv', 'onOutlineCsv', 'onOutlineMd',
      'onOutlineFountain', 'onBackup', 'onShare', 'onSnapshots', 'onCompareWith', 'onBringIn']);
    assert.match(app, /onPrint: printScript,/);
    assert.match(app, /onProjects: \(\) => setDrawerOpen\(true\),/, 'Projects… opens the same panel as the ▾');
    assert.equal(fileMenuItems({})[0].heading, 'Script', 'no Projects… without a handler');
    assert.match(app, /onBreakdownCsv: exportBreakdown, \/\/ File ▾ → Export Planning & Production → Scene Breakdown \(\.csv\)\s*hasScenes: scenes\.length > 0,/);
    assert.doesNotMatch(app, /onClick=\{exportBreakdown\}/, 'the one way in is File ▾ (no toolbar button)');
    const none = fileMenuItems({ onBreakdownCsv() {}, hasScenes: false }).find((i) => i.label === 'Scene Breakdown');
    assert.equal(none.disabled, true, 'greyed out until the script has a scene');
    assert.ok(!/Print Script \/ PDF|Fountain outline'/.test(app), 'no legacy slash label or lower-case outline');
  });
  it('file types sit in the hint column, all with one monospace badge style', () => {
    const menu = readFileSync(join(root, 'components/Menu.jsx'), 'utf8');
    assert.match(menu, /\{it\.ext && <span className="menu-hint menu-ext">\{it\.ext\}<\/span>\}/);
    assert.match(css, /\.menu-ext \{ font-family: ui-monospace,[^}]*\}/);
    const exts = fileMenuItems({}).filter((i) => i.ext).map((i) => i.ext);
    assert.deepEqual(exts, ['.fdx', '.fountain', '.pdf', '.csv', '.md', '.fountain', '.draftline', '.draftline']);
    assert.ok(fileMenuItems({}).every((i) => !i.label || !/\(\.\w+\)/.test(i.label)), 'no "(.ext)" left in labels');
  });
  it('its shortcut hints are real: Ctrl+O opens, Ctrl+Alt+N starts a script (not Film Noir’s Ctrl+Shift+Alt+N)', () => {
    assert.match(app, /mod && !e\.altKey && !e\.shiftKey && e\.code === 'KeyO'\) \{\s*e\.preventDefault\(\);[^\n]*\n\s*fileShortcuts\.current\.open\?\.\(\);/);
    assert.match(app, /mod && e\.altKey && !e\.shiftKey && e\.code === 'KeyN'\) \{[\s\S]{0,160}fileShortcuts\.current\.new\?\.\(\);/);
  });
  it('there is no standalone Print button any more', () => {
    const bar = app.slice(app.indexOf('<header className="bar">'), app.indexOf('</header>'));
    assert.ok(!/onClick=\{printScript\}/.test(bar));
    assert.ok(!/>\s*Print( \/ PDF)?\s*</.test(bar));
  });
  it('Ctrl+P still prints: the print view mounts on the browser’s beforeprint', () => {
    assert.match(app, /addEventListener\('beforeprint'/);
  });
  it('Ctrl+P is named Print Script… everywhere: Shortcuts list, File menu hint, User Guide, README', async () => {
    const { SHORTCUTS } = await import('../src/lib/shortcuts.js');
    assert.equal(SHORTCUTS['Ctrl+P'], 'Print Script… — the browser’s print preview (File → PDF downloads a .pdf)');
    const files = ['lib/shortcuts.js', 'lib/toolbar.js', 'components/HelpModal.jsx', 'content/userGuide.md', '../README.md', '../CHANGELOG.md'];
    for (const f of files) {
      const text = readFileSync(join(root, f), 'utf8').replace(/instead of "Export Script \(PDF\)"/, '');
      assert.doesNotMatch(text, /Export Script \(PDF\)|Ctrl\+P:? Export Script/, f);
    }
    assert.match(readFileSync(join(root, 'content/userGuide.md'), 'utf8'), /\*\*File → Print Script…\*\* \(\{\{key:Ctrl\+P\}\}\)[^\n]*\*\*File → PDF\*\* \(\.pdf/);
  });
  it('Story Bible tucks into ⋮ below 1496px (where the bar has room for it); Characters only on narrow windows (under 1024px)', () => {
    const m = /@media \(max-width: ([\d.]+)px\) \{\s*\.bar-right > \.btn-bible \{ display: none; \}/.exec(css);
    assert.ok(m, 'a breakpoint hides .btn-bible');
    assert.equal(Number(m[1]), 1495.98);
    const c = /@media \(max-width: ([\d.]+)px\) \{\s*\.bar-right > \.btn-accent \{ display: none; \}/.exec(css);
    assert.equal(Number(c?.[1]), 1023.98);
  });
});

describe('Beat Board: Import Scenes menu', () => {
  it('is labelled "Import Scenes" with a muted Film line icon, in the outline style (not the amber accent)', () => {
    const b = readFileSync(join(root, 'components/BeatBoard.jsx'), 'utf8');
    const css = readFileSync(join(root, 'components/BeatBoard.css'), 'utf8');
    assert.match(b, /label=\{<><Film size=\{13\} strokeWidth=\{1\.75\} aria-hidden \/>Import Scenes<\/>\}/);
    assert.match(b, /className="btn btn-outline board-import"/);
    assert.match(css, /\.board-import svg \{ flex: none; color: var\(--muted\); \}/);
    assert.doesNotMatch(css, /\.board-import[^{]*\{[^}]*#f59e0b/, 'no amber');
    assert.ok(!b.includes('Populate from Script'), 'the old label is gone');
  });
  const board = readFileSync(join(root, 'components/BeatBoard.jsx'), 'utf8');
  const modal = readFileSync(join(root, 'components/SceneRangeModal.jsx'), 'utf8');
  const menu = board.slice(board.indexOf('const populateItems = ['), board.indexOf('];', board.indexOf('const populateItems = [')));
  it('offers "Auto-Distribute…" with the percentages and page ranges underneath, and "Manually Assign…"', () => {
    assert.match(menu, /label: 'Auto-Distribute…', sub: `\$\{formatPercentTargets\(actMode\)\} \| \$\{targets\}`/);
    assert.match(menu, /label: 'Manually Assign…', sub: 'Type the scene numbers for each act'/);
    assert.match(board, /const targets = formatPageTargets\(actMode, pageCount\);/);
    assert.ok(!/Auto-Distribute by Page Targets|Assign by Scene Ranges|Manual Scene Ranges/.test(board + modal));
    assert.match(modal, /<h2 id="sr-title">Manually Assign Scenes<\/h2>/);
  });
  it('the pacing badge shows ↑ when an act runs long and ↓ when it runs short', () => {
    assert.match(board, /pace\.status === 'long' && <ArrowUp className="pace-arrow"/);
    assert.match(board, /pace\.status === 'short' && <ArrowDown className="pace-arrow"/);
    assert.ok(!board.includes('pace-dot'));
  });
  it('menus can show a second line under an item', () => {
    const m = readFileSync(join(root, 'components/Menu.jsx'), 'utf8');
    assert.match(m, /<small className="menu-sub">\{it\.sub\}<\/small>/);
  });
});

describe('Character bio labels', () => {
  it('Bios read "Age / Timeline", "Physical Description", "Supporting" and "Minor / Cameo" — no older wording left on screen', async () => {
    const { CHARACTER_FIELDS, PRIMARY_ROLES, SECONDARY_ROLES } = await import('../src/lib/bible.js');
    const labels = CHARACTER_FIELDS.map((f) => f.label);
    assert.ok(labels.includes('Age / Timeline'));
    assert.ok(labels.includes('Physical Description'));
    assert.ok(PRIMARY_ROLES.some((r) => r.label === 'Minor / Cameo'));
    assert.ok(PRIMARY_ROLES.some((r) => r.label === 'Supporting'));
    assert.ok(SECONDARY_ROLES.some((r) => r.label === 'Catalyst'));
    for (const f of [...uiSources, join(root, 'lib', 'bible.js'), join(root, 'lib', 'structureDictionary.js')]) {
      const src = readFileSync(f, 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
      assert.ok(!/Timeline ages|'Minor Character \/ Cameo'|Catalyst \/ Instigator|'Supporting Character'/.test(src), f);
    }
  });
});

describe('User Guide: menu and modal', () => {
  it('"User Guide" (F1) sits above "Send Feedback…", which sits directly above "About DraftLine" in ⋮', async () => {
    const { moreMenuItems } = await import('../src/lib/toolbar.js');
    const items = moreMenuItems({ bibleOnBar: true, charactersOnBar: true, onGuide() {}, onFeedback() {}, onAbout() {} }).filter((i) => i.label);
    const at = items.findIndex((i) => i.label === 'User Guide');
    assert.equal(items[at].hint, 'F1');
    assert.equal(items[at + 1].label, 'Send Feedback…');
    assert.equal(items[at + 2].label, 'About DraftLine');
    assert.match(SHORTCUTS.F1, /^User Guide/);
  });
  it('the menu, F1 and Shift+? (when not typing) open it; it loads on first use', () => {
    const app = readFileSync(join(root, 'App.jsx'), 'utf8');
    assert.match(app, /onGuide: \(\) => setGuideOpen\(true\),/);
    assert.match(app, /e\.key === 'F1' \|\| \(e\.key === '\?' && e\.shiftKey && !mod && !e\.altKey && !typing\)/);
    assert.match(app, /const UserGuideModal = lazy\(\(\) => import\('\.\/components\/UserGuideModal\.jsx'\)\);/);
    assert.match(app, /\{guideOpen && \(\s*<Suspense fallback=\{null\}>\s*<UserGuideModal onClose=\{\(\) => setGuideOpen\(false\)\} \/>/);
  });
  it('the modal: rendered from the Markdown file, with search, expand and Print / Save PDF', () => {
    const ui = readFileSync(join(root, 'components', 'UserGuideModal.jsx'), 'utf8');
    assert.match(ui, /import userGuideMarkdown from '\.\.\/content\/userGuide\.md\?raw';/);
    assert.match(ui, /const GUIDE = parseGuide\(fillGuide\(userGuideMarkdown, GUIDE_VALUES, \{ shortcuts: SHORTCUTS \}\)\.text\);/);
    assert.match(ui, /className=\{`hm-modal ug-modal/, 'styled like the other help dialogs');
    assert.match(ui, /aria-label="Search the User Guide"/);
    assert.match(ui, /searchGuide\(GUIDE, query\)/);
    assert.match(ui, /<ExpandToggle expanded=\{expanded\}/);
    assert.match(ui, />\s*Print \/ Save PDF\s*</);
    assert.match(ui, /const html = guideHtml\(GUIDE, \{ version: pkg\.version, title: PRINT_TITLE \}\);/, 'prints the guide alone, not the script');
    assert.ok(!/dangerouslySetInnerHTML/.test(ui), 'rendered as React elements, never raw HTML');
  });
});

