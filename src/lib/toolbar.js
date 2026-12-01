// Toolbar helpers: what the ⋮ (More) menu holds, and whether a toolbar button is really on screen.

/**
 * Is `el` actually showing on the toolbar? It isn't when a breakpoint hides it
 * (display: none) or when a narrow, sideways-scrolling bar has it out of view.
 */
export function isOnBar(el, bar) {
  if (!el || !bar || el.offsetParent === null) return false;
  const r = el.getBoundingClientRect();
  const b = bar.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  return r.left >= b.left - 1 && r.right <= b.right + 1;
}

/**
 * The ⋮ menu, top to bottom: View Snapshots · Margin Notes · Format Doctor · Reports — Table Read… · Co-Write…
 * (Write only: planned-feature previews) — Keyboard Shortcuts —
 * Settings… · User Guide · Send Feedback… · About DraftLine (Sample… is in File ▾), plus Scenes, Focus, Story Bible and/or Characters first (toolbar order), but only while
 * the toolbar can't show them itself (narrow windows). Snapshots and Notes show their counts.
 * On a touch screen (`touch`) Keyboard Shortcuts is left out: there's no keyboard to use them with.
 */
export function moreMenuItems({
  bibleOnBar, charactersOnBar, onBible, onCharacters, onSnapshots, snapshotCount = 0, onNotes, noteCount = 0,
  onShortcuts, onAbout, onSettings, focusOnBar = true, onFocus, onGuide, onFormatDoctor, issueCount = 0, planTools = null, onReports = null, onRenumberCast = null, onTableRead = null, onCoWrite = null,
  onFeedback = null, history = null, writeViews = null, scenesOnBar = true, onScenes = null, touch = false,
}) {
  const panels = [
    !scenesOnBar && onScenes && { label: 'Scenes', hint: 'Alt+S', onSelect: onScenes },
    !focusOnBar && onFocus && { label: 'Focus', hint: 'Esc exits', onSelect: onFocus },
    !bibleOnBar && { label: 'Story Bible', hint: 'Alt+I', onSelect: onBible },
    !charactersOnBar && { label: 'Characters', hint: 'Alt+C', onSelect: onCharacters },
    // Write: Page / Split / Board, when a narrow bar has tucked the view switch away (as Plan's views)
    ...(writeViews && !writeViews.onBar ? writeViews.views.map((v) => ({ label: v.label, hint: v.on ? 'Showing' : '', onSelect: v.onSelect })) : []),
    // Plan: its header tools, when a narrow bar has tucked them away
    ...(planTools && !planTools.viewsOnBar ? planTools.views.map((v) => ({ label: v.label, hint: v.on ? 'Showing' : '', onSelect: v.onSelect })) : []),
    planTools?.hasScenes && !planTools.foldOnBar && { label: planTools.foldLabel, onSelect: planTools.onFold },
  ].filter(Boolean);
  return [
    ...(history ? [
      { label: 'Undo', hint: 'Ctrl+Z', disabled: !history.canUndo, onSelect: history.undo },
      { label: 'Redo', hint: 'Ctrl+Shift+Z', disabled: !history.canRedo, onSelect: history.redo },
      { divider: true },
    ] : []),
    ...(panels.length ? [...panels, { divider: true }] : []),
    { label: 'View Snapshots', hint: String(snapshotCount), onSelect: onSnapshots },
    { label: 'Margin Notes', hint: String(noteCount), onSelect: onNotes },
    // Format Doctor's status-bar stepper only shows while it has findings; this opens it any time.
    ...(onFormatDoctor ? [{ label: 'Format Doctor', hint: issueCount ? String(issueCount) : 'Clean', onSelect: onFormatDoctor }] : []),
    // Reports (shown in Plan as "Plan · Reports"): the same item in Write and in Plan.
    ...(onReports ? [{ label: 'Reports', hint: 'Plan', onSelect: onReports }] : []),
    // Plan → Stripboard, once a shooting day has fixed the cast numbers: a project-wide change, asked first.
    ...(onRenumberCast ? [{ label: 'Renumber Cast…', onSelect: onRenumberCast }] : []),
    { divider: true },
    // Planned features (lib/plannedFeatures.js): each opens a short preview; Write only for now.
    ...(onTableRead || onCoWrite ? [
      ...(onTableRead ? [{ label: 'Table Read…', onSelect: onTableRead }] : []),
      ...(onCoWrite ? [{ label: 'Co-Write…', onSelect: onCoWrite }] : []),
      { divider: true },
    ] : []),
    ...(touch ? [] : [{ label: 'Keyboard Shortcuts', hint: 'Ctrl+/', onSelect: onShortcuts }, { divider: true }]),
    // Settings: global configuration, just above Help and About (Appearance, Storage & Backup, Drafting).
    ...(onSettings ? [{ label: 'Settings…', hint: 'Ctrl+,', onSelect: onSettings }] : []),
    ...(onGuide ? [{ label: 'User Guide', hint: 'F1', onSelect: onGuide }] : []),
    // Directly above About: the feedback form (components/FeedbackModal.jsx).
    ...(onFeedback ? [{ label: 'Send Feedback…', onSelect: onFeedback }] : []),
    // Ad-cookie choice (the banner in index.html): only where the Google tag loaded, so never on admin devices.
    { label: 'About DraftLine', onSelect: onAbout },
  ];
}

/**
 * The header's one "File ▾" menu: Script · Export Script · Export Planning & Production · Backup. Labels
 * name what each export writes and `ext` its file type (.fountain, .pdf…); hints are shortcuts. (The Scene Board's Export Outline offers the
 * same three outlines. Exports live here only: workspace toolbars keep working actions.)
 */
export function fileMenuItems({
  onNew, onOpen, onImport, onSample, onTitlePage, onPrint, onCompiledPdf, onBible, onFountain, onFdx, onBreakdownCsv, onBudgetPdf, onBudgetCsv, budgetUnavailable = null, onOutlineCsv, onOutlineMd,
  onOutlineFountain, onBackup, onShare, onSnapshots, onCompareWith, onBringIn, snapshotCount = 0, hasScenes = true, onProjects,
}) {
  return [
    // Projects… first: the same panel as the ▾ beside the title (Alt+P).
    ...(onProjects ? [
      { label: 'Projects…', hint: 'Alt+P', onSelect: onProjects, title: 'All your scripts, and where they’re saved' },
      { divider: true },
    ] : []),
    { heading: 'Script' },
    { label: 'New…', hint: 'Ctrl+Alt+N', onSelect: onNew, title: 'Start a new script (your others stay in Projects)' },
    { label: 'Open…', hint: 'Ctrl+O', onSelect: onOpen, title: 'Open a .fountain, .fdx, .docx, .txt or .draftline file' },
    { label: 'Import…', hint: 'Word · Docs · PDF', onSelect: onImport, title: 'Load a script from Word (.docx), Final Draft, Fountain or plain text, or paste one from Google Docs or a PDF' },
    { label: 'Sample…', hint: 'The Last Ferry', onSelect: onSample, title: 'Add the sample script to your Projects (your scripts stay as they are)' },
    { label: 'Edit Title…', onSelect: onTitlePage, title: 'Title page: title, credit, author, draft and contact' },
    { divider: true },
    { heading: 'Export Script' },
    ...(onCompiledPdf ? [{ label: 'PDF', ext: '.pdf', onSelect: onCompiledPdf, title: 'A ready-made PDF, built in DraftLine with Courier Prime embedded: the same file on every computer (asks about scene numbers first)' }] : []),
    { label: 'Final Draft', ext: '.fdx', onSelect: onFdx, title: 'For Final Draft users and productions' },
    { label: 'Fountain', ext: '.fountain', onSelect: onFountain, title: 'Plain-text screenplay for Highland, Slugline, Fade In…' },
    { label: 'Print Script…', hint: 'Ctrl+P', onSelect: onPrint, title: 'Print, or save as PDF from the print dialog — exactly the pages on screen' },
    { divider: true },
    { heading: 'Export Planning & Production' },
    { label: 'Story Bible', ext: '.pdf', onSelect: onBible, title: 'Story DNA, Notes and Character Bios as a dossier' },
    ...(onBreakdownCsv ? [{
      label: 'Scene Breakdown', ext: '.csv', onSelect: onBreakdownCsv, disabled: !hasScenes,
      title: hasScenes ? 'Every scene’s breakdown as a spreadsheet (.csv), one row per scene' : 'No scenes yet: scene headings (INT. / EXT. …) make the breakdown',
    }] : []),
    // The Budget (lib/budgetExport.js): a report to print or save as PDF, and a spreadsheet. budgetUnavailable
    // is the reason there's nothing to export (a newer DraftLine's budget, or nothing to budget yet).
    ...(onBudgetPdf ? [{
      label: 'Budget Report', ext: '.pdf', onSelect: onBudgetPdf, disabled: !!budgetUnavailable,
      title: budgetUnavailable || 'A budget report to print or save as PDF: a summary, or every item in detail',
    }] : []),
    ...(onBudgetCsv ? [{
      label: 'Budget Spreadsheet', ext: '.csv', onSelect: onBudgetCsv, disabled: !!budgetUnavailable,
      title: budgetUnavailable || 'Every budget item as a spreadsheet (.csv), with its method, quantities, rate and amount',
    }] : []),
    { label: 'Spreadsheet Outline', ext: '.csv', onSelect: onOutlineCsv, title: 'One row per Scene Board card' },
    { label: 'Markdown Outline', ext: '.md', onSelect: onOutlineMd, title: 'The Scene Board as a Markdown outline' },
    { label: 'Fountain Outline', ext: '.fountain', onSelect: onOutlineFountain, title: 'The Scene Board as Fountain sections and synopses' },
    { divider: true },
    { heading: 'Backup & Sharing' },
    { label: 'Backup Project', ext: '.draftline', onSelect: onBackup },
    { label: 'Share a Copy…', ext: '.draftline', onSelect: onShare, title: 'An editable copy for a reader or co-writer: you choose what goes in' },
    { label: 'View Snapshots', hint: String(snapshotCount), onSelect: onSnapshots },
    ...(onCompareWith ? [{ label: 'Compare with…', onSelect: onCompareWith, title: 'See how this script differs from another script, a snapshot or a .draftline file. Read-only: nothing is changed or added to your library' }] : []),
    ...(onBringIn ? [{ label: 'Bring in Notes…', onSelect: onBringIn, title: 'Add a reviewer’s margin notes from a returned copy. You choose which; your script and your own notes are never changed' }] : []),
  ];
}
