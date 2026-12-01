import {
  Suspense, lazy, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
} from 'react';
import { flushSync } from 'react-dom';
import Editor from './components/Editor.jsx';
import ElementBar from './components/ElementBar.jsx';
import CharactersDrawer from './components/CharactersDrawer.jsx';
import Navigator from './components/Navigator.jsx';
import { actLabelFor, sceneActs } from './lib/sceneActs.js';
import TitlePageModal from './components/TitlePageModal.jsx';
import ExportPdfModal from './components/ExportPdfModal.jsx';
import Select from './components/Select.jsx';
import HintCard from './components/HintCard.jsx';
import {
  FEEDBACK_HINT, HINTS, HINT_IDS, HINT_ONBOARD_SETTLE_MS, HINT_SESSION_KEY, hintCalm, hintIdle, hintSettle, hintTarget, markHint, onboardHints, pickHint,
  resetHints,
} from './lib/hints.js';
import { projectUntouched, scriptIsBlank } from './lib/blankScript.js';
import {
  countWritingSession, feedbackPause, feedbackPromptFinished, feedbackWanted, finishFeedbackPrompt, noteSittingActivity, seedReturningWriter,
  sessionCounted, writingSessions,
} from './lib/feedbackPrompt.js';
import { takeFeedbackLink } from './lib/feedback.js';
import ExportFdxModal from './components/ExportFdxModal.jsx';
import ShareCopyModal from './components/ShareCopyModal.jsx';
import { serializeSharedCopy, shareCounts } from './lib/shareCopy.js';
import DeleteProjectModal from './components/DeleteProjectModal.jsx';
import DialogueStepper from './components/DialogueStepper.jsx';
import { CalendarPlus, Calculator, ChartColumn, Clapperboard, Columns2, FileCheck2, FileText, Flame, LayoutList, Moon, PenLine, Plus, Rows3, Scissors, SquareKanban } from 'lucide-react';
import {
  addNeed, applySlice, attachScene, changedParts, deleteElement, extendCastNumbers, freezeCastNumbers, mergeElements, reclassifyElement,
  partsChanged, removeNeed, renameCast, renameCastNumber, renameClashes, renameElement, scenesNeeding, separateNeed, setNeed,
  setSceneEntry, setSceneNotes, sliceOf, undoAttach, unattachedScenes,
} from './lib/productionData.js';
import {
  addDay, fillDates, forgetMissing, loadStripView, moveDay, moveScene, removeDay, saveStripView, scheduleIsReadable, setDayDate,
  setDayNote, setPagesTarget,
} from './lib/schedule.js';
import { csvOutlineFileName, outlineCsv } from './lib/exportCsvOutline.js';
import FormatStepper from './components/FormatStepper.jsx';
import { applyFixes, auditScript, canFix, canFixAll } from './lib/formatDoctor.js';
import TitlePageSheet from './components/TitlePageSheet.jsx';
import PrintView from './components/PrintView.jsx';
import Menu from './components/Menu.jsx';
import { useHistory } from './hooks/useHistory.js';
// The User Guide (and its text) loads the first time it's opened; the service worker caches it for offline use.
const UserGuideModal = lazy(() => import('./components/UserGuideModal.jsx'));
const ExportBibleModal = lazy(() => import('./components/ExportBibleModal.jsx'));
const ExportBudgetModal = lazy(() => import('./components/ExportBudgetModal.jsx'));
const SnapshotCompare = lazy(() => import('./components/SnapshotCompare.jsx'));
const CompareWithModal = lazy(() => import('./components/CompareWithModal.jsx'));
const ImportNotesModal = lazy(() => import('./components/ImportNotesModal.jsx'));
// The Scene Board (Board / Split views) loads the first time it's shown.
const BeatBoard = lazy(() => import('./components/BeatBoard.jsx'));
// The Plan workspace (Breakdowns · Stripboard) loads the first time you switch to it.
const PlanningWorkspace = lazy(() => import('./components/planning/PlanningWorkspace.jsx'));
// So do the occasional dialogs — About / Shortcuts, Import, Format Doctor, Rename — keeping the app's first load small.
const HelpModal = lazy(() => import('./components/HelpModal.jsx'));
const SettingsModal = lazy(() => import('./components/SettingsModal.jsx'));
const FeedbackModal = lazy(() => import('./components/FeedbackModal.jsx'));
const ImportModal = lazy(() => import('./components/ImportModal.jsx'));
const FormatDoctorModal = lazy(() => import('./components/FormatDoctorModal.jsx'));
const RenameCharacterModal = lazy(() => import('./components/RenameCharacterModal.jsx'));
import LockBadge from './components/LockBadge.jsx';
import { LOCK_COMBO, isLockShortcut } from './lib/lock.js';
import ProjectsDrawer from './components/ProjectsDrawer.jsx';
import ProjectBibleDrawer from './components/ProjectBibleDrawer.jsx';
import NotesDrawer from './components/NotesDrawer.jsx';
import CueBioCard from './components/CueBioCard.jsx';
import { RestorePrompt, SnapshotPrompt, SnapshotsDrawer } from './components/Snapshots.jsx';
import { addRevision, changedSince, createRevision, getRevision, partsOf, removeRevision } from './lib/revisions.js';
import { applyImport, feedbackCounts, removeReview, reopenReview, resolveReview } from './lib/reviewFeedback.js';
import { waitingUnder } from './lib/selectiveRestore.js';
import { adjacentNote, endNoteSession, hasNote, noteCounts, reopenNote, resolveNote, restoreNoteVersion, setNoteText, startNote } from './lib/editorialNotes.js';
import { readSignature, saveSignature } from './lib/noteSignature.js';
import { cleanReceived, sortForCompare } from './lib/relatedScripts.js';
import { renameCharacter, revertRename } from './lib/renameCharacter.js';
import {
  moveCardStep, placeCardForMovedScene, relinkSceneCards, renumberSceneCards, sceneNumbersOf,
} from './lib/sceneSync.js';
import {
  copyBreakdown, freshCopy, insertScene, moveSceneAfter, removeScene, sceneBlocks,
} from './lib/sceneOps.js';
import { sceneMenuItems } from './lib/sceneMenu.js';
import { dialogueFilter, dialogueKeyAction, dialogueStops } from './lib/dialogueFilter.js';
import { canvasThemeInfo, nextCanvasTheme, readCanvasTheme, writeCanvasTheme } from './lib/canvasTheme.js';
import { applyTheme, followSystemTheme, readSettings, writeSettings } from './lib/userSettings.js';
import { mergeDictionary } from './lib/structureDictionary.js';
import { characterTabFromPrefs, closeDock, openDock, startingPanels, toggleDock } from './lib/dock.js';
import { ACT_STRUCTURES, DEFAULT_ACT_STRUCTURE, DEFAULT_BIBLE_TAB, convertNotesActs, defaultStoryNotes, realignActs } from './lib/bible.js';
import {
  DICTIONARY_KEY, EMPTY_META, bootLibrary, clearJournal, isNewerProject, projects, revisionOf, revisionToDoc, toDoc, toRecord, writeJournal,
} from './lib/projectStorage.js';
import { createTabSync, holdTabLock, newTabId, openTabs } from './lib/tabSync.js';
import { MIN_CHANGE_CHARS, TRASH_DAYS, createLocalSnapshots, scriptChange } from './lib/localSnapshots.js';
import { CATEGORIES } from './lib/elements.js';
import {
  BACKUP_ACCEPT, BACKUP_MIME, NOT_A_BACKUP, backupFileName, isBackupFile, isOtherJson, looksLikeBackup, mergeBackupDictionary, parseBackup, serializeBackup,
} from './lib/backup.js';
import pkg from '../package.json';
import { STYLES, STYLE_INFO, reconcileMarks } from './lib/formatting.js';
import {
  ELEMENT_META,
  analyzeScript,
  buildItems,
  flowHints,
  formatEighths,
  linesToEighths,
  makeBlock,
  paginate,
} from './lib/screenplay.js';
import { DUAL_SHORTCUT, ELEMENT_MENU } from './lib/shortcuts.js';
import { fileMenuItems, isOnBar, moreMenuItems } from './lib/toolbar.js';
import PlannedFeatureModal from './components/PlannedFeatureModal.jsx';
import RenumberCastModal from './components/planning/RenumberCastModal.jsx';
import SyncConflictModal from './components/SyncConflictModal.jsx';
import { PLAN_PLANNED_TABS, SHOOT_TAB } from './lib/plannedFeatures.js';
import { budgetReadable } from './lib/budget.js';
import { UNAVAILABLE as BUDGET_UNAVAILABLE, anythingToBudget, budgetCsv, budgetCsvFileName, budgetForExport } from './lib/budgetExport.js';
import { newProjectMeta, rememberAuthorDefaults } from './lib/authorDefaults.js';
import { parseFountain, toFountain } from './lib/fountain.js';
import { parseFDX, toFDX } from './lib/fdx.js';
import { beatsToFountain, beatsToMarkdown, moveBeat, sampleBeats } from './lib/beats.js';
import { populateBiosFromIntros } from './lib/characterIntros.js';
import { SAMPLE_EARLIER_LABEL, SAMPLE_SCRIPT, SAMPLE_STORY_NOTES, sampleEarlierDraft } from './lib/sampleScript.js';
import { pageTitle } from './lib/pageTitle.js';
import { effectiveZoomFor } from './lib/zoom.js';
import { actionDensity, riskLocations, stepRisk } from './lib/pacing.js';
import DensityStepper from './components/DensityStepper.jsx';
import { DoctorSupportFooter, ExportToast } from './components/SupportCallouts.js';
import FindBar from './components/FindBar.jsx';
import TableRead from './components/TableRead.jsx';
import { renameVoice } from './lib/tableReadPrefs.js';
import FindStepper from './components/FindStepper.jsx';
import { findMatches, hitsById, nearestMatch, replaceMatches } from './lib/findReplace.js';
import { EXPORT_TIP, FORMAT_DOCTOR_TIP, claimTip, muteTip } from './lib/supportTips.js';
import BrandMenu from './components/BrandMenu.jsx';
import { MILESTONES, MILESTONE_TOAST_MS, finishedSentence, milestonesReached } from './lib/milestones.js';
import BackupToast from './components/BackupToast.jsx';
import { watchStatusFit } from './lib/statusFit.js';
import PlanFilter from './components/planning/PlanFilter.jsx';
import { initialPlanFold } from './lib/planFold.js';
import { EMPTY_PLAN_FILTER } from './lib/planFilter.js';
import {
  BACKUP_TOAST_DISMISSED_KEY, BACKUP_TOAST_EARLY_KEY, BACKUP_TOAST_SESSION_KEY, BACKUP_TOAST_SETTLE_MS, backupToastCopy, browserFamily, readFlag, readLastBackups, recordBackup,
  shouldShowBackupToast, writeFlag,
} from './lib/backupToast.js';
import { requestPersistence } from './lib/storagePersist.js';
import {
  FULL_WIDTH_PANELS_QUERY, PHONE_QUERY, TOUCH_QUERY, exclusivePanels, mediaMatches, showElementBar, viewOnPhone, writeViewsFor,
} from './lib/mobile.js';

/** ⌘ instead of Ctrl in the Scenes menu's shortcut hints. */
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

// Which browser this is, for the backup tip's wording and the protected-storage request (lib/backupToast.js).
const BROWSER_FAMILY = browserFamily(globalThis.navigator?.userAgent || '', { maxTouchPoints: globalThis.navigator?.maxTouchPoints || 0 });
const RUNNING_STANDALONE = !!(globalThis.navigator?.standalone || globalThis.matchMedia?.('(display-mode: standalone)').matches);

/** Does a media query match? Re-renders when it changes (rotating a phone, resizing a window). lib/mobile.js has the queries. */
function useMediaQuery(query) {
  const subscribe = useCallback((onChange) => {
    const m = globalThis.matchMedia?.(query);
    m?.addEventListener?.('change', onChange);
    return () => m?.removeEventListener?.('change', onChange);
  }, [query]);
  return useSyncExternalStore(subscribe, () => mediaMatches(query), () => false);
}
import { unsupportedMessage as pdfUnsupportedMessage } from './lib/pdf/glyphs.js';
import { createNoirAudio } from './lib/noirAudio.js';
import { NOIR_CLASS, NOIR_COMBO, noirGenrePicked, noirKeyAction } from './lib/noir.js';
import {
  AUTO_SNAPSHOT_INTERVAL_MS, TRASH_DIR, createFolderSync, folderOnlyFallback, mergeProjectLists, saveProjectEverywhere, storageStatus,
} from './lib/folderSync.js';
import './App.css';

// Scripts live in IndexedDB (lib/projectStorage.js); localStorage keeps only UI prefs.
const PREFS_KEY = 'draftline:prefs:v1';
const SAVE_DEBOUNCE_MS = 500;

// Folder sync (lib/folderSync.js): an optional linked folder — Google Drive or any local folder —
// that gets a .draftline copy of each script after every browser save. Its settings (the folder
// handle, Browser vs Synced Folder) live in the library's IndexedDB settings store.
// Without a Linked Folder: automatic and safety snapshots, and recently deleted scripts, kept in this browser.
const localSnaps = createLocalSnapshots(projects);
const folderSync = createFolderSync({ settings: { get: (k) => projects.getSetting(k), set: (k, v) => projects.setSetting(k, v) } });
// A folder write goes ahead only for the browser's current version of its script: an older save from
// any tab, finishing late, never replaces a newer file (folderSync writeProjectNow).
folderSync.setCurrentCheck(async (record) => revisionOf(await projects.getProject(record.id)) === revisionOf(record));

// This tab (or window), among others on the same computer (lib/tabSync.js): its id names its crash
// journal, and the lock it holds while open tells a new tab that journal isn't from a closed tab.
const TAB_ID = newTabId();
holdTabLock(TAB_ID);

/**
 * The browser's copy of project `id`, brought in from the synced folder when the script is only there
 * (an "In folder" card). null when it's in neither: its file was deleted or moved outside DraftLine.
 */
async function localCopy(id) {
  const rec = await projects.getProject(id);
  if (rec) return rec;
  const there = await folderSync.readProject(id).catch(() => null);
  if (!there) return null;
  folderSync.adopt(there.id, there.updatedAt); // in step with the folder's copy from here
  return projects.importRecord(there);
}
/** Each milestone toast's icon (in the accent, like the tips' lightbulb): gasoline, the small hours, the film, the producer's cuts. */
const MILESTONE_ICONS = { words500: Flame, lateNight: Moon, page90: Clapperboard, page120: Scissors };
/** A project saved by a newer DraftLine, opened read-only (projectStorage isNewerProject). */
const NEWER_PROJECT_MESSAGE = 'This script was saved by a newer version of DraftLine, so it’s open read-only and won’t be saved here. Reload or update DraftLine to edit it. You can still read, print and export it.';
const ZOOM_STEPS = [0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
/** The top-level switch: writing the script, or planning its production (derived from the script). */
const WORKSPACES = [
  { id: 'write', label: 'Write', title: 'The script, Scene Board and Story Bible', Icon: PenLine },
  { id: 'plan', label: 'Plan', title: 'Production planning: breakdowns and stripboard, from the script', Icon: Clapperboard },
];
const PLAN_VIEWS = [
  { id: 'breakdowns', label: 'Breakdowns', title: 'Every scene’s cast, setting, length and the props, wardrobe, vehicles, effects and extras it needs', Icon: LayoutList },
  { id: 'stripboard', label: 'Stripboard', title: 'One colour-coded strip per scene, in script order, and your shooting schedule', Icon: Rows3 },
  { id: 'budget', label: 'Budget', title: 'What the production could cost: every element, the cast and filming locations, priced from your breakdowns and schedule', Icon: Calculator },
  { id: 'reports', label: 'Reports', title: 'Scenes, characters, locations and the script in numbers — each as a .csv too', Icon: ChartColumn },
];
/** Plan's own tabs: Breakdowns | Stripboard | Budget (Reports opens from ⋮ → Reports, in Write and Plan alike). */
const PLAN_TABS = PLAN_VIEWS.filter((v) => v.id !== 'reports');
/** After them, planned tabs that open a preview (lib/plannedFeatures.js): none now that the Budget is
 *  built (Stage 2, Phase 3B). (Scheduling lives in the Stripboard: + Shooting Day, then Script | Schedule.) */
const PLAN_PLANNED_ICONS = {};
const VIEWS = [
  { id: 'page', label: 'Page', title: 'Script only', Icon: FileText },
  { id: 'split', label: 'Split', title: 'Script + Scene Board side by side', Icon: Columns2 },
  { id: 'board', label: 'Board', title: 'Scene Board only', Icon: SquareKanban },
];

/** Every new script starts as a first draft (Title Page → Draft Version; the writer can change it). */
const NEW_DRAFT_VERSION = 'First Draft';

/** The sample's Story Bible: the standard sections, with its logline, tone and synopsis filled in. */
function sampleStoryNotes() {
  const d = defaultStoryNotes();
  const body = Object.fromEntries(SAMPLE_STORY_NOTES.sections.map((x) => [x.title, x.body]));
  return {
    ...d,
    sections: d.sections.map((x) => ({ ...x, body: body[x.title] ?? x.body })),
    synopsis: { ...d.synopsis, ...SAMPLE_STORY_NOTES.synopsis },
  };
}

/** The Last Ferry, as File ▾ → Sample… (or the sample hint) opens it: script, cards, Bible, one snapshot. */
function sampleDoc(now = Date.now()) {
  const meta = { ...EMPTY_META, ...SAMPLE_SCRIPT.meta };
  const toBlocks = (list) => list.map(([type, text, extra]) => makeBlock(type, text, extra));
  const beats = sampleBeats();
  const storyNotes = sampleStoryNotes();
  const earlier = { meta, blocks: toBlocks(sampleEarlierDraft()), beats, storyNotes };
  return {
    meta,
    blocks: toBlocks(SAMPLE_SCRIPT.blocks),
    beats,
    storyNotes,
    revisions: [createRevision(earlier, { label: SAMPLE_EARLIER_LABEL, now: now - 3 * 24 * 60 * 60 * 1000 })],
  };
}

/** A new, empty script: what File → New makes, and what a first visit opens on. */
function blankDoc(title = 'Untitled') {
  return { meta: { ...EMPTY_META, ...newProjectMeta({ title, draftVersion: NEW_DRAFT_VERSION }) }, blocks: [makeBlock('scene')], beats: [] };
}

/** localStorage, or null where it's blocked (only prefs and the crash journal use it). */
const LOCAL = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

/** sessionStorage, or null where it's blocked (the feedback card's session count). */
const SESSION = (() => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
})();

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function slugify(s) {
  return (s || 'untitled').trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-').toLowerCase() || 'untitled';
}

function download(filename, content, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Narrower than this, the header's author field hides rather than showing a sliver. */
const AUTHOR_MIN_WIDTH = 90;

function timeLabel(ts) {
  return ts ? new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
}

/** Carries dual dialogue, margin notes and inline formatting over from a parsed element. */
function blockExtras(b) {
  const extra = {};
  if (b.dual) extra.dual = true;
  if (b.note != null && b.note !== '') extra.note = b.note;
  if (b.marks) extra.marks = b.marks;
  return Object.keys(extra).length ? extra : null;
}

// ---- Boot: open the project library before the editor mounts ----
let bootPromise = null;
/** Once per page load (StrictMode runs effects twice; migration must not). */
function bootOnce() {
  bootPromise ??= openTabs()
    .then((live) => bootLibrary({ store: projects, storage: LOCAL, makeFirstDoc: () => blankDoc(), liveTabs: live || new Set() }))
    .then((b) => {
      projects.track(b.project); // this tab's version of the script it opens with
      return b;
    });
  return bootPromise;
}

export default function App() {
  const [boot, setBoot] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let live = true;
    bootOnce().then((b) => live && setBoot(b), (e) => live && setError(e));
    return () => {
      live = false;
    };
  }, []);
  if (error) {
    return <div className="boot-screen" role="alert">DraftLine couldn’t open your scripts: {error.message}</div>;
  }
  if (!boot) return <div className="boot-screen" aria-busy="true">Opening your scripts…</div>;
  return <Workspace boot={boot} />;
}

function bootMessage(boot) {
  if (!boot.persistent) return 'This browser is blocking storage — nothing will be kept. Use Export to save files.';
  if (boot.recovered) return 'Recovered changes from your last session';
  if (boot.preserved) return 'Unsaved changes from a closed tab were kept as a snapshot (⋮ → View Snapshots)';
  if (boot.migrated) return 'Your script is now in Projects — open the library from its title';
  return null;
}

/** The editor workspace for one project at a time; switching projects swaps its document. */
function Workspace({ boot }) {
  const [initialDoc] = useState(() => {
    const d = toDoc(boot.project);
    const bl = d.blocks.length ? d.blocks : [makeBlock('scene')];
    return { ...d, blocks: bl, beats: relinkSceneCards(d.beats, bl) };
  });
  const [initialPrefs] = useState(() => readJSON(PREFS_KEY) || {});
  const [projectId, setProjectId] = useState(boot.project.id);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [meta, setMeta] = useState(initialDoc.meta);
  const { present: blocks, set, undo, redo, reset, canUndo, canRedo } = useHistory(initialDoc.blocks, reconcileMarks);
  const [beats, setBeats] = useState(initialDoc.beats);
  // Scene cards follow their headings through every edit: a heading rebuilt as a new element (merged
  // into the line above and split off again, cut and pasted…) has a new id, and its card would show
  // "Scene removed" until the next reload. Nothing stale: the same array, no re-render.
  useEffect(() => {
    setBeats((cur) => relinkSceneCards(cur, blocks));
  }, [blocks]);
  const [characters, setCharacters] = useState(initialDoc.characters); // Story Bible
  const castNames = useMemo(() => (characters || []).map((c) => c.name).filter(Boolean), [characters]);
  const [storyNotes, setStoryNotes] = useState(initialDoc.storyNotes);
  const [storyDna, setStoryDna] = useState(initialDoc.storyDna);
  // Plan workspace: per-scene asset lists (lib/productionEngine.js), saved with the project.
  const [production, setProduction] = useState(initialDoc.production); // toDoc normalized it
  // Project Lock (Projects → padlock) on the open script: saved on its record by setProjectLock, read here
  // to guard imports and snapshot restores. Not the Viewing mode (isLocked: this session's editing).
  const [projectLocked, setProjectLocked] = useState(initialDoc.isLocked === true);
  const [revisions, setRevisions] = useState(initialDoc.revisions); // Snapshots (lib/revisions.js)
  const [snapshotPrompt, setSnapshotPrompt] = useState(false);
  const [restoreId, setRestoreId] = useState(null); // the snapshot waiting on "Restore?"
  const [compareId, setCompareId] = useState(null); // the snapshot open in Compare (read-only)
  const [compareWithOpen, setCompareWithOpen] = useState(false); // File → Compare with… (the chooser)
  const [bringInOpen, setBringInOpen] = useState(false); // File → Bring in Notes… (the chooser for a returned copy)
  const [bringInFile, setBringInFile] = useState(null); // the returned copy being reviewed: { title, script } (read in memory, never stored)
  const [compareOther, setCompareOther] = useState(null); // another script or file open in Compare: { title, kind, script, fileName? } (read-only, never stored)
  const [noteId, setNoteId] = useState(null); // the element whose margin note the Notes drawer shows
  const noteSession = useRef(null); // { id, start } — the note's text when this editing stretch began
  const [noteSig, setNoteSig] = useState(readSignature); // optional name on notes I write (this device only)
  const [dictOverrides, setDictOverrides] = useState(boot.dictionary || {}); // Glossary wording (all projects)
  // Folder sync: where scripts are kept (browser only, or browser + a linked folder).
  const sync = useSyncExternalStore(folderSync.subscribe, folderSync.getState);
  const [folderSnaps, setFolderSnaps] = useState({ projectId: null, list: [] }); // <folder>/Snapshots files
  const [autoSnapCount, setAutoSnapCount] = useState(0); // bumped per automatic snapshot: the drawer re-reads the folder
  const rebaselineAuto = useRef(false); // set when another tab's version is taken in place (adoptFromOtherTab)
  const [localAutos, setLocalAutos] = useState({ projectId: null, list: [] }); // automatic snapshots kept in this browser (no folder)
  // Settings (⋮ → Settings…): null while closed; open, it says where to land — 'top', or the storage block
  // ('storage', or 'folder' for its Linked Folder card) when the status bar or the backup tip opens it.
  const [settingsAt, setSettingsAt] = useState(null);

  const [lineMap, setLineMap] = useState({});
  const [activeId, setActiveId] = useState(null);
  const [view, setView] = useState(VIEWS.some((v) => v.id === initialPrefs.view) ? initialPrefs.view : 'page');
  // Right dock: the Story Bible (DNA · Notes) or Characters (Bios · Dialogue) — one at a time (lib/dock.js).
  // What's open on load: nothing over the page on a phone or narrow window (lib/dock.js startingPanels).
  const [startPanels] = useState(() => startingPanels(initialPrefs, globalThis.innerWidth ?? Infinity));
  const [dock, setDock] = useState(startPanels.dock);
  const charactersOpen = dock === 'characters';
  const bibleOpen = dock === 'bible';
  const snapshotsOpen = dock === 'snapshots';
  // Snapshot files in the synced folder that this browser's copy doesn't have (another computer's,
  // or deleted here): listed beside the rest, restorable like any snapshot.
  const shownFolderSnaps = useMemo(() => {
    if (!sync.active || folderSnaps.projectId !== projectId) return [];
    const mine = new Set(revisions.map((r) => r.id));
    return folderSnaps.list.filter((f) => !mine.has(f.rev.id)).map((f) => ({ ...f.rev, source: 'folder', fileName: f.fileName }));
  }, [sync.active, folderSnaps, projectId, revisions]);
  // Automatic snapshots kept in this browser (App Storage): listed with the rest, marked Auto.
  const shownLocalAutos = useMemo(() => (
    sync.active || localAutos.projectId !== projectId ? [] : localAutos.list.map((r) => ({ ...r, source: 'auto' }))
  ), [sync.active, localAutos, projectId]);
  const allSnapshots = useMemo(() => [...revisions, ...shownFolderSnaps, ...shownLocalAutos], [revisions, shownFolderSnaps, shownLocalAutos]);
  const notesOpen = dock === 'notes';
  const [bibleTab, setBibleTab] = useState(DEFAULT_BIBLE_TAB); // DNA unless you pick another this session
  const [characterTab, setCharacterTab] = useState(() => characterTabFromPrefs(initialPrefs));
  /** Alt+T / ⋮: show Characters on its Dialogue tab (or close it if that's what's showing). */
  const toggleDialogueTab = useCallback(() => {
    setDock(dock === 'characters' && characterTab === 'dialogue' ? null : 'characters');
    setCharacterTab('dialogue');
  }, [dock, characterTab]);
  const [navOpen, setNavOpen] = useState(startPanels.navOpen);
  // Phones and touch screens (lib/mobile.js). A phone-width window offers Page · Board (no Split); a
  // touch screen leaves out keyboard-shortcut hints. A desktop with a mouse matches neither.
  const phoneWidth = useMediaQuery(PHONE_QUERY);
  const touchUi = useMediaQuery(TOUCH_QUERY);
  const writeViewList = useMemo(() => writeViewsFor(VIEWS, phoneWidth), [phoneWidth]);
  // The phone writing view (Editor `reflow`): on a phone-width touch screen the script is drawn to the
  // phone's width at a reading size; pagination still comes from page-width measurement.
  const phoneView = phoneWidth && touchUi;
  useEffect(() => {
    if (viewOnPhone(view, phoneWidth) !== view) setView(viewOnPhone(view, phoneWidth));
  }, [view, phoneWidth]);
  // Where each panel is the whole window (phones), one at a time: opening the Scenes list closes the
  // dock panel and the other way round. Closing only hides a panel; nothing in it is lost.
  // Phones: is the cursor in the script? (The element bar shows while it is.) Only watched on a
  // phone-width touch screen, so a desktop never runs it.
  const [writingOnPhone, setWritingOnPhone] = useState(false);
  useEffect(() => {
    if (!phoneWidth || !touchUi) {
      setWritingOnPhone(false);
      return undefined;
    }
    let raf = 0;
    const check = () => {
      const a = document.activeElement;
      setWritingOnPhone(!!(a?.classList?.contains('el-input') && a.closest('.sheet')));
    };
    const later = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(check); // focus moving line to line passes through "nothing" for a moment
    };
    check();
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, [phoneWidth, touchUi]);
  const panelsWere = useRef({ dock: startPanels.dock, navOpen: startPanels.navOpen });
  useLayoutEffect(() => {
    const was = panelsWere.current;
    const now = { dock, navOpen };
    panelsWere.current = now;
    if (!mediaMatches(FULL_WIDTH_PANELS_QUERY)) return;
    const next = exclusivePanels(was, now);
    if (next.dock !== dock) setDock(next.dock);
    if (next.navOpen !== navOpen) setNavOpen(next.navOpen);
  }, [dock, navOpen]);
  const [selectedChar, setSelectedChar] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const [zoom, setZoom] = useState(initialPrefs.zoom ?? 1);
  const [actMode, setActMode] = useState(ACT_STRUCTURES.includes(initialPrefs.actMode) ? initialPrefs.actMode : DEFAULT_ACT_STRUCTURE);
  // Switching 3 ⇄ 4 acts (Scene Board or Notes: it's one setting) splits Act II into 2A / 2B, or
  // joins them (remembering the boundary out of sight), in the Synopsis and the Treatment (lib/bible.js convertNotesActs).
  const changeActMode = useCallback((next) => {
    if (!ACT_STRUCTURES.includes(next) || next === actMode) return;
    setStoryNotes((notes) => convertNotesActs(notes, actMode, next, { beats, blocks }));
    setActMode(next);
  }, [actMode, beats, blocks]);
  // Notes → Auto-Align Acts (4 acts): re-split Act 2A / 2B from the Scene Board and the midpoint.
  const realignStoryActs = () => {
    const r = realignActs(storyNotes, { beats, blocks });
    if (!r.changed.length) {
      notify('Act 2A and 2B already start where the Scene Board and midpoint say');
      return;
    }
    setStoryNotes(r.notes);
    notify(`Re-aligned Act 2A / 2B in the ${r.changed.map((c) => (c === 'synopsis' ? 'Synopsis' : 'Treatment')).join(' and ')}`);
  };
  const [coverVisible, setCoverVisible] = useState(initialPrefs.coverVisible ?? false); // Page 0 above the script
  const [specStamp, setSpecStamp] = useState(initialPrefs.specStamp === true); // Title Page → Spec stamp (screen only)
  const [scrollerWidth, setScrollerWidth] = useState(0);
  const [focusMode, setFocusMode] = useState(false);
  const [titleOpen, setTitleOpen] = useState(false);
  const [importSeed, setImportSeed] = useState(null); // { text, name } while the Import modal is open
  const [doctorOpen, setDoctorOpen] = useState(false);
  const [fmtState, setFmtState] = useState({ b: false, i: false, u: false, s: false }); // toolbar B I U S
  const [helpKind, setHelpKind] = useState(null); // 'shortcuts' | 'about' while that dialog is open
  const [guideOpen, setGuideOpen] = useState(false); // User Guide (⋮ → User Guide, F1)
  const [printing, setPrinting] = useState(false);
  // Page colour: Paper (default) or Midnight — on screen only; print is always black on white.
  const [canvasTheme, setCanvasTheme] = useState(() => readCanvasTheme());
  const toggleCanvasTheme = () => {
    const next = nextCanvasTheme(canvasTheme);
    setCanvasTheme(next);
    writeCanvasTheme(next);
  };
  const themeNext = canvasThemeInfo(nextCanvasTheme(canvasTheme));
  // App settings (lib/userSettings.js): the shell theme (System Default / Espresso Noir / Editorial Light)
  // and drafting preferences. index.html already put the theme on <html> before the first paint; this
  // keeps it in step, and on System Default follows the device when it switches between light and dark.
  const [settings, setSettings] = useState(() => readSettings());
  // Only what the writer picks is stored (writeSettings merges the patch): a theme left at its default
  // is never written, so a new default (System Default) reaches everyone who never chose.
  const changeSettings = (patch) => {
    writeSettings(patch);
    setSettings((s) => ({ ...s, ...patch }));
  };
  useEffect(() => {
    applyTheme(settings.theme);
    return followSystemTheme(settings.theme, () => applyTheme(settings.theme));
  }, [settings.theme]);
  const barRef = useRef(null);
  // The status bar steps its helpers aside when it's short of room (lib/statusFit.js).
  const statusRef = useRef(null);
  const onScreen = (el) => !!el && el.offsetParent !== null;
  useLayoutEffect(() => watchStatusFit(statusRef.current), []);
  // The author field gives way to the toolbar; with only a sliver left it hides (staying in the
  // layout, invisible, so it can tell when there's room again).
  const authorRef = useRef(null);
  const [authorCramped, setAuthorCramped] = useState(false);
  useLayoutEffect(() => {
    const el = authorRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const check = () => setAuthorCramped(el.offsetParent !== null && el.clientWidth < Math.min(AUTHOR_MIN_WIDTH, el.scrollWidth));
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const charactersBtnRef = useRef(null);
  // Feature hints (lib/hints.js): when you last typed, when this script was opened, where your caret
  // was (to put it back after a hint's tool runs), and which hint's button was just clicked.
  // openedBlank: the script had nothing written in it when it opened (the Focus hint's cue).
  // sessionStart and breakAt (a panel, dialog or Projects just closed, or Write ⇄ Plan) time the feedback card.
  const hintClock = useRef({
    lastKeyAt: 0, openedAt: 0, openedBlank: scriptIsBlank(initialDoc.blocks), caret: null, fromHint: null, sessionStart: Date.now(), breakAt: 0,
  });
  const bibleBtnRef = useRef(null);
  const focusBtnRef = useRef(null);
  const scenesBtnRef = useRef(null); // the Scenes button (hidden on phones: ⋮ → Scenes)
  // Focus, drawn twice like Element and B I U S: the top bar's, and under 1100px the writing row's.
  const focusRowBtnRef = useRef(null);
  const writeToolsRef = useRef(null);
  const focusShowing = () => isOnBar(focusBtnRef.current, barRef.current) || isOnBar(focusRowBtnRef.current, writeToolsRef.current);
  const [toast, setToast] = useState(() => bootMessage(boot));
  const [saved, setSaved] = useState(() => ({
    blocks: initialDoc.blocks,
    meta: initialDoc.meta,
    beats: initialDoc.beats,
    characters: initialDoc.characters,
    storyNotes: initialDoc.storyNotes,
    storyDna: initialDoc.storyDna,
    production: initialDoc.production,
    revisions: initialDoc.revisions,
    viewOnly: initialDoc.viewOnly === true || isNewerProject(boot.project),
    at: initialDoc.updatedAt,
    ok: boot.persistent,
  }));

  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const toastTimer = useRef(null);
  const scrollerRO = useRef(null);

  // ---- Derived layout ----
  const items = useMemo(() => buildItems(blocks), [blocks]);
  const layout = useMemo(() => paginate(items, lineMap), [items, lineMap]);
  const analysis = useMemo(() => analyzeScript(blocks), [blocks]);
  const activeBlock = blocks.find((b) => b.id === activeId) || null;
  const activeInDual = items.some((it) => it.kind === 'dual' && it.blocks.some((b) => b.id === activeId));
  // Focus mode is always the bare script page.
  // [ Write | Plan ]: Plan hides the writing surfaces without unmounting them, so nothing unsaved
  // or scrolled is lost; switching back puts the page where it was.
  const [workspace, setWorkspace] = useState('write');
  const [planView, setPlanView] = useState('breakdowns');
  // A planned feature's preview (Shoot, Schedule, Budget, Co-Write): opened only by its tab
  // or menu item, and nothing else changes while it's open. Focus goes back to what opened it.
  const [planned, setPlanned] = useState(null);
  const openPlanned = (id, from = null) => setPlanned({ id, from: from || barRef.current?.querySelector('.btn-kebab') || null });
  // Table Read (Write → ⋮ → Table Read…; components/TableRead.jsx): the floating read-aloud player.
  // `from` is where focus goes back when it closes: the script element the caret was in, else ⋮.
  const [tableRead, setTableRead] = useState(null);
  // Stripboard: Script | Schedule, remembered per project on this device (lib/schedule.js loadStripView).
  const [stripPrefs, setStripPrefs] = useState({});
  const [renumberOpen, setRenumberOpen] = useState(false); // Plan → Stripboard → ⋮ → Renumber Cast…
  const [readingId, setReadingId] = useState(null);
  // Where Table Read starts next: the element the caret moves to, the scene picked in the Scenes sidebar,
  // or null for the Title Page (read as the first scene). `n` counts choices, so re-picking a scene counts.
  const [readTarget, setReadTarget] = useState({ id: null, n: 0 });
  const aimRead = useCallback((id, again = false) => {
    setReadTarget((t) => (!again && t.id === id ? t : { id, n: t.n + 1 }));
  }, []);
  const onActiveChange = useCallback((id) => {
    setActiveId(id);
    if (id) aimRead(id);
  }, [aimRead]);
  // Plan's scene filter (lib/planFilter.js): one setting for Breakdowns and Stripboard, cleared when
  // another script opens; the count ("4 of 53") comes back from the workspace, which builds the rows.
  const [planFilter, setPlanFilter] = useState(EMPTY_PLAN_FILTER);
  const [planCount, setPlanCount] = useState(null);
  // Breakdown cards' open / folded state (Plan): all open or all folded, except the ones toggled by hand.
  // Kept here because Collapse All is on the header; a card is open when closed !== except.has(id).
  // The starting state is decided when Plan first opens for a script (lib/planFold.js): folded when it
  // has more than 10 scenes, open otherwise. planFoldDue marks "not decided yet" (set again on open).
  const [planFold, setPlanFold] = useState(() => initialPlanFold(0));
  const [planFoldDue, setPlanFoldDue] = useState(true);
  const planAllFolded = planFold.closed && planFold.except.size === 0;
  const foldAllPlan = () => setPlanFold({ closed: !planAllFolded, except: new Set() });
  const togglePlanCard = useCallback((id) => setPlanFold((f) => {
    const except = new Set(f.except);
    if (except.has(id)) except.delete(id);
    else except.add(id);
    return { ...f, except };
  }), []);
  const planFoldBtnRef = useRef(null);
  const viewSegRef = useRef(null); // Page | Split | Board: when it's off the bar, ⋮ lists the views
  const planSegRef = useRef(null);
  const inPlan = workspace === 'plan' && !focusMode;
  const showEditor = (view !== 'board' || focusMode) && !inPlan;
  // Plan has no script to follow: Table Read closes there (it pauses on Board and keeps its place).
  useEffect(() => {
    if (inPlan) setTableRead(null);
  }, [inPlan]);
  const formatBarShown = showEditor; // Element ▾ and B I U S: Page and Split (and Focus), never Board or Plan
  const showBoard = view !== 'page' && !focusMode;

  // Page and Split: the page shrinks to fit beside the open drawers — never sideways scrolling,
  // never zoomed in past the writer's own zoom (lib/zoom.js).
  const effectiveZoom = effectiveZoomFor({ view: focusMode ? 'page' : view, zoom, width: scrollerWidth, viewport: globalThis.innerWidth ?? Infinity });
  const zoomPct = (z) => Math.round((Math.max(6, Math.round(16 * z)) / 16) * 100); // matches the editor's whole-pixel lines
  const isFitted = zoomPct(effectiveZoom) !== zoomPct(zoom);

  const scrollerEl = useRef(null); // the script pane itself (the cue bio card listens there)
  const scrollerRef = useCallback((el) => {
    scrollerEl.current = el;
    if (!el) return undefined;
    scrollerRO.current = new ResizeObserver(([en]) => {
      const w = Math.floor(en.contentRect.width); // width available to the page
      if (w > 0) setScrollerWidth(w);
    });
    scrollerRO.current.observe(el);
    return () => scrollerRO.current.disconnect();
  }, []);

  const scenes = useMemo(() => {
    const idx = [];
    items.forEach((it, k) => {
      if (it.type === 'scene') idx.push(k);
    });
    return idx.map((k, n) => {
      const pl = layout.place[k];
      const nextPos = n + 1 < idx.length ? layout.place[idx[n + 1]].pos : layout.endPos;
      let snippet = '';
      for (let j = k + 1; j < items.length && items[j].type !== 'scene'; j++) {
        if (items[j].type === 'action' && items[j].block.text.trim()) {
          snippet = items[j].block.text.trim();
          break;
        }
      }
      return {
        id: items[k].key,
        number: analysis.sceneNumbers[items[k].key],
        heading: items[k].block.text.trim(),
        page: pl.page + 1,
        length: formatEighths(Math.max(1, nextPos - pl.pos)),
        eighths: linesToEighths(Math.max(1, nextPos - pl.pos)), // length in eighths of a page (Scene Board pacing)
        snippet,
      };
    });
  }, [items, layout, analysis]);
  // Fixed production cast numbers (lib/productionData.js castNumbers): once a project has them, a new
  // speaking character gets the next free number, stored straight away so it never shifts. Nobody else
  // is ever renumbered. Projects without fixed numbers (no shooting schedule yet) are untouched.
  useEffect(() => {
    if (!production.castNumbers) return;
    const next = extendCastNumbers(production.castNumbers, analysis);
    if (next !== production.castNumbers) setProduction((p) => ({ ...p, castNumbers: extendCastNumbers(p.castNumbers, analysis) }));
  }, [analysis, production.castNumbers]);

  // The Scene Board's acts for each scene (lib/sceneActs.js): the Scenes sidebar's act labels and Table Read's Act range.
  const unattached = useMemo(() => unattachedScenes(production, blocks), [production, blocks]);
  const acts = useMemo(() => sceneActs(scenes.map((sc) => sc.id), beats, actMode), [scenes, beats, actMode]);
  // Plan opened for this script for the first time: long scripts start with every breakdown folded.
  // A layout effect, so a long script never paints open for a frame before folding.
  useLayoutEffect(() => {
    if (!inPlan || !planFoldDue) return;
    setPlanFoldDue(false);
    setPlanFold(initialPlanFold(scenes.length));
  }, [inPlan, planFoldDue, scenes.length]);

  // Speakers in the script (for the Bible's "add from script" chips), most lines first.
  const speakers = useMemo(() => analysis.characterList.map((c) => c.name), [analysis]);
  // Characters → Dialogue: a character picked there spotlights their speeches in the script.
  const filter = useMemo(() => dialogueFilter(analysis, selectedChar), [analysis, selectedChar]);

  // Scenes the Scene Board can turn into cards: numbered headings with text.
  const boardScenes = useMemo(() => scenes.filter((s) => s.number && s.heading), [scenes]);
  const getBlocks = useCallback(() => latest.current.blocks, []); // Scene Board → Analyze Value Shifts

  // ---- Toasts ----
  const notify = useCallback((msg, ms = 2400) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);
  // ⋮ → Send Feedback… (components/FeedbackModal.jsx, lib/feedback.js)
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // ---- Export toast (components/SupportCallouts.js, lib/supportTips.js) ----
  // Every script export (.fountain, .fdx, .draftline, print / PDF) confirms in a corner toast that
  // closes itself after 8 s. At most once every 14 days it also carries a quiet support note,
  // which ✕ or "Don't show again" mutes for good in this browser.
  const [exportToast, setExportToast] = useState(null); // { key, fileName, message, tip }
  const showExportToast = useCallback((fileName, message) => {
    setExportToast({ key: Date.now(), fileName, message, tip: claimTip(EXPORT_TIP) });
  }, []);
  const closeExportToast = useCallback(({ mute } = {}) => {
    if (mute) muteTip(EXPORT_TIP);
    setExportToast(null);
  }, []);

  // ---- Writing milestones & the FADE OUT. bell (lib/milestones.js) ----
  // Only your own edits count (an edit sets lastEdit), measured from where this session started on
  // this script; each milestone shows once per session, in a corner toast for 3.5 s.
  const lastEdit = useRef({ at: 0, sentence: false });
  const milestonesFired = useRef(new Set());
  const writingSession = useRef(null); // { projectId, startWords, words, pages, blocks }
  const sessionTyped = useRef(0); // words added by the writer's own edits this session, all scripts (the feedback card's count)
  const milestoneQueue = useRef([]);
  const milestoneShowing = useRef(false);
  const [milestone, setMilestone] = useState(null); // the id showing (lib/milestones.js MILESTONES)
  // Show queued milestones one after another, 3.5 s each.
  const showNextMilestone = useCallback(function next() {
    const id = milestoneQueue.current.shift() || null;
    milestoneShowing.current = !!id;
    setMilestone(id);
    if (id) setTimeout(next, MILESTONE_TOAST_MS);
  }, []);

  // ---- Viewing mode (Ctrl+Alt+L or the status bar badge; lib/lock.js) ----
  // Saved with the script (its record's `viewOnly`), so it survives reloads and travels to the synced
  // folder and backups; switching scripts takes each one's own setting (applyProject).
  // A project saved by a newer DraftLine (projectStorage isNewerProject) opens in Viewing and stays
  // there: this build can't save it without losing what it doesn't understand, so saves are skipped
  // (and refused by the library). Reading, printing and exporting all still work.
  const [newerProject, setNewerProject] = useState(() => isNewerProject(boot.project));
  const [isLocked, setIsLocked] = useState(initialDoc.viewOnly === true || isNewerProject(boot.project));
  const notifyNewer = useCallback(() => notify(NEWER_PROJECT_MESSAGE, 8000), [notify]);
  const toggleLock = useCallback(() => {
    if (newerProject) {
      notifyNewer();
      return;
    }
    setIsLocked(!isLocked);
    notify(isLocked ? 'Editing' : `Viewing — the script can’t be changed · ${LOCK_COMBO} to edit`);
  }, [isLocked, notify, newerProject, notifyNewer]);
  const notifyLocked = useCallback(() => (newerProject ? notifyNewer() : notify(`Viewing · ${LOCK_COMBO} or the Viewing badge to edit`)), [notify, newerProject, notifyNewer]);
  useEffect(() => {
    if (!toast || toast !== bootMessage(boot)) return undefined;
    const t = setTimeout(() => setToast(null), boot.persistent ? 3200 : 8000);
    return () => clearTimeout(t);
  }, [toast, boot]);

  // Glossary: starter text with your own wording laid over it, kept for all projects.
  const dictionary = useMemo(() => mergeDictionary(dictOverrides), [dictOverrides]);
  const editDictionary = useCallback((id, override) => {
    const next = { ...dictOverrides };
    if (override) next[id] = override;
    else delete next[id];
    setDictOverrides(next);
    projects.setSetting(DICTIONARY_KEY, next).catch(() => notify('Could not save the dictionary — browser storage is blocked'));
  }, [dictOverrides, notify]);

  // ---- Auto-save to the project library (IndexedDB), debounced ----
  const dirty = saved.blocks !== blocks || saved.meta !== meta || saved.beats !== beats
    || saved.characters !== characters || saved.storyNotes !== storyNotes || saved.storyDna !== storyDna
    || saved.production !== production
    || saved.revisions !== revisions
    || saved.viewOnly !== isLocked;
  const latest = useRef(null);
  const extraRef = useRef(initialDoc.extra || {});
  const savingRef = useRef(0); // saves in flight (a tab mid-save isn't "clean": see adoptFromOtherTab)
  const tabConflictRef = useRef(null); // the open tab conflict ({ id, … }): this tab doesn't save that script meanwhile
  const onTabConflictRef = useRef(null); // saveNow → the tab-conflict handler below
  const onFolderGuardRef = useRef(null); // saveNow → the folder-conflict handler below
  const conflictQuiet = useRef(new Set()); // folder conflicts: project ids asked about already (open, or "Decide later")
  useLayoutEffect(() => {
    latest.current = {
      projectId, meta, blocks, beats, characters, storyNotes, storyDna, production, revisions, pages: layout.pageCount, scenes: analysis.sceneCount, dirty,
      viewOnly: isLocked,
      newerProject,
      extra: extraRef.current, // a newer DraftLine's fields (toDoc), handed back on save and kept in snapshots
      createdAt: saved.createdAt,
      savedAt: saved.at,
      // What a synced .draftline file carries beside the project (same as Backup Project).
      fileOptions: { actMode, dictionary: dictOverrides, appVersion: pkg.version },
      folderSnaps: shownFolderSnaps,
      localAutos: shownLocalAutos,
      projectLocked,
    };
  });

  /** Save the open project now. Resolves with the stored record (or null on failure). */
  const saveNow = useCallback(() => {
    const s = latest.current;
    if (s.newerProject) return Promise.resolve(null); // never written by this build (see newerProject)
    // Changed or deleted in another tab, and the writer hasn't chosen yet: nothing is saved over it.
    if (tabConflictRef.current?.id === s.projectId) return Promise.resolve(null);
    const snap = {
      meta: s.meta, blocks: s.blocks, beats: s.beats, characters: s.characters, storyNotes: s.storyNotes, storyDna: s.storyDna,
      production: s.production, revisions: s.revisions, viewOnly: s.viewOnly,
    };
    // The browser first (the ground truth), then — if a folder is synced — its .draftline file.
    // "Saving…" clears as soon as the browser copy is safe; the folder write follows on its own.
    const markSaved = async (rec) => {
      const ok = await projects.isPersistent();
      clearJournal(LOCAL, TAB_ID);
      if (latest.current.projectId === s.projectId) setSaved({ ...snap, at: rec.updatedAt, createdAt: rec.createdAt, ok });
    };
    let marked = null;
    savingRef.current += 1;
    return saveProjectEverywhere({
      store: projects,
      sync: folderSync,
      data: { id: s.projectId, ...snap, extra: s.extra, pages: s.pages, scenes: s.scenes },
      options: s.fileOptions,
      onLocal: (rec) => { marked = markSaved(rec); },
    })
      .then(async ({ record, folder }) => {
        await marked;
        // The folder's copy changed somewhere else (or a newer DraftLine saved it): not overwritten.
        if ((folder === 'conflict' || folder === 'newer') && latest.current.projectId === s.projectId) onFolderGuardRef.current?.(folder, s.projectId);
        return record;
      })
      .catch((e) => {
        // Saved in another tab since this one last had it (or deleted there): nothing was written.
        if (e?.name === 'ConflictError') {
          if (latest.current.projectId === s.projectId) onTabConflictRef.current?.(e, s.projectId);
          return null;
        }
        if (latest.current.projectId === s.projectId) setSaved((prev) => ({ ...prev, ok: false }));
        return null;
      })
      .finally(() => {
        savingRef.current -= 1;
      });
  }, []);

  /** Save only if there are unsaved changes (before switching projects). */
  const flushSave = useCallback(() => (latest.current.dirty ? saveNow() : Promise.resolve(null)), [saveNow]);

  // ---- Folder sync ----
  // Start-up: bring back the linked folder (never prompts — that needs a click on the status bar).
  useEffect(() => {
    folderSync.init();
  }, []);

  // Whenever sync turns on (linked, allowed, chosen): if the folder has a newer copy of the open
  // script — edited on another computer — and nothing here is unsaved, open that; then write
  // the open script out so the folder is current.
  const pullNewer = useRef(null);
  const askPurgeRef = useRef(null); // the "File missing on disk" prompt, for callbacks declared before it
  useEffect(() => {
    if (!sync.active) return;
    const id = latest.current.projectId;
    (async () => {
      const there = await folderSync.readProject(id).catch(() => null);
      const s = latest.current;
      if (there && s.projectId === id && !s.dirty && (there.updatedAt || 0) > (s.savedAt || 0)) {
        pullNewer.current?.(there);
        return;
      }
      saveNow();
    })();
  }, [sync.active, sync.folderName, saveNow]);

  // The Snapshots drawer open with sync on: read <folder>/Snapshots for this script.
  useEffect(() => {
    if (!snapshotsOpen || !sync.active) return undefined;
    let live = true;
    folderSync.listSnapshots(projectId).then((list) => live && setFolderSnaps({ projectId, list }));
    return () => {
      live = false;
    };
  }, [snapshotsOpen, sync.active, projectId, revisions.length, autoSnapCount]);
  // …and without one, this browser's automatic snapshots.
  useEffect(() => {
    if (!snapshotsOpen || sync.active) return undefined;
    let live = true;
    localSnaps.list(projectId).then((list) => live && setLocalAutos({ projectId, list }), () => {});
    return () => {
      live = false;
    };
  }, [snapshotsOpen, sync.active, projectId, autoSnapCount]);

  useEffect(() => {
    if (!dirty) return undefined;
    const t = setTimeout(saveNow, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [dirty, meta, blocks, beats, characters, storyNotes, storyDna, production, revisions, isLocked, saveNow]);

  // Tab hidden or closing inside the debounce window: start the save, and journal the state
  // synchronously in case the browser kills the page before IndexedDB commits.
  useEffect(() => {
    const flush = () => {
      const s = latest.current;
      if (!s.dirty || s.newerProject) return;
      writeJournal(LOCAL, {
        id: s.projectId, meta: s.meta, blocks: s.blocks, beats: s.beats, characters: s.characters, storyNotes: s.storyNotes, storyDna: s.storyDna,
        production: s.production, viewOnly: s.viewOnly, extra: s.extra, // snapshots stay in the library (too big for this)
      }, { tabId: TAB_ID, base: projects.baseOf(s.projectId) });
      saveNow();
    };
    const onVis = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [saveNow]);

  const scriptBlank = scriptIsBlank(blocks);
  useEffect(() => {
    document.title = pageTitle(meta.title, { blank: scriptBlank }); // the demo and a blank first page keep the SEO title (lib/pageTitle.js)
  }, [meta.title, scriptBlank]);

  useEffect(() => {
    writeJSON(PREFS_KEY, { zoom, dock, characterTab, navOpen, view, actMode, coverVisible, specStamp });
  }, [zoom, dock, characterTab, navOpen, view, actMode, coverVisible, specStamp]);

  // Status bar: App Storage Only · Click to resume folder sync · Linked Folder Synced (lib/folderSync.js storageStatus).
  const saveStatus = storageStatus({ saveOk: saved.ok, dirty, sync });
  // Offline changes nothing about saving (every save is on this device); the pill's tooltip and Settings say so.
  const [online, setOnline] = useState(() => globalThis.navigator?.onLine !== false);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  // Open Settings on its storage block; 'folder' goes straight to the Linked Folder card.
  const openStorage = (target = 'storage') => setSettingsAt(target);
  const onSaveStatusClick = () => {
    if (saveStatus.action === 'permission') {
      folderSync.requestPermission().then((ok) => notify(ok ? `Syncing to ${folderSync.getState().folderName}` : 'Folder sync is still off — the browser didn’t get permission'));
      return;
    }
    openStorage(saveStatus.action === 'link' ? 'folder' : 'storage');
  };
  // The backup tip (lib/backupToast.js): 10+ pages or 5,000+ words saved only in this browser.
  // iPhone / iPad also get it once early, at the first scene, in Safari (`early`: that showing is used up).
  const [backupTipClosed, setBackupTipClosed] = useState(() => ({
    session: readFlag(globalThis.sessionStorage, BACKUP_TOAST_SESSION_KEY),
    forever: readFlag(globalThis.localStorage, BACKUP_TOAST_DISMISSED_KEY),
    early: readFlag(globalThis.localStorage, BACKUP_TOAST_EARLY_KEY),
  }));
  const closeBackupTip = (forever = false) => {
    writeFlag(globalThis.sessionStorage, BACKUP_TOAST_SESSION_KEY);
    writeFlag(globalThis.localStorage, BACKUP_TOAST_EARLY_KEY);
    if (forever) writeFlag(globalThis.localStorage, BACKUP_TOAST_DISMISSED_KEY);
    setBackupTipClosed((c) => ({ session: true, forever: c.forever || forever, early: true }));
  };
  // The backup tip waits until folder sync has read the linked folder back, plus a moment to settle:
  // before that every script looks like App Storage Only, and the tip flashed at launch.
  const [storageKnown, setStorageKnown] = useState(false);
  useEffect(() => {
    if (!sync.ready || storageKnown) return undefined;
    const t = setTimeout(() => setStorageKnown(true), BACKUP_TOAST_SETTLE_MS);
    return () => clearTimeout(t);
  }, [sync.ready, storageKnown]);
  // When each project was last backed up (.draftline), for the Backup Project version of the tip.
  const [lastBackups, setLastBackups] = useState(() => readLastBackups(globalThis.localStorage));
  // Protected storage (lib/storagePersist.js): asked quietly after the first save with words in it,
  // once per session until the browser agrees. Firefox is asked from Backup Project instead.
  const persistAsked = useRef(false);
  useEffect(() => {
    if (persistAsked.current || !saved.ok || !saved.at || analysis.words === 0) return;
    persistAsked.current = true;
    requestPersistence({ family: BROWSER_FAMILY });
  }, [saved.ok, saved.at, analysis.words]);
  // Projects: the browser library plus scripts found only in the synced folder (newest copy wins),
  // with browser scripts whose file has gone from the folder marked "File missing on disk".
  const libraryRef = useRef([]);
  const loadLibrary = useCallback(async () => {
    const folder = await folderSync.listProjects();
    const list = mergeProjectLists(await projects.getAllProjects(), folder, { owned: folderSync.ownedFiles() });
    libraryRef.current = list;
    return list;
  }, []);
  const storageControls = {
    sync,
    savedAt: saved.ok ? saved.at : null,
    online,
    onChoose: async (dest) => {
      const ok = await folderSync.setDestination(dest);
      if (dest === 'browser') notify('Saving to this browser only · the folder keeps its files');
      else if (ok) notify(`Syncing to ${folderSync.getState().folderName}`);
    },
    onLink: async () => {
      try {
        if (await folderSync.link()) notify(`Linked “${folderSync.getState().folderName}” · scripts sync there as .draftline files`);
      } catch (e) {
        notify(e.message || 'Couldn’t link that folder');
      }
    },
    onDisconnect: async () => {
      const name = folderSync.getState().folderName;
      await folderSync.disconnect();
      notify(`Disconnected “${name}” · its files stay where they are`);
    },
    onAllow: async () => {
      if (await folderSync.requestPermission()) notify(`Syncing to ${folderSync.getState().folderName}`);
    },
  };

  // ---- Script mutations (shared by the Editor and the Dialogue panel) ----
  const commitBlocks = useCallback((next) => {
    lastEdit.current = { ...lastEdit.current, at: Date.now() };
    set(next.length ? next : [makeBlock('action')]);
  }, [set]);

  const updateBlockText = useCallback((id, text) => {
    const before = latest.current?.blocks.find((b) => b.id === id)?.text ?? '';
    lastEdit.current = { at: Date.now(), sentence: lastEdit.current.sentence || finishedSentence(before, text) };
    set((prev) => prev.map((b) => (b.id === id ? { ...b, text } : b)), `text:${id}`);
  }, [set]);

  // ---- Margin notes (Notes drawer) ----
  /** End the current note-editing stretch: log the version it started from, drop it if left empty. */
  const endNoteEditing = useCallback(() => {
    const sess = noteSession.current;
    noteSession.current = null;
    if (!sess) return;
    const b = latest.current.blocks.find((x) => x.id === sess.id);
    if (!b) return;
    const next = endNoteSession(b, sess.start);
    if (next !== b) set((prev) => prev.map((x) => (x.id === sess.id ? next : x)), `note:${sess.id}`);
  }, [set]);

  /** Open element `id`'s note in the drawer — starting one (or quoting a selection into it) as needed. */
  const openNote = useCallback((id, { quote = '', feedback = false } = {}) => {
    if (noteSession.current?.id !== id) endNoteEditing();
    if (feedback) { // the margin marker of a line that only has reviewers' notes: show them, start nothing
      setNoteId(id);
      setDock('notes');
      return;
    }
    const b = latest.current.blocks.find((x) => x.id === id);
    if (!b) return;
    if (!noteSession.current) noteSession.current = { id, start: hasNote(b) ? b.note : null };
    const next = startNote(b, { quote, by: noteSig });
    if (next !== b) set((prev) => prev.map((x) => (x.id === id ? next : x)), `note:${id}`);
    setNoteId(id);
    setDock('notes');
  }, [endNoteEditing, set, noteSig]);

  const changeNote = useCallback((id, text) => {
    set((prev) => prev.map((b) => (b.id === id ? setNoteText(b, text) : b)), `note:${id}`);
  }, [set]);

  const signNotes = useCallback((name) => setNoteSig(saveSignature(name)), []);

  /** Resolve a note (one undo step), then move on to the next open note, or back to the list when none is left. */
  const resolveNoteById = useCallback((id) => {
    endNoteEditing();
    const b = latest.current.blocks.find((x) => x.id === id);
    if (!b || resolveNote(b) === b) return;
    const after = latest.current.blocks.map((x) => (x.id === id ? resolveNote(x) : x));
    const next = adjacentNote(after, id, 1, 'open');
    set((prev) => prev.map((x) => (x.id === id ? resolveNote(x) : x)));
    if (next) {
      openNote(next);
      editorRef.current?.revealBlock?.(next);
    } else setNoteId(null);
    notify('Note resolved · it’s under Resolved · Ctrl+Z to undo');
  }, [endNoteEditing, set, openNote, notify]);

  const reopenNoteById = useCallback((id) => {
    endNoteEditing();
    set((prev) => prev.map((x) => (x.id === id ? reopenNote(x) : x)));
    notify('Note reopened · Ctrl+Z to undo');
  }, [endNoteEditing, set, notify]);

  const deleteNote = useCallback((id) => {
    if (noteSession.current?.id === id) noteSession.current = null;
    set((prev) => prev.map((b) => (b.id === id ? setNoteText(b, null) : b)));
    setNoteId(null);
    notify('Note deleted · Ctrl+Z to undo');
  }, [set, notify]);

  const restoreNote = useCallback((id, index) => {
    set((prev) => prev.map((b) => (b.id === id ? restoreNoteVersion(b, index) : b)));
    if (noteSession.current?.id === id) noteSession.current = null; // the restore logged the old text itself
    const b = latest.current.blocks.find((x) => x.id === id);
    noteSession.current = { id, start: b?.noteLog?.[index]?.text ?? null };
  }, [set]);

  /** Close the drawer; `refocus` returns the caret to the note's line. */
  const closeNotes = useCallback((refocus) => {
    const id = noteId;
    endNoteEditing();
    setDock((d) => closeDock(d, 'notes'));
    if (refocus && id) requestAnimationFrame(() => editorRef.current?.focusBlock(id));
  }, [noteId, endNoteEditing]);

  // Another drawer took the dock: the note being edited is done.
  useEffect(() => {
    if (dock !== 'notes') endNoteEditing();
  }, [dock, endNoteEditing]);

  // ---- Format Doctor ----
  // Ignore (Format stepper): hidden for this session, per element and kind of finding.
  const [ignoredIssues, setIgnoredIssues] = useState(() => new Set());
  const issueKey = (it) => `${it.id}|${it.kind}`;
  // With the layout, the Doctor also flags an element left alone at the foot of a page (pagebottom).
  // The audit reads the whole script, so it runs a beat behind typing (React does it between keystrokes), not inside one.
  const auditBlocks = useDeferredValue(blocks);
  const auditLayout = useDeferredValue(layout);
  const issues = useMemo(() => auditScript(auditBlocks, { skipId: activeId, ignore: ignoredIssues, layout: auditLayout }), [auditBlocks, activeId, ignoredIssues, auditLayout]);
  // Action density (skim risk): long action paragraphs, from the measured lines when known.
  const density = useMemo(() => actionDensity(blocks, lineMap), [blocks, lineMap]);
  const [densityMode, setDensityMode] = useState(false);
  const [densityIndex, setDensityIndex] = useState(-1); // which skim risk the stepper is on (-1: none yet)
  // Counts in the status bar and menu are open notes; resolved ones are in the drawer under Resolved.
  // Notes from reviewers (lib/reviewFeedback.js) are counted with them.
  // Final Draft export counts only your own notes: reviewers' notes never leave in an export.
  const ownNotes = useMemo(() => noteCounts(blocks), [blocks]);
  const { open: noteCount, resolved: resolvedNoteCount } = useMemo(() => {
    const theirs = feedbackCounts(blocks);
    return { open: ownNotes.open + theirs.open, resolved: ownNotes.resolved + theirs.resolved };
  }, [blocks, ownNotes]);
  // Format Doctor support line (lib/supportTips.js): decided when the report opens clean, or when a
  // fix in it resolves the last finding, and at most every 30 days. "Clean" means no findings at
  // all, ignored ones included: Ignore hides a finding, it doesn't resolve it.
  const [doctorTip, setDoctorTip] = useState(false);
  // The page check only applies to the blocks the current layout was made from.
  const scriptIsClean = useCallback((b) => auditScript(b, { skipId: activeId, layout: b === blocks ? layout : null }).length === 0, [activeId, blocks, layout]);
  const openDoctor = useCallback(() => {
    setDoctorTip(scriptIsClean(blocks) && claimTip(FORMAT_DOCTOR_TIP));
    setDoctorOpen(true);
  }, [blocks, scriptIsClean]);
  const closeDoctor = useCallback(() => {
    setDoctorOpen(false);
    setDoctorTip(false);
  }, []);
  const fixIssues = useCallback((all, { bulk = false, snapshot = bulk && 'Fix All' } = {}) => {
    // A row's Fix: anything with a fix. Fix All: only fixes with one right answer (never a time-of-day guess).
    const list = all.filter((it) => (bulk ? canFixAll : canFix)(it.kind));
    if (!list.length) return;
    if (snapshot && (bulk || list.length > 1)) autoSnapshotRef.current(snapshot, { force: true }); // Fix All, Add to all: the script as it was, first
    const next = applyFixes(blocks, list);
    set(next);
    if (doctorOpen && !doctorTip && scriptIsClean(next)) setDoctorTip(claimTip(FORMAT_DOCTOR_TIP));
    notify(list.length === 1 ? 'Fixed · Ctrl+Z to undo' : `Fixed ${list.length} elements · Ctrl+Z to undo`);
  }, [blocks, set, notify, doctorOpen, doctorTip, scriptIsClean]);
  const ignoreIssue = useCallback((it) => {
    setIgnoredIssues((prev) => new Set(prev).add(`${it.id}|${it.kind}`));
    notify('Ignored for this session');
  }, [notify]);

  const onMeasure = useCallback((changes) => {
    setLineMap((prev) => {
      let diff = false;
      for (const k in changes) if (prev[k] !== changes[k]) diff = true;
      return diff ? { ...prev, ...changes } : prev;
    });
  }, []);

  // ---- File actions ----
  const base = slugify(meta.title);
  const exportFountain = () => {
    download(`${base}.fountain`, toFountain({ meta, blocks }), 'text/plain;charset=utf-8');
    showExportToast(`${base}.fountain`);
  };
  // File → Final Draft opens Export Final Draft (ExportFdxModal): margin notes go out as Script Notes
  // only when "Include margin notes" is on (meta.fdxIncludeNotes, saved with the script, off by default).
  const [fdxOpen, setFdxOpen] = useState(false);
  const setFdxNotes = (on) => setMeta((m) => ({ ...m, fdxIncludeNotes: on }));
  const exportFDX = () => {
    download(`${base}.fdx`, toFDX({ meta, blocks }, { includeNotes: !!meta.fdxIncludeNotes }), 'application/xml;charset=utf-8');
    showExportToast(`${base}.fdx`);
  };
  const exportOutline = useCallback((kind) => {
    if (kind === 'csv') {
      const name = csvOutlineFileName(meta.title);
      download(name, outlineCsv(beats, { scenes: boardScenes, mode: actMode }), 'text/csv;charset=utf-8');
      notify(`Exported ${name}`);
    } else if (kind === 'md') {
      download(`${base}-outline.md`, beatsToMarkdown(beats, meta.title, actMode), 'text/markdown;charset=utf-8');
      notify('Exported outline .md');
    } else if (kind === 'fountain') {
      download(`${base}-outline.fountain`, beatsToFountain(beats, meta.title, actMode), 'text/plain;charset=utf-8');
      notify('Exported outline .fountain');
    }
  }, [base, beats, meta.title, actMode, boardScenes, notify]);

  // ---- Projects ----
  /** Show a stored project: script, title page, beats, Bible; fresh undo history; nothing unsaved. */
  const applyProject = useCallback((rec) => {
    projects.track(rec); // this tab's version of it: saves check it's still the stored one
    hintClock.current.openedAt = Date.now(); // a script just opened or imported: hints wait a minute
    const doc = toDoc(rec);
    hintClock.current.openedBlank = scriptIsBlank(doc.blocks);
    const m = { ...EMPTY_META, ...doc.meta };
    const bl = doc.blocks.length ? doc.blocks : [makeBlock('scene')];
    setMeta(m);
    reset(bl);
    setBeats(relinkSceneCards(doc.beats, bl)); // scene cards a replaced script left unlinked find their scenes again
    setCharacters(doc.characters);
    setStoryNotes(doc.storyNotes);
    setStoryDna(doc.storyDna);
    setProduction(doc.production);
    setRevisions(doc.revisions);
    setProjectLocked(doc.isLocked === true);
    setPlanFilter(EMPTY_PLAN_FILTER); // a scene filter belongs to the script it was set on
    setPlanFoldDue(true); // Breakdowns' fold is decided again for this script the next time Plan opens
    const newer = isNewerProject(rec);
    setNewerProject(newer);
    conflictQuiet.current.delete(rec.id); // reopening a script may ask about a folder conflict again
    extraRef.current = doc.extra || {};
    setIsLocked(doc.viewOnly === true || newer); // each script opens in its own saved Viewing state
    noteSession.current = null;
    setNoteId(null);
    setRestoreId(null);
    setCompareId(null);
    setCompareWithOpen(false);
    setCompareOther(null);
    setFind((f) => ({ ...f, open: false, query: '' }));
    setTableRead(null); // another script: reading stops (the player unmounts and silences the speech)
    setReadingId(null);
    setLineMap({});
    setSelectedChar(null);
    setActiveId(null);
    setProjectId(rec.id);
    setSaved({
      meta: m, blocks: bl, beats: doc.beats, characters: doc.characters, storyNotes: doc.storyNotes, storyDna: doc.storyDna,
      production: doc.production, revisions: doc.revisions, viewOnly: doc.viewOnly === true || newer, at: rec.updatedAt, ok: true,
    });
    projects.setActiveProjectId(rec.id);
    if (newer) setTimeout(() => notify(NEWER_PROJECT_MESSAGE, 8000), 0);
  }, [reset, notify]);

  /** Save what's open, then switch to project `id`. */
  const switchProject = useCallback(async (id) => {
    if (id === latest.current.projectId) {
      setDrawerOpen(false);
      return;
    }
    await flushSave();
    let rec = await projects.getProject(id);
    // Synced folder: a copy there that's newer (or the only copy) is the one to open.
    const there = await folderSync.readProject(id).catch(() => null);
    const fromFolder = !!there && (!rec || (there.updatedAt || 0) > (rec.updatedAt || 0));
    if (fromFolder) {
      folderSync.adopt(there.id, there.updatedAt);
      rec = await projects.importRecord(there);
    }
    if (!rec) {
      askPurgeRef.current?.(id); // not in this browser, and its file is gone from the folder
      return;
    }
    applyProject(rec);
    setDrawerOpen(false);
    const title = rec.title?.trim() || 'Untitled';
    notify(fromFolder ? `Opened “${title}” from ${folderSync.getState().folderName}` : `Switched to “${title}”`);
  }, [applyProject, flushSave, notify]);

  // A newer copy of the open script turned up in the folder at start-up (see the folder-sync effect).
  useLayoutEffect(() => {
    pullNewer.current = async (there) => {
      folderSync.adopt(there.id, there.updatedAt);
      const rec = await projects.importRecord(there);
      applyProject(rec);
      notify(`Loaded the newer copy of “${rec.title?.trim() || 'Untitled'}” from ${folderSync.getState().folderName}`);
    };
  });

  // ---- Folder sync: the folder's copy changed elsewhere, or a newer DraftLine saved it ----
  // folderSync didn't overwrite it (checkBeforeWrite); this browser's copy is saved. A conflict asks
  // which version to keep (the other becomes a snapshot); "Decide later" leaves the folder untouched
  // and doesn't ask again until the script is reopened.
  const [syncConflict, setSyncConflict] = useState(null); // { id, there }
  useLayoutEffect(() => {
    onFolderGuardRef.current = async (kind, id) => {
      if (conflictQuiet.current.has(id)) return;
      conflictQuiet.current.add(id);
      if (kind === 'newer') {
        notify(`A newer version of DraftLine saved this script in ${folderSync.getState().folderName || 'your folder'}, so it wasn’t overwritten. Your changes are saved in this browser; update DraftLine to bring the two together.`, 9000);
        return;
      }
      const there = await folderSync.readProject(id).catch(() => null);
      if (!there || latest.current.projectId !== id) {
        conflictQuiet.current.delete(id);
        return;
      }
      setSyncConflict({ id, there });
    };
  });
  const keepMyVersion = () => {
    const { there } = syncConflict;
    const theirs = createRevision(toDoc(there), { label: `Folder copy from ${new Date(there.updatedAt || Date.now()).toLocaleString()}`, pages: there.pages });
    folderSync.adopt(there.id, there.updatedAt); // the next save writes this version over it
    setRevisions((list) => addRevision(list, theirs)); // …and that save carries the folder's version as a snapshot
    setSyncConflict(null);
    conflictQuiet.current.delete(there.id);
    notify('Kept this version · the folder’s version is saved as a snapshot');
  };
  const useFolderVersion = async () => {
    const { there } = syncConflict;
    const s = latest.current;
    const mine = createRevision(s, { label: 'This browser’s version, before using the folder copy', pages: s.pages });
    const theirsList = Array.isArray(there.revisions) ? there.revisions : [];
    folderSync.adopt(there.id, there.updatedAt);
    const rec = await projects.importRecord({ ...there, revisions: [...theirsList, mine] });
    setSyncConflict(null);
    conflictQuiet.current.delete(there.id);
    applyProject(rec);
    notify('Opened the folder’s version · this browser’s version is saved as a snapshot');
  };

  /** Save what's open, store `doc` as a new project and open it. */
  const openAsNewProject = useCallback(async (doc, message) => {
    await flushSave();
    const rec = await projects.saveActiveProject(doc);
    applyProject(rec);
    folderSync.writeProject(rec, latest.current.fileOptions);
    setDrawerOpen(false);
    if (message) notify(message);
    return rec;
  }, [applyProject, flushSave, notify]);

  // ---- Another tab or window saved (or deleted) the open script ----
  // Nothing here can save over newer work: the library refuses a save whose version isn't the stored
  // one (projectStorage ConflictError), in the same transaction as the write. This part only reacts:
  //   nothing unsaved here → take the newer version in place (view, scroll and caret kept, no undo step);
  //   unsaved changes → ask which to keep (SyncConflictModal 'tab'); the other becomes a snapshot, and
  //     the choice is written only if the stored version is still the one shown (else: ask again);
  //   deleted there → Restore it, or let it go (said plainly when that drops unsaved changes);
  //   a closed tab's unsaved changes to a script deleted since (boot.orphans) → the same choice.
  const firstOrphan = (list) => (list?.length ? { kind: 'orphan', id: list[0].journal.id, title: list[0].journal.meta?.title, orphan: list[0], rest: list.slice(1) } : null);
  const [tabConflict, setTabConflict] = useState(() => firstOrphan(boot.orphans));
  const [tabBusy, setTabBusy] = useState(false);
  tabConflictRef.current = tabConflict;
  const composingRef = useRef(false); // an IME / phone keyboard is composing a word
  const userActs = useRef(0); // keys and presses so far (adoptFromOtherTab's caret never overrides a newer one)
  useEffect(() => {
    const on = () => { composingRef.current = true; };
    const off = () => { composingRef.current = false; };
    const act = () => { userActs.current += 1; };
    document.addEventListener('compositionstart', on, true);
    document.addEventListener('compositionend', off, true);
    document.addEventListener('keydown', act, true);
    document.addEventListener('pointerdown', act, true);
    return () => {
      document.removeEventListener('compositionstart', on, true);
      document.removeEventListener('compositionend', off, true);
      document.removeEventListener('keydown', act, true);
      document.removeEventListener('pointerdown', act, true);
    };
  }, []);
  /** Nothing in this tab that a newer version could replace: no unsaved change, save, word or field in progress. */
  const tabIsClean = () => {
    if (latest.current.dirty || savingRef.current > 0 || composingRef.current) return false;
    const a = document.activeElement;
    // A field outside the script (a production note, a day's note, a title) may hold typing not yet committed.
    return !(a && a !== document.body && a.matches?.('input, textarea, select, [contenteditable="true"]') && !a.closest('.sheet'));
  };
  /** The open document as the library takes it. */
  const currentDoc = () => {
    const s = latest.current;
    return {
      id: s.projectId, meta: s.meta, blocks: s.blocks, beats: s.beats, characters: s.characters, storyNotes: s.storyNotes, storyDna: s.storyDna,
      production: s.production, revisions: s.revisions, viewOnly: s.viewOnly, extra: s.extra, pages: s.pages, scenes: s.scenes,
    };
  };
  const adoptNoted = useRef(0);
  const pendingCaret = useRef(null); // { caret, acts }: a caret waiting to be put back (adoptFromOtherTab)
  /** Show `rec` (another tab's newer save of the open script) in place: same view, scroll, zoom and caret. */
  const adoptFromOtherTab = useCallback((rec, { quiet = false } = {}) => {
    rebaselineAuto.current = true;
    if (isNewerProject(rec)) {
      applyProject(rec); // a newer DraftLine's format: opened read-only, as any time
      return;
    }
    const a = document.activeElement;
    // Several saves can arrive before this tab draws again (a background tab draws nothing): the
    // caret on screen is then the one the last version's text left at its end, not the writer's.
    // Until the writer acts, the caret still waiting to go back is the one to keep.
    const waiting = pendingCaret.current?.acts === userActs.current ? pendingCaret.current.caret : null;
    const caret = waiting || (a?.matches?.('.sheet textarea[data-id]')
      ? { id: a.dataset.id, part: a.dataset.part ?? null, start: a.selectionStart, end: a.selectionEnd } : null);
    projects.track(rec);
    folderSync.adopt(rec.id, rec.updatedAt); // the folder copy that tab wrote is in step, not a conflict
    const doc = toDoc(rec);
    const m = { ...EMPTY_META, ...doc.meta };
    const bl = doc.blocks.length ? doc.blocks : [makeBlock('scene')];
    const acts = userActs.current;
    // Applied now, in the same task as the check that found this tab clean: a key pressed a moment
    // later lands on this version, never on the older one about to be replaced (which would lose it).
    flushSync(() => {
      setMeta(m);
      reset(bl); // the other tab's version replaces the history here too: no undo back into the older one
      setBeats(relinkSceneCards(doc.beats, bl));
      setCharacters(doc.characters);
      setStoryNotes(doc.storyNotes);
      setStoryDna(doc.storyDna);
      setProduction(doc.production);
      setRevisions(doc.revisions);
      setProjectLocked(doc.isLocked === true);
      extraRef.current = doc.extra || {};
      setIsLocked(doc.viewOnly === true);
      setSaved({
        meta: m, blocks: bl, beats: doc.beats, characters: doc.characters, storyNotes: doc.storyNotes, storyDna: doc.storyDna,
        production: doc.production, revisions: doc.revisions, viewOnly: doc.viewOnly === true, at: rec.updatedAt, ok: true,
      });
    });
    clearJournal(LOCAL, TAB_ID);
    const mine = caret ? { caret, acts } : null;
    pendingCaret.current = mine;
    if (caret) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (pendingCaret.current !== mine) return; // a later save took over the same caret
        pendingCaret.current = null;
        if (userActs.current !== acts) return; // the writer has moved the caret or typed since: theirs stands
        const el = document.querySelector(`.sheet textarea[data-id="${CSS.escape(caret.id)}"]${caret.part != null ? `[data-part="${CSS.escape(caret.part)}"]` : ''}`);
        if (!el) return;
        el.focus({ preventScroll: true });
        const n = el.value.length;
        el.setSelectionRange(Math.min(caret.start, n), Math.min(caret.end, n));
      }));
    }
    // One quiet note, however many saves arrive in a row.
    if (!quiet && Date.now() - adoptNoted.current > 10000) notify('Updated with changes from another tab');
    if (!quiet) adoptNoted.current = Date.now();
  }, [applyProject, notify, reset]);

  /** Has another tab saved or deleted the open script since this tab last had it? React to it. */
  const checking = useRef(false);
  const checkOtherTabs = async () => {
    if (checking.current) return;
    checking.current = true;
    let again = false;
    try {
      const id = latest.current.projectId;
      const stored = await projects.getProject(id).catch(() => undefined);
      if (stored === undefined || latest.current.projectId !== id) return; // storage unreadable, or switched away
      const open = tabConflictRef.current;
      if (open && open.id === id) {
        // A choice is on screen: keep it about what's stored now (a third tab may have saved meanwhile).
        if (!stored && open.kind === 'changed') setTabConflict({ kind: 'deleted', id, title: open.title });
        else if (stored && open.kind === 'changed' && revisionOf(stored) !== open.seen) setTabConflict({ ...open, stored, seen: revisionOf(stored) });
        else if (stored && open.kind === 'deleted') setTabConflict({ kind: 'changed', id, stored, seen: revisionOf(stored), title: stored.title });
        return;
      }
      const base = projects.baseOf(id);
      if (!stored) {
        if (base) setTabConflict({ kind: 'deleted', id, title: latest.current.meta.title });
        return;
      }
      if (revisionOf(stored) === base) return;
      if (tabIsClean()) adoptFromOtherTab(stored);
      else if (latest.current.dirty) setTabConflict({ kind: 'changed', id, stored, seen: revisionOf(stored), title: stored.title });
      else again = true; // a field mid-edit, a word mid-composition or a save in flight: look again shortly
    } finally {
      checking.current = false;
    }
    if (again) setTimeout(() => checkRef.current?.(), 400);
  };
  const checkRef = useRef(null);
  checkRef.current = checkOtherTabs;
  useLayoutEffect(() => {
    onTabConflictRef.current = (e, id) => {
      if (tabConflictRef.current?.id === id) return;
      if (e.kind === 'deleted') setTabConflict({ kind: 'deleted', id, title: latest.current.meta.title });
      else setTabConflict({ kind: 'changed', id, stored: e.stored, seen: revisionOf(e.stored), title: e.stored?.title });
    };
  });
  // Hear other tabs' saves (and tell them ours: every write the library makes), and look again
  // whenever this tab comes back into view, in case a message was missed.
  useEffect(() => {
    const tabs = createTabSync({
      tabId: TAB_ID,
      onMessage: (m) => {
        if (m.id === latest.current.projectId) checkRef.current?.();
        setLibraryRev((n) => n + 1); // an open Projects list shows the change
      },
    });
    const off = projects.subscribe((m) => tabs.announce(m.type, m.id, m.revision));
    const onShow = () => {
      if (document.visibilityState === 'visible') checkRef.current?.();
    };
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('focus', onShow);
    return () => {
      off();
      tabs.close();
      document.removeEventListener('visibilitychange', onShow);
      window.removeEventListener('focus', onShow);
    };
  }, []);

  /** After a choice is saved: this is the open document, and nothing is unsaved. */
  const markResolved = (rec, doc) => {
    setRevisions(rec.revisions);
    setSaved({
      meta: doc.meta, blocks: doc.blocks, beats: doc.beats, characters: doc.characters, storyNotes: doc.storyNotes, storyDna: doc.storyDna,
      production: doc.production, revisions: rec.revisions, viewOnly: doc.viewOnly, at: rec.updatedAt, ok: true,
    });
    clearJournal(LOCAL, TAB_ID);
    folderSync.writeProject(rec, latest.current.fileOptions);
  };
  /** A choice couldn't be written: why, and the dialog stays (both versions are still where they were). */
  const resolveFailed = (e, c) => {
    if (e?.name === 'ConflictError') {
      if (e.kind === 'deleted') setTabConflict({ kind: 'deleted', id: c.id, title: c.title });
      else setTabConflict({ kind: 'changed', id: c.id, stored: e.stored, seen: revisionOf(e.stored), title: e.stored?.title || c.title });
      notify('It changed again in another tab, so nothing was overwritten. Choose again.', 6000);
    } else {
      notify('Couldn’t save that choice, so nothing was changed. Both versions are still here.', 6000);
    }
  };
  const resolveTabKeepMine = async () => {
    const c = tabConflict;
    if (!c || tabBusy) return;
    setTabBusy(true);
    try {
      if (c.kind === 'orphan') {
        const j = c.orphan.journal;
        await projects.restoreDeleted({ ...j, id: j.id });
        try { LOCAL?.removeItem(c.orphan.key); } catch { /* ignore */ }
        setTabConflict(firstOrphan(c.rest));
        setLibraryRev((n) => n + 1);
        notify(`Restored “${j.meta?.title?.trim() || 'Untitled'}” with the closed tab’s changes · it’s in Projects`);
        return;
      }
      const doc = currentDoc();
      if (c.kind === 'deleted') {
        const rec = await projects.restoreDeleted(doc);
        setTabConflict(null);
        markResolved(rec, doc);
        notify(`Restored “${rec.title?.trim() || 'Untitled'}”`);
        return;
      }
      const label = `Other tab’s version · ${new Date(c.stored?.updatedAt || Date.now()).toLocaleString()}`;
      const rec = await projects.saveActiveProject(doc, { expect: c.seen, snapshotPrevious: label });
      setTabConflict(null);
      markResolved(rec, doc);
      notify('Kept this version · the other tab’s version is saved as a snapshot');
    } catch (e) {
      resolveFailed(e, c);
    } finally {
      setTabBusy(false);
    }
  };
  const resolveTabUseTheirs = async () => {
    const c = tabConflict;
    if (!c || tabBusy) return;
    setTabBusy(true);
    try {
      if (c.kind === 'orphan') {
        try { LOCAL?.removeItem(c.orphan.key); } catch { /* ignore */ }
        setTabConflict(firstOrphan(c.rest));
        notify('Discarded the closed tab’s changes');
        return;
      }
      if (c.kind === 'deleted') {
        // Let it go: open another script (or a new one); nothing is written for the deleted one.
        const next = (await projects.getAllProjects())[0];
        projects.forget(c.id);
        setTabConflict(null);
        if (next) applyProject(next);
        else applyProject(await projects.saveActiveProject(blankDoc()));
        notify(`“${c.title?.trim() || 'Untitled'}” is gone · opened “${(next?.title || 'Untitled').trim() || 'Untitled'}”`);
        return;
      }
      const doc = currentDoc();
      const label = `This tab’s version, before using the other tab’s · ${new Date().toLocaleString()}`;
      const rec = await projects.keepStoredWithSnapshot(c.id, doc, { expect: c.seen, label });
      setTabConflict(null);
      adoptFromOtherTab(rec, { quiet: true });
      notify('Opened the other tab’s version · this tab’s version is saved as a snapshot');
    } catch (e) {
      resolveFailed(e, c);
    } finally {
      setTabBusy(false);
    }
  };

  const newScript = async (title = 'Untitled') => {
    await openAsNewProject(blankDoc(title), `New script “${title}” · your other scripts are in Projects`);
    if (view === 'board') setView('page');
    requestAnimationFrame(() => document.querySelector('.sheet .el-input')?.focus());
  };

  // The sample opens as its own project. If the script that was open holds nothing the writer made
  // (a first visit's blank Untitled, say), the sample takes its place instead of leaving it empty in Projects.
  const loadSample = async () => {
    const s = latest.current;
    const replace = !projectLocked && projectUntouched(s);
    await openAsNewProject(sampleDoc(), replace ? 'Opened the sample script, The Last Ferry' : 'Sample script added to your Projects');
    hintToolUsed('sample');
    if (!replace) return;
    await projects.deleteProject(s.projectId).catch(() => null);
    await folderSync.removeProject(s.projectId).catch(() => null); // a linked folder's copy would bring it back
    setLibraryRev((n) => n + 1);
  };

  // ---- Scene Board → script: moving a scene card moves its scene (one undo step) ----
  const moveCard = (id, act, index) => {
    const s = latest.current;
    const r = moveCardStep(s.beats, s.blocks, id, act, index);
    if (!r.scriptMoved) {
      setBeats(r.beats); // your own cards, or a move that keeps the scene order: board only
      return;
    }
    // Script and board change together, at once, with no confirm step; Ctrl+Z / Ctrl+Shift+Z
    // take both back and forth.
    set(r.blocks, null, {
      undo: () => setBeats(r.undoBeats(latest.current.beats)),
      redo: () => setBeats(r.redoBeats(latest.current.beats)),
    });
    setBeats(r.beats);
    notify(`Moved ${r.heading} in the script · Ctrl+Z to undo`);
  };

  // ---- Scenes list ⋯ menu: Cut / Copy / Paste / Duplicate / Delete Scene (lib/sceneOps.js, sceneMenu.js) ----
  // The scene clipboard is this session's own (no system clipboard, nothing stored):
  //   { kind: 'copy', projectId, sceneId, heading, blocks }  a snapshot taken at Copy, pasteable again and again
  //   { kind: 'cut',  projectId, sceneId, heading }          a mark only: nothing moves until Paste, which moves
  //                                                          the scene as it is by then (another tab's edits included)
  // Every command is one undo step that carries the script, the Scene Board's generated card titles and, for a
  // same-project copy, the new scene's Plan breakdown, so Ctrl+Z / Ctrl+Shift+Z take all of it back and forth.
  const [sceneClip, setSceneClipState] = useState(null);
  const sceneClipRef = useRef(null);
  const setSceneClip = (v) => {
    sceneClipRef.current = v;
    setSceneClipState(v);
  };
  /** Script (and, where given, Plan) change as one undo step, with the cards' generated titles renumbered. */
  const commitSceneEdit = (nextBlocks, { production: nextProd = null, cardMove = null, toast }) => {
    const s = latest.current;
    const beforeBlocks = s.blocks;
    let slices = null;
    if (nextProd && nextProd !== s.production) {
      const parts = changedParts(s.production, nextProd);
      if (partsChanged(parts)) slices = { before: sliceOf(s.production, parts), after: sliceOf(nextProd, parts) };
    }
    // A moved scene's card follows it (cardMove, sceneSync.placeCardForMovedScene): put back / put again by moveBeat,
    // so the undo is exact even if other cards were edited since.
    const renumber = (bl, to = null) => setBeats((cur) => renumberSceneCards(to ? moveBeat(cur, cardMove.id, to.act, to.index) : cur, bl));
    set(nextBlocks, null, {
      undo: () => {
        if (slices) setProduction((p) => applySlice(p, slices.before));
        renumber(beforeBlocks, cardMove?.from);
        notify('Undone');
      },
      redo: () => {
        if (slices) setProduction((p) => applySlice(p, slices.after));
        renumber(nextBlocks, cardMove?.to);
        notify('Redone');
      },
    });
    if (slices) setProduction((p) => applySlice(p, slices.after));
    renumber(nextBlocks, cardMove?.to);
    notify(toast);
  };
  /** After a move: the note when the scene's card sits in a different act from the scene it now follows. */
  const actNoteFor = (sceneId, nextBlocks) => {
    const ids = nextBlocks.filter((b) => b.type === 'scene').map((b) => b.id);
    const list = sceneActs(ids, latest.current.beats, actMode);
    const k = ids.indexOf(sceneId);
    const me = list[k];
    const prev = list[k - 1];
    return me?.own && prev?.label && prev.label !== me.label ? ` · its card stays in ${me.label} on the Board` : '';
  };
  const focusSceneRow = (id) => requestAnimationFrame(() => requestAnimationFrame(() => {
    document.querySelector(`.nav-item[data-scene="${id}"]`)?.focus();
  }));
  const runSceneCommand = (cmd, sceneId) => {
    const s = latest.current;
    const head = (id) => s.blocks.find((b) => b.id === id)?.text?.trim() || 'Untitled scene';
    const num = (id, bl = s.blocks) => sceneNumbersOf(bl)[id];
    if (cmd === 'copy') {
      const blocks = sceneBlocks(s.blocks, sceneId);
      if (!blocks) return;
      setSceneClip({ kind: 'copy', projectId: s.projectId, sceneId, heading: head(sceneId), blocks });
      notify(`Copied scene ${num(sceneId)} · Paste Scene puts it after any scene`);
      return;
    }
    if (isLocked) { notifyLocked(); return; }
    if (cmd === 'cut') {
      const clip = sceneClipRef.current;
      if (clip?.kind === 'cut' && clip.sceneId === sceneId && clip.projectId === s.projectId) {
        setSceneClip(null);
        notify('Cut cancelled');
        return;
      }
      if (!sceneBlocks(s.blocks, sceneId)) return;
      setSceneClip({ kind: 'cut', projectId: s.projectId, sceneId, heading: head(sceneId) });
      notify(`Cut scene ${num(sceneId)} · choose Paste Scene where it should go`);
      return;
    }
    if (cmd === 'duplicate') {
      const chunk = sceneBlocks(s.blocks, sceneId);
      if (!chunk) return;
      const copy = freshCopy(chunk, { notes: 'current' });
      const next = insertScene(s.blocks, copy, sceneId);
      commitSceneEdit(next, {
        production: copyBreakdown(s.production, sceneId, copy[0].id),
        toast: `Duplicated as scene ${num(copy[0].id, next)} · Ctrl+Z to undo`,
      });
      return;
    }
    if (cmd === 'delete') {
      const list = s.blocks.filter((b) => b.type === 'scene');
      const k = list.findIndex((b) => b.id === sceneId);
      const next = removeScene(s.blocks, sceneId);
      if (!next) return;
      const n = num(sceneId);
      const clip = sceneClipRef.current;
      if (clip?.kind === 'cut' && clip.sceneId === sceneId) setSceneClip(null);
      commitSceneEdit(next, {
        toast: list.length === 1
          ? 'Deleted the only scene · a blank scene is left · Ctrl+Z to undo'
          : `Deleted scene ${n} · its Board card, Plan breakdown and shooting day wait in case you undo · Ctrl+Z to undo`,
      });
      const near = list[k + 1] || list[k - 1];
      if (near) focusSceneRow(near.id);
      return;
    }
    if (cmd === 'paste') {
      const clip = sceneClipRef.current;
      if (!clip) return;
      const afterId = sceneId; // null: before the first scene (the Title Page row)
      if (afterId !== null && !s.blocks.some((b) => b.id === afterId && b.type === 'scene')) {
        notify('That scene is no longer in the script · pick another to paste after');
        return;
      }
      if (clip.kind === 'cut') {
        if (clip.projectId !== s.projectId) { notify('A cut scene moves within its own script · copy it to use it here'); return; }
        const source = s.blocks.find((b) => b.id === clip.sceneId && b.type === 'scene');
        if (!source) {
          setSceneClip(null);
          notify('The scene you cut is no longer in the script · cut cancelled');
          return;
        }
        const next = moveSceneAfter(s.blocks, clip.sceneId, afterId);
        if (next === null) { notify('That scene is no longer in the script · pick another to paste after'); return; }
        setSceneClip(null);
        if (next === s.blocks) { notify(`Scene ${num(clip.sceneId)} is already there`); return; }
        // The card follows the scene when that is unambiguous; otherwise it stays, and the toast says so.
        const placed = placeCardForMovedScene(s.beats, next, clip.sceneId);
        const act = placed.move ? actLabelFor(placed.move.to.act, actMode) : null;
        const note = placed.move
          ? (placed.move.from.act !== placed.move.to.act ? ` · its card moved to ${act} on the Board` : '')
          : actNoteFor(clip.sceneId, next);
        commitSceneEdit(next, {
          cardMove: placed.move,
          toast: `Moved scene ${num(clip.sceneId)} to scene ${num(clip.sceneId, next)}${note} · Ctrl+Z to undo`,
        });
        focusSceneRow(clip.sceneId);
        return;
      }
      const same = clip.projectId === s.projectId;
      const copy = freshCopy(clip.blocks, { notes: same ? 'current' : 'none' });
      const next = insertScene(s.blocks, copy, afterId);
      if (!next) return;
      commitSceneEdit(next, {
        production: same ? copyBreakdown(s.production, clip.sceneId, copy[0].id) : null,
        toast: `Pasted as scene ${num(copy[0].id, next)}${same ? '' : ' · script only'} · Ctrl+Z to undo`,
      });
      focusSceneRow(copy[0].id);
    }
  };
  const sceneMenuFor = (sceneId) => {
    const s = latest.current;
    const scene = sceneId === null ? null : { id: sceneId };
    if (sceneId === null && (!sceneClipRef.current || isLocked)) return []; // the Title Page row only ever offers Paste
    return sceneMenuItems({
      scene, clipboard: sceneClipRef.current, projectId: s.projectId, editable: !isLocked, mac: IS_MAC,
      run: (cmd) => runSceneCommand(cmd, sceneId),
    });
  };

  // ---- Rename a character everywhere (one undo step) ----
  const [renameFrom, setRenameFrom] = useState(null); // the name being renamed, while the review is open
  const [revealBio, setRevealBio] = useState(null); // { id } — a bio the Characters drawer should open to
  const [glossaryTerm, setGlossaryTerm] = useState(null); // { id } — a term Story Bible → Glossary should open
  /** An ⓘ (DNA, Characters → Bios) or a Format Doctor chip: Story Bible → Glossary, at that term. */
  const openGlossary = useCallback((id) => {
    setBibleTab('glossary');
    setDock('bible');
    setGlossaryTerm({ id });
  }, []);
  /** Cue bio card → "Edit in Bios →": Characters, Bios tab, that character's card open. */
  const editBio = useCallback((id) => {
    setCharacterTab('bios');
    setDock('characters');
    setRevealBio({ id });
  }, []);
  const renameSource = useMemo(
    () => ({ blocks, beats, characters, storyNotes, storyDna }),
    [blocks, beats, characters, storyNotes, storyDna],
  );
  const renameCharacterEverywhere = (oldName, newName, categories) => {
    const s = latest.current;
    const before = { blocks: s.blocks, beats: s.beats, characters: s.characters, storyNotes: s.storyNotes, storyDna: s.storyDna };
    const { project: after, changed, total } = renameCharacter(before, oldName, newName, categories);
    if (!total) return;
    const applyAux = (direction) => {
      const cur = latest.current;
      const next = revertRename(
        { beats: cur.beats, characters: cur.characters, storyNotes: cur.storyNotes, storyDna: cur.storyDna }, changed, direction,
      );
      setBeats(next.beats);
      setCharacters(next.characters);
      setStoryNotes(next.storyNotes);
      setStoryDna(next.storyDna);
    };
    // The script step carries the board / Bible changes, so one Ctrl+Z undoes everything.
    const castNumbersOf = (dir) => {
      const cur = latest.current.production.castNumbers;
      return dir === 'undo' ? renameCastNumber(cur, newName, oldName) : renameCastNumber(cur, oldName, newName);
    };
    const budgetRename = (() => { // the character's budget lines (lib/budget.js), as undo slices
      const prod = s.production;
      const next = renameCast(prod, oldName, newName);
      const { budget } = changedParts(prod, next);
      if (!budget) return {};
      const only = { sceneIds: [], elementIds: [], budget, locations: null };
      return { before: sliceOf(prod, only), after: sliceOf(next, only) };
    })();
    set(after.blocks === before.blocks ? before.blocks.slice() : after.blocks, null, {
      undo: () => {
        applyAux('undo');
        if (latest.current.production.castNumbers) setProduction((p) => ({ ...p, castNumbers: castNumbersOf('undo') }));
        if (budgetRename.before) setProduction((p) => applySlice(p, budgetRename.before));
      },
      redo: () => {
        applyAux('redo');
        if (latest.current.production.castNumbers) setProduction((p) => ({ ...p, castNumbers: castNumbersOf('redo') }));
        if (budgetRename.after) setProduction((p) => applySlice(p, budgetRename.after));
      },
    });
    setBeats(after.beats);
    setCharacters(after.characters);
    setStoryNotes(after.storyNotes);
    setStoryDna(after.storyDna);
    const oldCue = oldName.trim().toUpperCase();
    renameVoice(latest.current.projectId, oldCue, newName); // Table Read's voice choice follows the name (this device)
    // A fixed cast number, and the character's budget lines, go with it (part of this rename's undo
    // step: set before it above). Budget lines are put back exactly, as slices (lib/productionData.js).
    const castBefore = s.production.castNumbers;
    const castAfter = renameCastNumber(castBefore, oldName, newName);
    if (castAfter !== castBefore) setProduction((p) => ({ ...p, castNumbers: castAfter }));
    if (budgetRename.after) setProduction((p) => applySlice(p, budgetRename.after));
    setSelectedChar((c) => (c && c.toUpperCase() === oldCue ? newName.trim().toUpperCase() : c));
    setRenameFrom(null);
    notify(`Renamed ${oldName.trim()} → ${newName.trim()} · ${total} ${total === 1 ? 'change' : 'changes'} · Ctrl+Z to undo`);
  };

  // ---- Backup (.draftline): the whole project, restorable with nothing lost ----
  const downloadBackup = (rec) => {
    const name = backupFileName(rec.title);
    download(name, serializeBackup(rec, { actMode, dictionary: dictOverrides, appVersion: pkg.version }), BACKUP_MIME);
    showExportToast(name);
    setLastBackups((cur) => recordBackup(globalThis.localStorage, rec.id, Date.now(), cur));
  };

  /** Back up the open project: saved first, so the file matches what's on screen. */
  const backupProject = async () => {
    // Firefox asks for protected storage with a permission bar, so it's asked here, on a click.
    requestPersistence({ family: BROWSER_FAMILY, fromClick: true, local: globalThis.localStorage });
    const s = latest.current;
    const live = {
      id: s.projectId, meta: s.meta, blocks: s.blocks, beats: s.beats, characters: s.characters,
      storyNotes: s.storyNotes, storyDna: s.storyDna, production: s.production, revisions: s.revisions, pages: s.pages, scenes: s.scenes,
    };
    // If storage is blocked the save fails, but the backup is still made from what's open.
    const rec = (await saveNow().catch(() => null)) || toRecord(live);
    downloadBackup(rec);
  };

  // ---- Share a Copy (File → Share a Copy…): an editable .draftline with only the parts ticked in the
  // dialog (lib/shareCopy.js). It leaves Backup Project, its history and its reminder alone. ----
  const [shareRec, setShareRec] = useState(null);
  const openShare = async () => {
    const s = latest.current;
    const live = {
      id: s.projectId, meta: s.meta, blocks: s.blocks, beats: s.beats, characters: s.characters,
      storyNotes: s.storyNotes, storyDna: s.storyDna, production: s.production, revisions: s.revisions, pages: s.pages, scenes: s.scenes,
    };
    setShareRec((await saveNow().catch(() => null)) || toRecord(live));
  };
  const downloadShare = (parts) => {
    const rec = shareRec;
    setShareRec(null);
    const name = backupFileName(`${rec.title || 'Untitled'} shared copy`);
    download(name, serializeSharedCopy(rec, parts, { actMode, appVersion: pkg.version }), BACKUP_MIME);
    showExportToast(name);
  };

  // ---- Compare with… (File menu): another script in the library, a snapshot, or a .draftline file, read-only ----
  // The library is read from storage (never changed), the open script only supplies its blocks, and a
  // chosen file is parsed in memory and dropped when the window closes: nothing is added to Projects.
  const loadCompareChoices = useCallback(async () => {
    const s = latest.current;
    const library = await projects.getAllProjects();
    return sortForCompare(s.blocks, s.projectId, library);
  }, []);

  // ---- Selective restore inside Compare (components/SnapshotCompare.jsx, lib/selectiveRestore.js) ----
  // One whole element, or one whole deleted scene, from the other side into the open script: script text only,
  // one undo step each. Board, Plan, schedule, budget, title page, Story Bible and notes are never touched.
  const compareRestore = useMemo(() => ({
    blocked: isLocked ? 'you are Viewing. Turn Editing back on to change the script.' : projectLocked ? 'this script is locked. Unlock it in Projects to change it.' : null,
    // The one evidence a deleted scene was ever part of THIS project: a snapshot of it that has the heading.
    historyFor: (sceneId) => {
      for (let i = allSnapshots.length - 1; i >= 0; i--) {
        const r = allSnapshots[i];
        if (Array.isArray(r.script) && r.script.some((b) => b.id === sceneId && b.type === 'scene')) return r.label;
      }
      return null;
    },
    waitingFor: (sceneId) => waitingUnder(sceneId, { production, beats }),
    apply: (fn) => {
      const s = latest.current;
      if (s.viewOnly || s.projectLocked) return { error: 'The script can’t be changed right now.' };
      const r = fn(s.blocks);
      if (!r || r.error || !r.blocks || r.blocks === s.blocks) return r || { error: 'Nothing was changed.' };
      endNoteEditing();
      set(r.blocks);
      return r;
    },
    undo: () => undo(),
  }), [isLocked, projectLocked, allSnapshots, production, beats, set, undo, endNoteEditing]);

  // ---- Bring in Notes… (File menu): reviewers' margin notes from a returned copy (lib/reviewFeedback.js) ----
  // The returned copy is only read. What is written is `reviewNotes` on elements that exist here, in one undo step.
  const openBringIn = useCallback(() => {
    if (isLocked) { notifyLocked(); return; }
    if (projectLocked) { notify('This script is locked — unlock it (the padlock in Projects) to bring in notes'); return; }
    endNoteEditing();
    setBringInOpen(true);
  }, [isLocked, projectLocked, notifyLocked, notify, endNoteEditing]);
  const applyBringIn = useCallback((items) => {
    const r = applyImport(latest.current.blocks, items);
    if (r.added + r.updated > 0) set((prev) => applyImport(prev, items).blocks);
    return { added: r.added, updated: r.updated };
  }, [set]);
  const reviewResolve = useCallback((id, key) => set((prev) => resolveReview(prev, id, key)), [set]);
  const reviewReopen = useCallback((id, key) => set((prev) => reopenReview(prev, id, key)), [set]);
  const reviewRemove = useCallback((id, key) => {
    set((prev) => removeReview(prev, id, key));
    notify('Reviewer note removed · you can undo this');
  }, [set, notify]);

  // ---- Snapshots (Revisions): labelled checkpoints of the whole project, kept with it ----
  const takeSnapshot = useCallback((label) => {
    const s = latest.current;
    const rev = createRevision(s, { label, pages: s.pages });
    setRevisions((list) => addRevision(list, rev));
    setSnapshotPrompt(false);
    notify(`Snapshot saved · “${rev.label}”`);
    // Synced folder: also <folder>/Snapshots/<slug>_<YYYY-MM-DD_HHmm>.draftline
    folderSync.writeSnapshot(rev, { id: s.projectId, title: s.meta.title, createdAt: s.createdAt }, s.fileOptions)
      .then((path) => path && notify(`Snapshot saved · “${rev.label}” · ${folderSync.getState().folderName}/${path}`));
    return rev;
  }, [notify]);

  // ---- Automatic snapshots (folderSync.js AUTO_SNAPSHOT_*): with a folder linked, every 15 minutes
  // if the script changed since the last one, and always just before something that replaces a lot
  // at once — an import, Format Doctor Fix All, deleting a script. Files in <folder>/Snapshots,
  // marked automatic; each script keeps its newest 15 of them (yours are never trimmed). ----
  const autoBaseline = useRef(null); // { projectId, parts } as of the last automatic snapshot (or opening)
  /**
   * Write one automatic snapshot of the open script now. `reason` labels it; `force` writes it even
   * if nothing changed (the pre-destructive ones). The project's state is copied before this
   * returns, so whatever runs next can't reach into it. Resolves the file's path, or null.
   */
  const autoSnapshot = useCallback(async (reason, { force = false } = {}) => {
    const s = latest.current;
    if (!force && !changedSince(autoBaseline.current, s)) return null;
    const label = reason ? `Auto · before ${reason}` : 'Auto-snapshot';
    if (!sync.active) {
      // In this browser (localSnapshots.js). An interval snapshot waits for a real change: MIN_CHANGE_CHARS of
      // script, or anything outside the script (Scene Board, Bible, Plan, title page).
      const base = autoBaseline.current;
      if (!force && base?.projectId === s.projectId) {
        const elsewhere = partsOf(s).slice(1).some((x, i) => x !== base.parts[i + 1]);
        if (!elsewhere && scriptChange(base.parts[0], s.blocks) < MIN_CHANGE_CHARS) return null;
      }
      const rev = { ...createRevision(s, { label, pages: s.pages }), auto: true, ...(reason ? { reason } : {}) };
      autoBaseline.current = { projectId: s.projectId, parts: partsOf(s) };
      const ok = await localSnaps.add(s.projectId, rev).then(() => true, () => false);
      if (ok) setAutoSnapCount((n) => n + 1);
      return ok ? rev.id : null;
    }
    const rev = createRevision(s, { label, pages: s.pages });
    autoBaseline.current = { projectId: s.projectId, parts: partsOf(s) };
    const { path } = await folderSync.writeAutoSnapshot(rev, { id: s.projectId, title: s.meta.title, createdAt: s.createdAt }, s.fileOptions)
      .catch(() => ({ path: null }));
    if (path) setAutoSnapCount((n) => n + 1);
    return path;
  }, [sync.active]);
  // Opening a script is the baseline: the first automatic snapshot comes after you change something.
  useEffect(() => {
    autoBaseline.current = { projectId, parts: partsOf(latest.current) };
  }, [projectId]);
  // Another tab's version taken in place is the baseline too: the tab that wrote it takes the snapshot, not this one.
  useEffect(() => {
    if (!rebaselineAuto.current) return;
    rebaselineAuto.current = false;
    autoBaseline.current = { projectId: latest.current.projectId, parts: partsOf(latest.current) };
  });
  const autoSnapshotRef = useRef(autoSnapshot);
  useEffect(() => {
    autoSnapshotRef.current = autoSnapshot;
  });
  useEffect(() => {
    const t = setInterval(() => autoSnapshotRef.current(null), AUTO_SNAPSHOT_INTERVAL_MS);
    return () => clearInterval(t);
  }, []);

  const deleteSnapshot = useCallback((id) => {
    const s = latest.current;
    const rev = getRevision(s.revisions, id) || getRevision(s.folderSnaps, id) || getRevision(s.localAutos, id);
    setRevisions((list) => removeRevision(list, id));
    if (getRevision(s.localAutos, id)) {
      localSnaps.remove(s.projectId, id).catch(() => {});
      setLocalAutos((l) => ({ ...l, list: l.list.filter((r) => r.id !== id) }));
    }
    // Its file in <folder>/Snapshots goes too — otherwise it would come back as a folder snapshot.
    folderSync.removeSnapshot(id, s.projectId).then(() => {
      setFolderSnaps((f) => ({ ...f, list: f.list.filter((x) => x.rev.id !== id) }));
    });
    if (rev) notify(`Deleted snapshot “${rev.label}”`);
  }, [notify]);

  /** Put snapshot `id` back (one undo step), first snapshotting what's on screen if `keepCurrent`. */
  const restoreSnapshot = useCallback((id, keepCurrent) => {
    const s = latest.current;
    // …or a file in <folder>/Snapshots, or an automatic snapshot kept in this browser
    const rev = getRevision(s.revisions, id) || getRevision(s.folderSnaps, id) || getRevision(s.localAutos, id);
    setRestoreId(null);
    if (!rev) return;
    if (s.projectLocked) {
      notify('This script is locked — unlock it (the padlock in Projects) to restore a snapshot over it');
      return;
    }
    endNoteEditing();
    let list = s.revisions;
    if (keepCurrent) {
      const before = createRevision(s, { label: `Before restoring “${rev.label}”`, pages: s.pages });
      list = addRevision(list, before);
      folderSync.writeSnapshot(before, { id: s.projectId, title: s.meta.title, createdAt: s.createdAt }, s.fileOptions);
    }
    const doc = revisionToDoc(rev);
    const before = { meta: s.meta, beats: s.beats, characters: s.characters, storyNotes: s.storyNotes, storyDna: s.storyDna, production: s.production };
    const after = {
      meta: { ...EMPTY_META, ...doc.meta }, beats: doc.beats, characters: doc.characters, storyNotes: doc.storyNotes, storyDna: doc.storyDna,
      // A snapshot from before planning existed leaves today's breakdowns alone.
      production: rev.production ? doc.production : s.production,
    };
    const applyParts = (x) => {
      setMeta(x.meta);
      setBeats(x.beats);
      setCharacters(x.characters);
      setStoryNotes(x.storyNotes);
      setStoryDna(x.storyDna);
      setProduction(x.production);
    };
    // The script step carries the rest, so Ctrl+Z takes the whole restore back at once.
    set(doc.blocks.length ? doc.blocks : [makeBlock('scene')], null, { undo: () => applyParts(before), redo: () => applyParts(after) });
    applyParts(after);
    setRevisions(list);
    setSelectedChar(null);
    setNoteId(null);
    notify(`Restored “${rev.label}”${keepCurrent ? ' · your previous draft is saved as a snapshot' : ''} · Ctrl+Z to undo`);
  }, [set, notify, endNoteEditing]);

  /**
   * Restore a .draftline backup as a project (never overwriting one) and open it. Resolves
   * true, or with the reason it couldn't (shown in the Import dialog; toasted when `toastErrors`).
   */
  const restoreBackup = async (text, fileName, { toastErrors = false } = {}) => {
    let parsed;
    try {
      parsed = parseBackup(text);
    } catch (err) {
      if (toastErrors) notify(err.message);
      return err.message;
    }
    await flushSave();
    // A file made by Share a Copy opens as a project that knows it is one (Projects shows a quiet label).
    // The label is worked out from the file's own `sharedFrom` (or a backup of such a copy), never trusted
    // as written, and dropped if it isn't a plain date and app name.
    const received = cleanReceived(parsed.sharedFrom) || cleanReceived(parsed.record.receivedCopy);
    const incoming = { ...parsed.record };
    delete incoming.receivedCopy;
    if (received) incoming.receivedCopy = received;
    // Does it look like another script already in your library? Worked out before the copy is added.
    const library = received ? await projects.getAllProjects().catch(() => []) : [];
    const { record, newId } = await projects.restoreProject(incoming);
    applyProject(record);
    folderSync.writeProject(record, latest.current.fileOptions);
    if (parsed.actMode) setActMode(parsed.actMode);
    const { dictionary: merged, added } = mergeBackupDictionary(dictOverrides, parsed.dictionary);
    if (added) {
      setDictOverrides(merged);
      projects.setSetting(DICTIONARY_KEY, merged).catch(() => {});
    }
    setImportSeed(null);
    setDrawerOpen(false);
    const title = record.title?.trim() || 'Untitled';
    if (received) {
      const { related } = sortForCompare(record.script, record.id, library);
      const best = related[0];
      if (best) {
        const name = best.title?.trim() || 'Untitled';
        notify(
          <span className="toast-line">
            <span>Opened “{title}” as a new script. This shared copy may be related to your existing project, ‘{name}.’</span>
            <button type="button" className="toast-btn" onClick={() => { setToast(null); setCompareWithOpen(false); setCompareOther({ title: name, kind: 'script', script: best.script }); }}>Compare…</button>
            <button type="button" className="toast-btn is-quiet" onClick={() => setToast(null)}>Dismiss</button>
          </span>,
          12000,
        );
        return true;
      }
    }
    notify(newId
      ? `Restored “${title}” from ${fileName} · added beside the existing copy`
      : `Restored “${title}” from ${fileName}`);
    return true;
  };

  /** Export any project — the open one from live state, others from the library. */
  const exportProject = async (id, kind) => {
    if (kind === 'draftline') {
      if (id === projectId) {
        backupProject();
        return;
      }
      const rec = await localCopy(id);
      if (rec) downloadBackup(rec);
      else askPurgeMissing(id);
      return;
    }
    let doc = { meta, blocks };
    if (id !== projectId) {
      const rec = await localCopy(id);
      if (!rec) {
        askPurgeMissing(id);
        return;
      }
      doc = toDoc(rec);
    }
    const name = slugify(doc.meta.title);
    if (kind === 'fdx') download(`${name}.fdx`, toFDX(doc, { includeNotes: !!doc.meta.fdxIncludeNotes }), 'application/xml;charset=utf-8');
    else download(`${name}.fountain`, toFountain(doc), 'text/plain;charset=utf-8');
    showExportToast(`${name}.${kind}`);
  };

  /** Projects → padlock: lock or unlock script `id` (stored, and written to the synced folder). */
  const toggleProjectLock = async (id) => {
    try {
      // A script only in the folder comes into this browser first, so even a locked one can be unlocked.
      const cur = await localCopy(id);
      if (!cur) {
        askPurgeMissing(id);
        return;
      }
      if (id === projectId) await flushSave();
      const rec = await projects.setProjectLock(id, cur.isLocked !== true);
      folderSync.writeProject(rec, latest.current.fileOptions);
      if (id === latest.current.projectId) setProjectLocked(rec.isLocked);
      const title = rec.title?.trim() || 'Untitled';
      notify(rec.isLocked ? `Locked “${title}” · it can’t be deleted or overwritten` : `Unlocked “${title}”`);
    } catch (e) {
      notify(e.message || 'Couldn’t change the lock');
    }
  };

  const renameProject = async (id, title) => {
    if (id === projectId) {
      setMeta((m) => ({ ...m, title }));
      return;
    }
    if (!(await localCopy(id))) {
      askPurgeMissing(id);
      return;
    }
    folderSync.writeProject(await projects.renameProject(id, title), latest.current.fileOptions);
  };

  const duplicateProject = async (id) => {
    if (id === projectId) await flushSave();
    else if (!(await localCopy(id))) {
      askPurgeMissing(id);
      return;
    }
    const copy = await projects.duplicateProject(id);
    folderSync.writeProject(copy, latest.current.fileOptions);
    notify(`Duplicated as “${copy.title}”`);
  };

  // Deleting a script: nothing happens until the "Delete Screenplay?" dialog is confirmed by typing
  // DELETE. The folder copy goes into the folder's Trash/; if that move fails, the dialog asks
  // before erasing anything (DeleteProjectModal's 'hard' stage).
  const [pendingDelete, setPendingDelete] = useState(null); // { id, title, stage, failed, busy }
  const [bibleExportOpen, setBibleExportOpen] = useState(false);
  const [budgetPdf, setBudgetPdf] = useState(null); // Export → Budget (.pdf): { production, model, meta } as it was when chosen
  const [libraryRev, setLibraryRev] = useState(0); // bumped when a deletion finishes: Projects re-reads its list
  const deleteProject = async (id, title) => {
    const rec = (await projects.getProject(id)) || (await folderSync.readProject(id).catch(() => null));
    if (!rec) {
      askPurgeMissing(id, title); // nothing left to delete but the card itself
      return;
    }
    if (rec.isLocked) {
      notify(`“${title}” is locked — unlock it (the padlock in Projects) to delete it`);
      return;
    }
    const local = await projects.getAllProjects();
    const others = local.filter((p) => p.id !== id);
    // Only one script in this browser, but others may be only in the synced folder ("In folder" cards).
    if (!others.length && !folderOnlyFallback(local, await folderSync.listProjects(), id)) {
      notify('This is your only script — create another before deleting it.');
      return;
    }
    setPendingDelete({ id, title, stage: 'confirm', failed: [], busy: false });
  };
  // A card whose script is nowhere — not in this browser, and its .draftline file gone from the folder
  // (deleted or moved outside DraftLine, or on another computer): "File missing on disk", remove it.
  const askPurgeMissing = (id, title) => {
    const t = title || libraryRef.current.find((p) => p.id === id)?.title?.trim() || 'Untitled';
    setPendingDelete({ id, title: t, stage: 'missing', failed: [], busy: false });
  };
  const purgeMissing = async () => {
    const d = pendingDelete;
    if (!d || d.busy) return;
    setPendingDelete({ ...d, busy: true });
    // Only if it really is gone from both: a copy that turned up meanwhile (Drive catching up) is kept.
    const back = (await projects.getProject(d.id)) || (await folderSync.readProject(d.id).catch(() => null));
    if (!back) folderSync.forgetProject(d.id);
    setPendingDelete(null);
    setLibraryRev((n) => n + 1); // Projects re-reads the library: the card is gone (or back to normal)
    notify(back ? `“${d.title}” turned up again — kept it` : `Removed “${d.title}” from your library`);
  };
  useLayoutEffect(() => {
    askPurgeRef.current = askPurgeMissing;
  });
  const confirmDelete = async () => {
    const d = pendingDelete;
    if (!d || d.busy) return;
    setPendingDelete({ ...d, busy: true });
    try {
      // The script as it was, into <folder>/Snapshots first (the delete leaves that folder alone).
      if (sync.active) {
        if (d.id === projectId) await autoSnapshotRef.current('deleting', { force: true });
        else {
          const rec = await projects.getProject(d.id).catch(() => null);
          if (rec) {
            const doc = toDoc(rec);
            const rev = createRevision(doc, { label: 'Auto · before deleting', pages: rec.pages });
            await folderSync.writeAutoSnapshot(rev, { id: rec.id, title: rec.title, createdAt: rec.createdAt }, latest.current.fileOptions)
              .catch(() => null);
          }
        }
      }
      // The last script in this browser, with others only in the folder: bring the newest of those in
      // first, so there's one to switch to and the library's "only script" guard is satisfied.
      const local = await projects.getAllProjects();
      if (!local.some((p) => p.id !== d.id)) {
        const fallback = folderOnlyFallback(local, await folderSync.listProjects(), d.id);
        if (fallback) await localCopy(fallback);
      }
      if (d.id === projectId) {
        // Move to the most recently edited other script first, then delete.
        const next = (await projects.getAllProjects()).find((p) => p.id !== d.id);
        if (!next) throw new Error('This is your only script — create another before deleting it.');
        await flushSave();
        applyProject(next);
      }
      // Without a folder (whose Trash/ keeps the file), the script is kept in this browser for TRASH_DAYS:
      // Projects → Recently deleted brings it back. Read after any switch above, so it's the last save.
      const kept = sync.active ? null : await projects.getProject(d.id).catch(() => null);
      await projects.deleteProject(d.id);
      if (kept) await localSnaps.trash(kept).catch(() => {});
      setLibraryRev((n) => n + 1);
      const folder = await folderSync.removeProject(d.id); // otherwise the folder copy would bring it back
      if (folder.failed.length) {
        setPendingDelete({ ...d, stage: 'hard', failed: folder.failed, busy: false });
        return;
      }
      setPendingDelete(null);
      notify(folder.trashed.length
        ? `Deleted “${d.title}” — its file is in ${TRASH_DIR} in “${sync.folderName}”`
        : kept ? `Deleted “${d.title}” — Projects → Recently deleted keeps it for ${TRASH_DAYS} days` : `Deleted “${d.title}”`, 4200);
    } catch (e) {
      setPendingDelete(null);
      notify(e.message);
    }
  };
  /** Projects → Recently deleted → Restore: the script comes back beside the others (never over one). */
  const untrashProject = async (id) => {
    const back = await localSnaps.untrash(id).catch(() => null);
    if (!back) {
      notify('That script is no longer in Recently deleted');
      return;
    }
    const { record } = await projects.restoreProject(back.record);
    setLibraryRev((n) => n + 1);
    notify(`Restored “${record.title?.trim() || 'Untitled'}”`);
  };
  const hardDelete = async () => {
    const d = pendingDelete;
    if (!d || d.busy) return;
    setPendingDelete({ ...d, busy: true });
    const folder = await folderSync.removeProject(d.id, { hard: true }).catch(() => ({ failed: d.failed, removed: 0 }));
    setPendingDelete(null);
    setLibraryRev((n) => n + 1);
    notify(folder.failed.length ? `Couldn’t delete ${folder.failed.join(', ')} — it’s still in “${sync.folderName}”` : `Deleted “${d.title}” and its file`);
  };
  const cancelDelete = () => {
    const d = pendingDelete;
    setPendingDelete(null);
    if (d?.stage === 'hard') notify(`Kept ${d.failed.join(', ')} in “${sync.folderName}” — “${d.title}” will come back from it`);
  };

  const openFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      // Word: its text goes through the importer, previewed element by element (lib/docxImport.js).
      if (/\.docx$/i.test(file.name)) {
        const { docxToScriptText, readAsArrayBuffer } = await import('./lib/docxImport.js');
        const { text: extracted } = await docxToScriptText(await readAsArrayBuffer(file));
        if (!extracted.trim()) throw new Error('That Word file has no text in it.');
        setImportSeed({ text: extracted, name: file.name });
        return;
      }
      const text = await file.text();
      // A project file is recognised by its name or, since phones rename downloads (".draftline.json", ".txt"),
      // by what is inside; either way parseBackup validates it and a damaged one reports an error, never a script.
      if (isBackupFile(file.name) || looksLikeBackup(text)) {
        await restoreBackup(text, file.name, { toastErrors: true });
        return;
      }
      if (isOtherJson(file.name, text)) {
        notify(NOT_A_BACKUP);
        return;
      }
      // Plain .txt scripts (Docs/Word exports) go through the importer so they can be previewed.
      if (/\.(txt|text)$/i.test(file.name)) {
        setImportSeed({ text, name: file.name });
        return;
      }
      const parsed = /\.fdx$/i.test(file.name) ? parseFDX(text) : parseFountain(text);
      if (!parsed.blocks.length) {
        notify('No screenplay elements found in that file');
        return;
      }
      await openAsNewProject({
        meta: { ...EMPTY_META, ...parsed.meta, title: parsed.meta.title || file.name.replace(/\.[^.]+$/, '') },
        blocks: parsed.blocks.map((b) => makeBlock(b.type, b.text, blockExtras(b))),
        beats: [],
      }, `Opened ${file.name} as a new project`);
    } catch (err) {
      notify(err.message || 'Could not open that file');
    }
  };

  /** Load parsed text into the editor. Replacing is one undoable step (Ctrl+Z restores the old script). */
  const importScript = ({ blocks: parsed, meta: detected, mode, stats }) => {
    // The editor's own element shape — { id, type, text, …extras } — with any type the editor doesn't
    // know (an odd file, a future parser) read as Action rather than left unrenderable.
    const incoming = parsed
      .filter((b) => b && typeof b.text === 'string')
      .map((b) => makeBlock(ELEMENT_META[b.type] ? b.type : 'action', b.text, blockExtras(b)));
    if (!incoming.length) {
      notify('Nothing to import — the preview is empty');
      return;
    }
    // A locked script is never overwritten or added to: the import becomes a new script of its own.
    if (projectLocked) {
      const lockedTitle = meta.title.trim() || 'Untitled';
      const title = detected?.title?.trim() || `${lockedTitle} (Imported)`;
      const titlePage = {};
      if (detected) for (const k of ['credit', 'author', 'basedOn', 'draftVersion', 'draftDate', 'contact']) if (detected[k]) titlePage[k] = detected[k];
      setImportSeed(null);
      setSelectedChar(null);
      openAsNewProject(
        { meta: { ...EMPTY_META, ...newProjectMeta({ title }), ...titlePage, title }, blocks: incoming, beats: [] },
        `“${lockedTitle}” is locked — imported as a new script, “${title}”`,
      ).then(() => {
        setWorkspace('write');
        if (view === 'board') setView('page');
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (scrollerEl.current) scrollerEl.current.scrollTop = 0;
          editorRef.current?.focusBlock(incoming[0].id, { scroll: false, at: 'start' });
        }));
      });
      return;
    }
    autoSnapshotRef.current(mode === 'append' ? 'append' : 'import', { force: true }); // the script as it was, first
    if (mode === 'append') set((prev) => [...prev, ...incoming]);
    else {
      // The new elements have new ids: scene cards follow their headings into the imported script,
      // so the board keeps driving it. Ctrl+Z takes the script and the links back together.
      const beforeBeats = latest.current.beats;
      const afterBeats = relinkSceneCards(beforeBeats, incoming);
      set(incoming, null, afterBeats === beforeBeats ? null : {
        undo: () => setBeats(beforeBeats),
        redo: () => setBeats(afterBeats),
      });
      setBeats(afterBeats);
    }
    if (detected) {
      setMeta((m) => ({
        ...m,
        title: detected.title || m.title,
        credit: detected.credit || m.credit,
        author: detected.author || m.author,
        basedOn: detected.basedOn || m.basedOn,
        draftVersion: detected.draftVersion || m.draftVersion,
        draftDate: detected.draftDate || m.draftDate,
        contact: detected.contact || m.contact,
      }));
    }
    setImportSeed(null);
    setSelectedChar(null);
    // Show what was loaded, wherever you were: Write, on the page (not the Board or Plan), and —
    // replacing — page 1 with the cursor in its first element; appending, the first appended one.
    const first = incoming[0];
    writeScroll.current = 0;
    setWorkspace('write');
    if (view === 'board') setView('page');
    setActiveId(first.id);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (mode === 'append') {
        editorRef.current?.focusBlock(first.id, { at: 'start' });
        return;
      }
      if (scrollerEl.current) scrollerEl.current.scrollTop = 0;
      editorRef.current?.focusBlock(first.id, { scroll: false, at: 'start' });
    }));
    notify(`${mode === 'append' ? 'Appended' : 'Imported'} ${stats.scene} scenes · ${stats.dialogue} dialogue blocks · Ctrl+Z to undo`);
  };

  // File → PDF: the PDF is built off the main thread (lib/pdf/), with Courier
  // Prime embedded, and downloaded as <title>.pdf; typing carries on while it compiles.
  const compilingPdf = useRef(false);
  const exportCompiledPdf = async ({ showSceneNumbers = !!latest.current.meta.showSceneNumbers } = {}) => {
    if (compilingPdf.current) return;
    compilingPdf.current = true;
    notify('Compiling PDF…');
    try {
      const { compilePdfAsync } = await import('./lib/pdf/compilePdfAsync.js');
      const s = latest.current;
      const r = await compilePdfAsync({
        meta: s.meta, blocks: s.blocks, sceneNumbers: analysis.sceneNumbers, showSceneNumbers, appVersion: pkg.version,
      });
      const name = `${slugify(s.meta.title)}.pdf`;
      download(name, r.bytes, 'application/pdf');
      if (r.missing) notify(pdfUnsupportedMessage(r), 9000);
      showExportToast(name);
    } catch (err) {
      notify(`Couldn’t compile the PDF: ${err.message}`);
    } finally {
      compilingPdf.current = false;
    }
  };

  // File → PDF opens Export PDF first: one choice, scene numbers (saved with the script, so
  // it's remembered, and Print Script… follows it without a dialog).
  const [pdfOpen, setPdfOpen] = useState(false);
  const setSceneNumbers = (on) => setMeta((m) => ({ ...m, showSceneNumbers: on }));

  const printScript = () => {
    flushSync(() => setPrinting(true));
    window.print();
  };

  const zoomBy = (dir) => {
    const i = ZOOM_STEPS.findIndex((z) => z >= zoom - 0.001);
    setZoom(ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, (i < 0 ? 2 : i) + dir))]);
  };

  // ---- Title page as Page 0 ----
  const showCover = useCallback(() => {
    aimRead(null, true); // the Title Page: Table Read starts at the first scene, never a stale one
    setCoverVisible(true);
    setFocusMode(false);
    if (view === 'board') setView('page');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelector('.cover-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  }, [view, aimRead]);

  const backToScript = useCallback(() => {
    document.querySelector('.sheet')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const first = document.querySelector('.sheet .el-input');
    first?.focus({ preventScroll: true });
  }, []);

  const jumpTo = useCallback((id) => {
    aimRead(id, true); // a scene picked in the sidebar is Table Read's next start
    if (view === 'board') {
      setView(viewOnPhone('split', phoneWidth)); // the script beside the board; on a phone, the script
      requestAnimationFrame(() => requestAnimationFrame(() => editorRef.current?.focusBlock(id)));
    } else {
      editorRef.current?.focusBlock(id);
    }
  }, [view, phoneWidth, aimRead]);

  const cycleView = useCallback(() => {
    setView((v) => writeViewList[(writeViewList.findIndex((x) => x.id === v) + 1) % writeViewList.length].id);
  }, [writeViewList]);

  // Print view is only mounted while printing (File → Print Script…, or Ctrl+P).
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    // The browser doesn't say whether you printed, saved a PDF or cancelled, so the toast says
    // only what happened: the script went to the print dialog.
    const after = () => {
      setPrinting(false);
      showExportToast(null, 'Script sent to the print dialog');
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, [showExportToast]);

  // Milestones, checked after each edit (layout and word count are up to date here).
  useEffect(() => {
    const now = { projectId, words: analysis.words, pages: layout.pageCount, blocks };
    const s = writingSession.current;
    if (!s || s.projectId !== projectId) {
      writingSession.current = { ...now, startWords: analysis.words };
      return;
    }
    if (Date.now() - lastEdit.current.at < 1500) {
      const ids = milestonesReached({
        prev: { sessionWords: s.words - s.startWords, pages: s.pages },
        next: { sessionWords: now.words - s.startWords, pages: now.pages },
        sentence: lastEdit.current.sentence,
        now: new Date(),
        fired: milestonesFired.current,
      });
      lastEdit.current.sentence = false;
      if (now.words > s.words) {
        sessionTyped.current += now.words - s.words;
        countWritingSession(LOCAL, SESSION, sessionTyped.current); // 150+ words: a writing session
      }
      if (ids.length) {
        ids.forEach((id) => milestonesFired.current.add(id));
        const idle = milestoneQueue.current.length === 0 && !milestoneShowing.current;
        milestoneQueue.current.push(...ids);
        if (idle) setTimeout(showNextMilestone, 0);
      }
    }
    writingSession.current = { ...s, words: now.words, pages: now.pages, blocks };
  }, [projectId, analysis.words, layout.pageCount, blocks, showNextMilestone]);

  // ---- Film Noir mode (lib/noir.js): Ctrl+Shift+Alt+N, or picking the Noir genre in Story DNA ----
  // Noir is a view: turning it on or off touches only this state, the sound and the root class —
  // never storyDna (a Noir genre stays picked after you leave).
  const [noir, setNoir] = useState(false);
  const noirRef = useRef(false); // read by the listeners below
  const noirAudio = useRef(null); // rain + vinyl (lib/noirAudio.js), made on first use
  const setNoirMode = useCallback((on) => {
    // Started from the key press / typing that asked for it; stopping fades out and suspends.
    if (on) (noirAudio.current ??= createNoirAudio()).start();
    else noirAudio.current?.stop();
    noirRef.current = on;
    setNoir(on);
  }, []);
  useEffect(() => {
    // Capture phase, so Esc leaves Noir before anything else hears it (one Esc, one thing).
    const onKey = (e) => {
      const act = noirKeyAction(e, noirRef.current);
      if (!act) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setNoirMode(act === 'on');
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      noirAudio.current?.dispose();
      noirAudio.current = null;
    };
  }, [setNoirMode]);
  // Story DNA edits: picking the Noir genre (a click, so sound is allowed) also turns Noir on.
  const changeStoryDna = useCallback((next) => {
    if (noirGenrePicked(storyDna, next) && !noirRef.current) setNoirMode(true);
    setStoryDna(next);
  }, [storyDna, setNoirMode]);

  // ---- Global shortcuts ----
  useEffect(() => {
    const onKey = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      const t = e.target;
      const typing = t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
      if (isLockShortcut(e)) {
        e.preventDefault();
        toggleLock();
      } else if (e.key === 'F1' || (e.key === '?' && e.shiftKey && !mod && !e.altKey && !typing)) {
        // F1 anywhere (the browser's own help is kept out of the way); Shift+? when not typing.
        e.preventDefault();
        setHelpKind(null);
        setGuideOpen(true);
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveNow().then((rec) => notify(rec ? 'Saved to Projects · use Export for files' : 'Could not save — browser storage is full or blocked'));
      } else if (mod && !e.altKey && !e.shiftKey && e.code === 'KeyO') {
        e.preventDefault(); // the browser's own Open File
        fileShortcuts.current.open?.();
      } else if (mod && e.altKey && !e.shiftKey && e.code === 'KeyN') {
        // Ctrl+N belongs to the browser (new window); Ctrl+Shift+Alt+N is Film Noir.
        e.preventDefault();
        fileShortcuts.current.new?.();
      } else if (e.altKey && !mod && e.code === 'KeyI') {
        e.preventDefault();
        setDock((d) => toggleDock(d, 'bible'));
      } else if (e.altKey && !mod && e.code === 'KeyP') {
        e.preventDefault();
        setDrawerOpen((o) => !o);
      } else if (e.altKey && !mod && e.code === 'KeyC') {
        e.preventDefault();
        setDock((d) => toggleDock(d, 'characters'));
      } else if (e.altKey && !mod && e.code === 'KeyT') {
        e.preventDefault();
        toggleDialogueTab();
      } else if (e.altKey && !mod && e.code === 'KeyS') {
        e.preventDefault();
        setNavOpen((o) => !o);
      } else if (e.key === 'Escape' && closeFindRef.current && !e.defaultPrevented && !titleOpen && !importSeed && !doctorOpen && !renameFrom) {
        closeFindRef.current();
      } else if (mod && !e.altKey && !e.shiftKey && (e.code === 'KeyF' || e.code === 'KeyH') && findAllowedRef.current) {
        e.preventDefault(); // the browser's own Find / History
        openFindRef.current(e.code === 'KeyH');
      } else if (mod && !e.altKey && e.code === 'Slash') {
        e.preventDefault();
        setHelpKind((k) => (k === 'shortcuts' ? null : 'shortcuts'));
      } else if (mod && !e.altKey && !e.shiftKey && e.code === 'Comma') {
        e.preventDefault(); // Ctrl+, (⌘, on a Mac): Settings, as in most apps
        setSettingsAt((a) => (a ? null : 'top'));
      } else if (e.altKey && !mod && e.code === 'KeyB') {
        e.preventDefault();
        cycleView();
      } else if (e.key === 'Escape' && filter && !e.defaultPrevented && !titleOpen && !importSeed && !doctorOpen && !renameFrom) {
        setSelectedChar(null); // clear the Dialogue filter first; the next Esc can leave Focus mode
      } else if (e.key === 'Escape' && focusMode && !titleOpen && !importSeed && !doctorOpen) {
        setFocusMode(false);
      } else if (mod && !e.defaultPrevented && !titleOpen && !importSeed && !doctorOpen && !renameFrom
        && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y')
        // Script undo covers the editor, the Dialogue panel, Scene Board moves (focus on a card's grip
        // or the board itself) and Plan edits — but a card's own title / synopsis text, and Plan's
        // Production Notes, keep the browser's own text undo.
        && !['INPUT', 'SELECT'].includes(t.tagName) && !(t.tagName === 'TEXTAREA' && t.closest?.('.board, .plan'))) {
        e.preventDefault();
        if (isLocked) notifyLocked();
        else if (e.key.toLowerCase() === 'y' || e.shiftKey) redo(); else undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode, titleOpen, importSeed, doctorOpen, renameFrom, notify, undo, redo, cycleView, saveNow, toggleDialogueTab, filter,
    isLocked, toggleLock, notifyLocked]);

  const hints = activeBlock ? flowHints(activeBlock.type) : null;
  const currentSceneId = activeId ? analysis.sceneOfBlock[activeId] : null;
  // Table Read: speakers by number of lines (voices go to the busiest first), and Bio genders as a hint.
  const speakerNames = useMemo(() => analysis.characterList.map((c) => c.name), [analysis]);
  const bioGenders = useMemo(() => Object.fromEntries(
    characters.filter((c) => c.name?.trim() && c.gender).map((c) => [c.name.trim().toUpperCase(), c.gender]),
  ), [characters]);
  const openTableRead = () => {
    const inScript = activeId ? scrollerEl.current?.querySelector(`textarea[data-id="${CSS.escape(activeId)}"]`) : null;
    setTableRead({ from: inScript || barRef.current?.querySelector('.btn-kebab') || null });
  };
  const closeTableRead = useCallback(() => {
    setTableRead(null);
    setReadingId(null);
  }, []);
  const currentPage = activeId ? layout.pageOfBlock[activeId] : null;
  const navVisible = navOpen && !focusMode && showEditor;
  const elementControlsEnabled = !!activeBlock && showEditor;
  const editControlsEnabled = elementControlsEnabled && !isLocked; // Viewing dims Element and B I U S

  // Density: jump to skim risk `i` — scroll it to the middle and pulse it (Editor.pulseBlock).
  const densityLocations = useMemo(
    () => riskLocations(density, { sceneOf: analysis.sceneOfBlock, scenes, pageOf: layout.pageOfBlock }),
    [density, analysis, scenes, layout],
  );
  // Dialogue stepper (status bar, while the Characters → Dialogue filter is on): the filtered
  // character's speeches in order; stepping scrolls one to the middle and pulses it.
  const dialogueStopList = useMemo(
    () => (filter ? dialogueStops(analysis, filter.name, { sceneOf: analysis.sceneOfBlock, scenes, pageOf: layout.pageOfBlock }) : []),
    [filter, analysis, scenes, layout],
  );
  const [dialoguePos, setDialoguePos] = useState({ name: null, index: -1 });
  const dialogueIndex = filter && dialoguePos.name === filter.name ? Math.min(dialoguePos.index, dialogueStopList.length - 1) : -1;
  const jumpToSpeech = (i) => {
    const target = dialogueStopList[i];
    if (!target || !filter) return;
    setDialoguePos({ name: filter.name, index: i });
    if (view === 'board' && !focusMode) setView('page');
    requestAnimationFrame(() => requestAnimationFrame(() => editorRef.current?.pulseBlock(target.id)));
  };
  const stepSpeech = (dir) => jumpToSpeech(stepRisk(dialogueIndex, dialogueStopList.length, dir));
  // Characters → Dialogue: picking a character turns the filter on, puts the stepper at "1 of N"
  // and scrolls to their first line; picking it again (or nothing) clears the filter.
  const selectCharacter = (name) => {
    setSelectedChar(name);
    if (!name) return;
    const first = dialogueStops(analysis, name, { sceneOf: analysis.sceneOfBlock, scenes, pageOf: layout.pageOfBlock })[0];
    if (!first) return;
    setDialoguePos({ name: analysis.characters.get(name)?.name ?? name, index: 0 });
    if (view === 'board' && !focusMode) setView('page');
    requestAnimationFrame(() => requestAnimationFrame(() => editorRef.current?.pulseBlock(first.id)));
  };
  const stepSpeechRef = useRef(stepSpeech);
  useLayoutEffect(() => {
    stepSpeechRef.current = stepSpeech;
  });
  const dialogueFilterOn = !!filter;
  useEffect(() => {
    if (!dialogueFilterOn) return undefined;
    const onKey = (e) => {
      const act = dialogueKeyAction(e);
      if (!act) return;
      e.preventDefault();
      stepSpeechRef.current(act);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialogueFilterOn]);

  // ---- [ Write | Plan ] ----
  // Leaving Write keeps the script and the Scene Board exactly where they were scrolled (both stay
  // mounted, just hidden — and hiding drops scroll offsets); coming back puts them there again.
  const writeScroll = useRef(0);
  const boardScroll = useRef([]);
  const switchWorkspace = (next) => {
    if (next === workspace) return;
    if (next === 'plan') {
      writeScroll.current = scrollerEl.current?.scrollTop ?? 0;
      const board = document.querySelector('.board');
      boardScroll.current = board
        ? [board, ...board.querySelectorAll('*')]
          .filter((el) => el.scrollTop || el.scrollLeft)
          .map((el) => [el, el.scrollTop, el.scrollLeft])
        : [];
    }
    setWorkspace(next);
  };
  useLayoutEffect(() => {
    if (workspace !== 'write') return;
    if (scrollerEl.current && writeScroll.current) scrollerEl.current.scrollTop = writeScroll.current;
    const saved = boardScroll.current.filter(([el]) => el.isConnected);
    boardScroll.current = [];
    if (!saved.length) return;
    // A side panel coming back slides in over ~0.2s and narrows the board as it goes, so until then
    // the board may not be scrollable that far: keep putting it back for a moment, unless the
    // writer scrolls it themselves first.
    const put = () => {
      for (const [el, top, left] of saved) {
        el.scrollTop = top;
        el.scrollLeft = left;
      }
    };
    put();
    let frame = 0;
    const until = performance.now() + 450;
    const tick = () => {
      put();
      if (performance.now() < until) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const stop = () => cancelAnimationFrame(frame);
    const opts = { capture: true, once: true, passive: true };
    for (const type of ['wheel', 'pointerdown', 'keydown', 'touchstart']) window.addEventListener(type, stop, opts);
    return () => {
      stop();
      for (const type of ['wheel', 'pointerdown', 'keydown', 'touchstart']) window.removeEventListener(type, stop, opts);
    };
  }, [workspace]);
  // ---- Plan edits on the undo stack ----
  // A Plan change is a step of its own in the one undo history (the script unchanged: a copy of the
  // blocks, as Rename does), so Ctrl+Z / Ctrl+Shift+Z go back and forth through script and Plan edits in
  // the order they were made. Each step undoes only its own change (one tag list, one breakdown), so
  // it never takes back anything else: Production Notes typed since, or another scene's tags.
  const planStep = (forward, back, label) => {
    set((b) => b.slice(), null, {
      undo: () => {
        setProduction((p) => back(p));
        notify(`Undone: ${label}`);
      },
      redo: () => {
        setProduction((p) => forward(p));
        notify(`Redone: ${label}`);
      },
    });
    setProduction((p) => forward(p));
  };
  const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || id;
  const sceneLabel = (id) => (analysis.sceneNumbers?.[id] ? `scene ${analysis.sceneNumbers[id]}` : 'a scene');
  /**
   * A Plan change to scenes' needs (lib/elements.js) as one undo step that puts back exactly the scenes
   * and elements it changed: undoing an add takes back the element it created; redo brings the same one.
   */
  const productionStep = (next, what) => {
    const cur = latest.current.production;
    const parts = changedParts(cur, next); // scenes' links, elements, budget lines and settings, locations
    if (!partsChanged(parts)) return;
    const before = sliceOf(cur, parts);
    const after = sliceOf(next, parts);
    planStep((p) => applySlice(p, after), (p) => applySlice(p, before), what);
  };
  // Breakdowns' shared elements (lib/elements.js; PlanningWorkspace, ElementPopover). Each is one undo
  // step through productionStep. rename and merge say what stopped them instead of guessing.
  const elName = (id) => `“${latest.current.production.elements?.[id]?.name || 'it'}”`;
  const elementOps = {
    // what: { id } | { name, reuse? }, or a list of them (commas: "Hat, Cane" is one step)
    add: (sceneId, category, what) => {
      let next = latest.current.production;
      const names = [];
      for (const w of [].concat(what)) {
        const r = addNeed(next, sceneId, category, w);
        if (!r.id) continue;
        next = r.production;
        names.push(`“${next.elements?.[r.id]?.name}”`);
      }
      if (!names.length) return;
      productionStep(next, `${names.join(', ')} added to ${categoryLabel(category)}, ${sceneLabel(sceneId)}`);
    },
    remove: (sceneId, id, name) => productionStep(removeNeed(latest.current.production, sceneId, id), `“${name}” removed from ${sceneLabel(sceneId)}`),
    setNeed: (sceneId, id, v) => productionStep(setNeed(latest.current.production, sceneId, id, v),
      `${elName(id)}’s ${'qty' in v ? 'quantity' : 'note'} in ${sceneLabel(sceneId)}`),
    rename: (id, name) => {
      const cur = latest.current.production;
      const clashes = renameClashes(cur, id, name);
      if (clashes.length) return { clashes };
      productionStep(renameElement(cur, id, name), `${elName(id)} renamed “${name}” everywhere`);
      return {};
    },
    reclassify: (id, category) => productionStep(reclassifyElement(latest.current.production, id, category), `${elName(id)} in ${categoryLabel(category)}`),
    separate: (sceneId, id) => {
      const r = separateNeed(latest.current.production, sceneId, id);
      if (!r.id) return;
      productionStep(r.production, `${elName(id)} separated in ${sceneLabel(sceneId)}`);
      notify(`${sceneLabel(sceneId).replace(/^s/, 'S')} has its own ${elName(id)} now · Ctrl+Z undoes`);
    },
    merge: (fromId, intoId, resolve) => {
      const cur = latest.current.production;
      const label = `${elName(fromId)} merged into ${elName(intoId)}`;
      const r = mergeElements(cur, fromId, intoId, resolve);
      if (r.conflicts?.length) return { conflicts: r.conflicts };
      if (r.error) {
        notify(r.error === 'category' ? 'Only elements in the same category can be merged' : 'That element is gone');
        return {};
      }
      productionStep(r.production, label);
      notify(`${label[0].toUpperCase()}${label.slice(1)} · Ctrl+Z undoes`);
      return { done: true };
    },
    // Autocomplete's trash can: an element no scene uses (anything else is refused, never deleted here)
    purge: (id) => {
      const cur = latest.current.production;
      if (!cur.elements?.[id] || scenesNeeding(cur, id).length) return;
      const label = `${elName(id)} deleted from the project`;
      productionStep(deleteElement(cur, id), label);
      notify(`${label[0].toUpperCase()}${label.slice(1)} · Ctrl+Z undoes`);
    },
    undo: () => undo(),
    notice: (text) => notify(text, 4000),
    del: (id) => {
      const label = `${elName(id)} deleted everywhere`;
      productionStep(deleteElement(latest.current.production, id), label);
      notify(`${label[0].toUpperCase()}${label.slice(1)} · Ctrl+Z undoes`);
    },
  };
  // Unattached breakdowns (a heading left the script): attach to a scene, or remove — on purpose, undoable.
  const attachUnattached = (fromId, toId) => {
    const cur = latest.current.production;
    const fromEntry = cur.scenes[fromId];
    if (!fromEntry || fromId === toId) return;
    const toBefore = cur.scenes[toId] || null;
    const toAfter = attachScene(cur, fromId, toId).scenes[toId];
    planStep(
      (p) => attachScene(p, fromId, toId),
      (p) => undoAttach(p, { fromId, fromEntry, toId, toBefore, toAfter }),
      `breakdown attached to ${sceneLabel(toId)}`,
    );
  };
  const removeUnattached = (id) => {
    const entry = latest.current.production.scenes[id];
    if (!entry) return;
    planStep((p) => setSceneEntry(p, id, null), (p) => (p.scenes[id] ? p : setSceneEntry(p, id, entry)), 'unattached breakdown removed');
  };

  // ---- The shooting schedule (Stripboard → Schedule; lib/schedule.js) ----
  // Every schedule change is an undo step like any Plan edit. All of them go through here, so a step
  // can safely restore the schedule as it was. The first shooting day also fixes the cast numbers
  // (productionData.js castNumbers) in the same step, so undoing it unfixes them too.
  const scheduleStep = (change, label, { fixCast = false } = {}) => {
    const cur = latest.current.production;
    const before = cur.schedule ?? null;
    const after = change(before);
    const fixing = fixCast && !cur.castNumbers;
    const cast = fixing ? freezeCastNumbers(analysis) : null;
    if (JSON.stringify(after) === JSON.stringify(before) && !fixing) return;
    const put = (schedule, castNumbers) => (p) => {
      const next = { ...p };
      if (schedule) next.schedule = schedule;
      else delete next.schedule;
      if (castNumbers !== undefined) {
        if (castNumbers) next.castNumbers = castNumbers;
        else delete next.castNumbers;
      }
      return next;
    };
    planStep(put(after, fixing ? cast : undefined), put(before, fixing ? null : undefined), label);
  };
  const dayName = (dayId) => {
    const i = (latest.current.production.schedule?.days || []).findIndex((d) => d.id === dayId);
    return i >= 0 ? `Day ${i + 1}` : 'a day';
  };
  const stripViewOf = (id) => stripPrefs[id] ?? loadStripView(id) ?? 'schedule';
  const chooseStripView = (v) => {
    setStripPrefs((m) => ({ ...m, [projectId]: v }));
    saveStripView(projectId, v);
  };
  const addShootingDay = () => {
    const first = !latest.current.production.schedule;
    scheduleStep((s) => addDay(s).schedule, first ? 'first shooting day added' : 'shooting day added', { fixCast: true });
    if (first) chooseStripView('schedule'); // the next step (moving scenes onto it) is right there
  };
  // ---- The Budget (Stage 2, Phase 3B; components/planning/BudgetView.jsx) ----
  // Every Budget change is one undo step: `change` composes lib/budget.js / productionData.js functions,
  // production in, { production } (or { error }, or { needsConfirm }) out; only budget and locations move.
  const budgetStep = (label, change) => {
    const r = change(latest.current.production);
    if (!r || r.error || r.needsConfirm || !r.production) return r || {};
    productionStep(r.production, label);
    return r;
  };
  const [addCost, setAddCost] = useState(null); // + Cost pressed: { anchor, n }
  const [budgetFocus, setBudgetFocus] = useState(null); // the element card's Budget link: { key, n }
  const openBudgetRow = (key) => {
    setPlanView('budget');
    setBudgetFocus((f) => ({ key, n: (f?.n || 0) + 1 }));
  };

  const scheduleOps = {
    moveScene: (id, dayId, index = null) => scheduleStep((s) => moveScene(s, id, dayId, index),
      `${sceneLabel(id)} moved to ${dayId ? dayName(dayId) : 'Unscheduled'}`),
    addDay: (afterId) => scheduleStep((s) => addDay(s, { afterId }).schedule, 'shooting day added'),
    removeDay: (id) => scheduleStep((s) => removeDay(s, id), `${dayName(id)} removed`),
    moveDay: (id, index) => scheduleStep((s) => moveDay(s, id, index), `${dayName(id)} moved`),
    setDate: (id, date) => scheduleStep((s) => setDayDate(s, id, date), `${dayName(id)}’s date`),
    setNote: (id, note) => scheduleStep((s) => setDayNote(s, id, note), `${dayName(id)}’s note`),
    fillDates: (id, start, skipWeekends) => scheduleStep((s) => fillDates(s, id, start, { skipWeekends }), 'dates filled in'),
    setTarget: (eighths) => scheduleStep((s) => setPagesTarget(s, eighths), 'page target'),
    forgetMissing: () => scheduleStep((s) => forgetMissing(s, scenes.map((sc) => sc.id)), 'scenes no longer in the script removed from the schedule'),
    renumberCast: () => {
      const cur = latest.current.production.castNumbers ?? null;
      const next = freezeCastNumbers(analysis);
      const put = (v) => (p) => ({ ...p, castNumbers: v });
      if (JSON.stringify(cur) === JSON.stringify(next)) {
        notify('Cast numbers already follow the line counts: nothing to change');
        return;
      }
      planStep(put(next), (p) => (cur ? put(cur)(p) : { ...p, castNumbers: undefined }), 'cast renumbered');
      notify('Cast renumbered · Ctrl+Z undoes');
    },
  };

  const openSceneInWrite = (id) => {
    writeScroll.current = 0; // going somewhere specific: don't restore the old position over it
    boardScroll.current = [];
    setWorkspace('write');
    if (view === 'board') setView('page');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      editorRef.current?.pulseBlock(id);
    }));
  };
  // Plan → Reports: a character row goes back to Write with their Dialogue spotlight on.
  const openCharacterInWrite = (name) => {
    writeScroll.current = 0;
    setWorkspace('write');
    if (view === 'board') setView('page');
    setDock((d) => openDock(d, 'characters'));
    setCharacterTab('dialogue');
    requestAnimationFrame(() => requestAnimationFrame(() => selectCharacter(name)));
  };
  // A breakdown whose scene heading left the script is kept in Plan (Breakdowns → Unattached), not exported: the
  // export's confirmation says so, so nothing goes missing without a word. The file itself stays clean data.
  const detachedNote = () => (unattached.length
    ? ` · ${unattached.length === 1 ? '1 breakdown isn’t' : `${unattached.length} breakdowns aren’t`} in the script any more, so ${unattached.length === 1 ? 'it isn’t' : 'they aren’t'} included (kept in Plan)`
    : '');
  const exportReport = async (kind, reports) => {
    const { reportCsv } = await import('./lib/reports.js');
    const name = `${base}-${kind}-report.csv`;
    download(name, reportCsv(kind, reports), 'text/csv;charset=utf-8');
    const note = detachedNote();
    notify(`Exported ${name}${note}`, note ? 6000 : 2400);
  };
  const openReports = () => {
    setWorkspace('plan');
    setPlanView('reports');
  };
  const exportBreakdown = async () => {
    // The breakdown arithmetic loads with the Plan workspace (lib/productionEngine.js).
    const { breakdownCsv, buildBreakdown } = await import('./lib/productionEngine.js');
    const rows = buildBreakdown({ blocks, analysis, scenes, production });
    const name = `${(meta.title.trim() || 'Untitled').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, '_')}_Breakdown.csv`;
    download(name, breakdownCsv(rows), 'text/csv;charset=utf-8');
    const note = detachedNote();
    notify(`Exported ${name}${note}`, note ? 6000 : 2400);
  };

  // File ▾ → Export Planning & Production → Budget (.pdf / .csv) (lib/budgetExport.js). The same model as
  // Plan → Budget (breakdown rows, the readable schedule), read and never written: no save, no undo step.
  const budgetExportFor = async () => {
    const { buildBreakdown } = await import('./lib/productionEngine.js');
    const rows = buildBreakdown({ blocks, analysis, scenes, production });
    return budgetForExport({ production, rows, schedule: scheduleIsReadable(production.schedule) ? production.schedule : null });
  };
  const budgetUnavailable = !budgetReadable(production.budget) ? BUDGET_UNAVAILABLE.newer
    : !anythingToBudget({ production, analysis, scenes }) ? BUDGET_UNAVAILABLE.empty : null;
  const exportBudgetCsv = async () => {
    const r = await budgetExportFor();
    if (!r.available) { notify(BUDGET_UNAVAILABLE[r.reason]); return; }
    const name = budgetCsvFileName(meta.title);
    download(name, budgetCsv(production, r.model), 'text/csv;charset=utf-8');
    notify(`Exported ${name}`);
  };
  const openBudgetPdf = async () => {
    const r = await budgetExportFor();
    if (!r.available) { notify(BUDGET_UNAVAILABLE[r.reason]); return; }
    setBudgetPdf({ production, model: r.model, meta });
  };

  // Format stepper (status bar, while the Format Doctor has findings): where you are in the list
  // follows the finding (by element), so fixing one keeps you near it; ✕ hides it until a new
  // finding turns up.
  const [formatAt, setFormatAt] = useState(null); // `${id}|${kind}` of the current finding
  const [formatHidden, setFormatHidden] = useState(() => new Set());
  const formatIndex = formatAt ? issues.findIndex((it) => issueKey(it) === formatAt) : -1;
  const showFormatStepper = issues.some((it) => !formatHidden.has(issueKey(it)));
  const jumpToIssue = (i) => {
    const it = issues[i];
    if (!it) return;
    setFormatAt(issueKey(it));
    if (view === 'board' && !focusMode) setView('page');
    requestAnimationFrame(() => requestAnimationFrame(() => editorRef.current?.pulseBlock(it.id)));
  };

  const jumpToRisk = (i) => {
    const target = density.list[i];
    if (!target) return;
    setDensityIndex(i);
    if (view === 'board' && !focusMode) setView('page');
    // After this render (highlights on, editor shown), so the element exists and is marked.
    requestAnimationFrame(() => requestAnimationFrame(() => editorRef.current?.pulseBlock(target.id)));
  };

  // ---- Find & Replace (Ctrl+F / Ctrl+H; components/FindBar.jsx, lib/findReplace.js) ----
  // The bar floats over the page; closing it with a search on leaves a "Find · 3 of 12" stepper in
  // the status bar until ✕. Matches follow the script as you edit. Replace is one undo step each;
  // Replace All snapshots the script first, like Fix All.
  const [find, setFind] = useState({ open: false, replace: false, query: '', replacement: '', matchCase: false, wholeWord: false, scope: 'all' });
  const [findIndex, setFindIndex] = useState(0);
  const [findFocus, setFindFocus] = useState(0);
  const findOrigin = useRef({ id: null, pos: 0 }); // where the cursor was when Find opened
  const findOn = !!find.query && showEditor && !inPlan;
  // Status bar: how many steppers are showing, so the helpers (key hints, counts, Paper's label, undo / redo,
  // zoom − +) can step aside for them in a set order and the status itself never gets cut off (App.css).
  const statusTools = inPlan ? 0 : [filter, findOn && !find.open, showFormatStepper, density.dense > 0].filter(Boolean).length;
  const statusClass = `status${statusTools ? ` has-tools tools-${Math.min(statusTools, 3)}` : ''}`;
  const findList = useMemo(
    () => (findOn ? findMatches(blocks, find.query, find) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [findOn, blocks, find.query, find.matchCase, find.wholeWord, find.scope],
  );
  const findCur = findList.length ? Math.min(findIndex, findList.length - 1) : -1;
  const findHits = useMemo(() => (findList.length ? hitsById(findList, findCur) : null), [findList, findCur]);
  const revealFindSoon = () => requestAnimationFrame(() => requestAnimationFrame(() => editorRef.current?.revealFind()));
  const openFind = (withReplace) => {
    const el = document.activeElement;
    const inScript = el?.classList?.contains('el-input');
    if (inScript) findOrigin.current = { id: el.dataset.id, pos: el.selectionStart };
    const picked = inScript && el.selectionEnd > el.selectionStart ? el.value.slice(el.selectionStart, el.selectionEnd) : '';
    const seed = picked && !picked.includes('\n') && picked.length <= 80 ? picked : null;
    if (view === 'board') setView('page');
    setFind((f) => ({ ...f, open: true, replace: withReplace || f.replace, ...(seed ? { query: seed } : {}) }));
    if (seed) setFindIndex(nearestMatch(findMatches(blocks, seed, find), blocks, findOrigin.current.id, findOrigin.current.pos));
    setFindFocus((n) => n + 1);
  };
  const changeFind = (patch) => {
    const next = { ...find, ...patch };
    setFind(next);
    if ('query' in patch || 'matchCase' in patch || 'wholeWord' in patch || 'scope' in patch) {
      const list = next.query ? findMatches(blocks, next.query, next) : [];
      setFindIndex(nearestMatch(list, blocks, findOrigin.current.id, findOrigin.current.pos));
      if (list.length) revealFindSoon();
    }
  };
  const stepFind = (dir) => {
    const n = findList.length;
    if (!n) return;
    setFindIndex(typeof dir === 'object' ? dir.index : (findCur + dir + n) % n);
    revealFindSoon();
  };
  const closeFind = () => {
    setFind((f) => ({ ...f, open: false }));
    const m = findList[findCur];
    if (m) requestAnimationFrame(() => editorRef.current?.focusRange(m.id, m.start, m.end));
  };
  const endFind = () => setFind((f) => ({ ...f, open: false, query: '' }));
  const replaceOne = () => {
    if (isLocked) { notifyLocked(); return; }
    const m = findList[findCur];
    if (!m) return;
    const { blocks: next, count } = replaceMatches(blocks, [m], find.replacement);
    if (!count) return;
    set(next);
    // On to the next match after the new text (a replacement that contains the search isn't found again).
    const after = findMatches(next, find.query, find);
    const order = new Map(next.map((b, i) => [b.id, i]));
    const at = order.get(m.id);
    const end = m.start + find.replacement.length;
    const i = after.findIndex((x) => order.get(x.id) > at || (x.id === m.id && x.start >= end));
    setFindIndex(i < 0 ? 0 : i);
    revealFindSoon();
  };
  const replaceAll = () => {
    if (isLocked) { notifyLocked(); return; }
    if (!findList.length) return;
    autoSnapshotRef.current('Replace All', { force: true }); // the script as it was, first
    const { blocks: next, count } = replaceMatches(blocks, findList, find.replacement);
    if (!count) return;
    set(next);
    setFindIndex(0);
    notify(`Replaced ${count} ${count === 1 ? 'match' : 'matches'} · Ctrl+Z to undo`);
  };
  const blocksById = useMemo(() => new Map(blocks.map((b) => [b.id, b])), [blocks]);
  const openFindRef = useRef(openFind);
  const findAllowedRef = useRef(true); // Find is for the script: Write, not Plan
  const closeFindRef = useRef(null); // Esc while the bar is open (wherever focus is) closes it
  useEffect(() => {
    openFindRef.current = openFind;
    findAllowedRef.current = !inPlan;
    closeFindRef.current = find.open ? closeFind : null;
  });

  // The header's File ▾ menu (lib/toolbar.js fileMenuItems): Script · Export · Backup.
  const fileItems = () => fileMenuItems({
    onProjects: () => setDrawerOpen(true),
    onNew: () => newScript(),
    onOpen: () => fileInputRef.current?.click(),
    onImport: () => setImportSeed({ text: '', name: '' }),
    onSample: loadSample,
    onTitlePage: () => setTitleOpen(true),
    onPrint: printScript,
    onCompiledPdf: () => setPdfOpen(true),
    onBible: () => setBibleExportOpen(true),
    onFountain: exportFountain,
    onFdx: () => setFdxOpen(true),
    onBreakdownCsv: exportBreakdown, // File ▾ → Export Planning & Production → Scene Breakdown (.csv)
    hasScenes: scenes.length > 0,
    onBudgetPdf: openBudgetPdf, // … → Budget (.pdf): ExportBudgetModal
    onBudgetCsv: exportBudgetCsv, // … → Budget (.csv)
    budgetUnavailable,
    onOutlineCsv: () => exportOutline('csv'),
    onOutlineMd: () => exportOutline('md'),
    onOutlineFountain: () => exportOutline('fountain'),
    onBackup: backupProject,
    onShare: openShare,
    onSnapshots: () => setDock((d) => openDock(d, 'snapshots')),
    onCompareWith: () => setCompareWithOpen(true),
    onBringIn: openBringIn,
    snapshotCount: revisions.length,
  });
  // Ctrl+O and Ctrl+Alt+N (the global shortcuts below) run the same New / Open as the menu.
  const fileShortcuts = useRef({});
  useEffect(() => {
    fileShortcuts.current = { open: () => fileInputRef.current?.click(), new: () => newScript() };
  });


  // Element ▾ and B I U S, drawn in two places like Plan's scene filter: in the top bar on wide windows,
  // and under 1366px in a row at the top of the writing pane (write-tools), so a touch screen without
  // a keyboard never loses them. CSS shows exactly one copy.
  const formatTools = (
    <>
      <Select
        className="type-select"
        keepFocus
        value={elementControlsEnabled ? activeBlock.type : ''}
        placeholder="Element"
        disabled={!editControlsEnabled}
        options={ELEMENT_MENU.map((s) => (s.action
          ? { value: s.action, label: s.label, hint: s.combo, checked: activeInDual && elementControlsEnabled }
          : { value: s.type, label: s.label, hint: s.combo }))}
        onChange={(v) => {
          // "Dual Dialogue" is an action on the speech, not a type: the control keeps showing the type.
          if (v === DUAL_SHORTCUT.action) editorRef.current?.toggleDual(activeId);
          else editorRef.current?.setType(activeId, v);
        }}
        ariaLabel="Element type"
        title={isLocked ? `Viewing — ${LOCK_COMBO} to edit` : 'Element type (Alt+1…8) · Dual Dialogue (Alt+D)'}
      />
      <div className={`fmt-seg${isLocked ? ' is-locked' : ''}${editControlsEnabled ? '' : ' is-disabled'}`} role="group" aria-label="Text formatting">
        {STYLES.map((k) => {
          const on = fmtState[k] && elementControlsEnabled;
          return (
            <button
              key={k}
              type="button"
              className={`fmt-btn fmt-${k}${on ? ' is-on' : ''}`}
              disabled={!editControlsEnabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editorRef.current?.format(k)}
              title={`${STYLE_INFO[k].label} (${STYLE_INFO[k].keys}) · Clear formatting: Ctrl+\\`}
              aria-label={STYLE_INFO[k].label}
              aria-pressed={on}
            >
              {k.toUpperCase()}
            </button>
          );
        })}
      </div>
    </>
  );

  // ---- Feature hints (lib/hints.js): Import Scenes → Analyze Value Shifts, and Populate Bio ----
  // A dot on Split / Characters, then a small card beside the tool once its panel is open. Shown
  // once each, only when it's calm; nothing runs until the writer clicks.
  const backupTipShown = shouldShowBackupToast({
    pages: layout.pageCount,
    words: analysis.words,
    state: saveStatus.state,
    supported: sync.supported,
    dismissedForever: backupTipClosed.forever,
    dismissedSession: backupTipClosed.session,
    busy: !!(milestone || exportToast || focusMode), // the corner is taken, or you're in Focus: later
    lastBackupAt: lastBackups[projectId] ?? null,
    savedAt: saved.at ?? null,
    storageKnown,
    family: BROWSER_FAMILY,
    standalone: RUNNING_STANDALONE,
    scenes: scenes.length,
    earlyDone: backupTipClosed.early,
    sample: meta.title === SAMPLE_SCRIPT.meta.title, // The Last Ferry isn't the writer's own pages
  });
  // A brand-new writer (the library was empty) gets the sample and Focus hints; anyone else has them done.
  const [hintStates, setHintStates] = useState(() => onboardHints(globalThis.localStorage, boot.fresh === true));
  const [activeHint, setActiveHint] = useState(null);
  const [feedbackDone, setFeedbackDone] = useState(() => feedbackPromptFinished(LOCAL)); // lib/feedbackPrompt.js
  const breakSig = useRef(null);
  // The hint whose button was clicked: its card steps aside for the tool's own menu or window.
  const [hintHandedOff, setHintHandedOff] = useState(null);
  const hintNow = useRef(() => ({}));
  const sceneCardCount = beats.filter((b) => b.sceneId).length;
  const shiftedCardCount = beats.filter((b) => b.sceneId && b.valueShift).length;
  const hintBusy = !!(focusMode || isLocked || inPlan || milestone || exportToast || backupTipShown);
  useEffect(() => {
    // What the hint timer needs, worked out when it asks (every few seconds), not after every keystroke.
    hintNow.current = () => ({
      scenes: scenes.length, pages: layout.pageCount, sceneCards: sceneCardCount, shiftedCards: shiftedCardCount,
      findings: showFormatStepper ? issues.filter((it) => !formatHidden.has(issueKey(it))).length : 0,
      speakerCount: analysis.characterList.length,
      speeches: analysis.characterList.reduce((n, c) => n + c.lines, 0),
      busy: hintBusy, characters, blocks, speakers, blank: scriptIsBlank(blocks),
      focusOnBar: focusShowing(), // on a phone Focus is in ⋮: no button to point at
    });
    // A natural break, for the feedback card: a panel, a dialog or Projects just closed, or Write ⇄ Plan.
    const sig = { dock, projects: drawerOpen, workspace, dialogs: document.querySelectorAll('dialog[open]').length };
    const was = breakSig.current;
    if (was && ((was.dock && !sig.dock) || (was.projects && !sig.projects) || was.workspace !== sig.workspace || was.dialogs > sig.dialogs)) {
      hintClock.current.breakAt = Date.now();
    }
    breakSig.current = sig;
  });
  useEffect(() => {
    const c = hintClock.current;
    if (!c.openedAt) c.openedAt = Date.now();
    // A new sitting (lib/feedbackPrompt.js): after a 4-hour break in this tab, or a reload after one,
    // the session starts over for the feedback count and the one-card-per-session tips.
    const newSitting = (now) => {
      sessionTyped.current = 0;
      c.sessionStart = now;
      c.breakAt = 0;
    };
    if (noteSittingActivity(SESSION, Date.now(), HINT_SESSION_KEY)) newSitting(Date.now());
    c.activeNotedAt = Date.now();
    const onKey = () => {
      const now = Date.now();
      c.lastKeyAt = now;
      if (now - (c.activeNotedAt || 0) < 60 * 1000) return; // the stored time is refreshed once a minute at most
      c.activeNotedAt = now;
      if (noteSittingActivity(SESSION, now, HINT_SESSION_KEY)) newSitting(now);
    };
    // Where the caret was in the script, so it can go back there after a hint's tool runs.
    const onOut = (e) => {
      const t = e.target;
      if (t?.classList?.contains('el-input')) c.caret = { el: t, start: t.selectionStart, end: t.selectionEnd };
    };
    const pane = scrollerRef.current;
    window.addEventListener('keydown', onKey, true);
    pane?.addEventListener('focusout', onOut);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      pane?.removeEventListener('focusout', onOut);
    };
  }, [scrollerRef]);
  const allHintsFinished = HINT_IDS.every((id) => hintStates[id]) && feedbackDone;
  useEffect(() => {
    if (allHintsFinished || activeHint) return undefined;
    let bio = { blocks: null, characters: null, gains: 0 }; // Populate Bio's dry run, redone only when the script or bios change
    const tick = () => {
      const s = hintNow.current();
      const c = hintClock.current;
      const calm = (settle, idle) => hintCalm({ now: Date.now(), lastKeyAt: c.lastKeyAt, openedAt: c.openedAt, busy: s.busy, settle, idle });
      if (!calm(HINT_ONBOARD_SETTLE_MS)) return; // the shortest wait; each hint's own is checked once it's picked
      let sessionHint = null;
      try {
        sessionHint = globalThis.sessionStorage?.getItem(HINT_SESSION_KEY) || null;
      } catch { /* blocked storage: no session limit to read */ }
      const ctx = {
        scenes: s.scenes, pages: s.pages, sceneCards: s.sceneCards, shiftedCards: s.shiftedCards, bioGains: 0,
        findings: s.findings, speakers: s.speakerCount, speeches: s.speeches, blank: s.blank, openedBlank: c.openedBlank,
        focusOnBar: s.focusOnBar,
      };
      let id = pickHint(hintStates, sessionHint, ctx);
      if (!id && !hintStates.populateBio) {
        if (bio.blocks !== s.blocks || bio.characters !== s.characters) {
          const r = populateBiosFromIntros(s.characters, s.blocks, s.speakers);
          bio = { blocks: s.blocks, characters: s.characters, gains: r.filled.length + r.created.length };
        }
        id = pickHint(hintStates, sessionHint, { ...ctx, bioGains: bio.gains });
      }
      if (id && !calm(hintSettle(id), hintIdle(id))) return;
      // Nothing else to show, and no card yet this session: the feedback card, at a natural pause.
      if (!id && !sessionHint && !feedbackDone && feedbackWanted({
        sessions: writingSessions(LOCAL), counted: sessionCounted(SESSION), online: globalThis.navigator?.onLine !== false,
      }) && feedbackPause({ now: Date.now(), sessionStart: c.sessionStart, lastKeyAt: c.lastKeyAt, breakAt: c.breakAt, busy: s.busy })) {
        id = FEEDBACK_HINT;
      }
      if (!id) return;
      try {
        globalThis.sessionStorage?.setItem(HINT_SESSION_KEY, id);
      } catch { /* blocked storage: the in-memory state still shows it once */ }
      setActiveHint(id);
    };
    const timer = setInterval(tick, 2000);
    return () => clearInterval(timer);
  }, [allHintsFinished, activeHint, hintStates, feedbackDone]);
  // Once per browser: a writer already writing before sessions were counted starts at 2 (lib/feedbackPrompt.js).
  useEffect(() => {
    projects.getAllProjects().then((list) => seedReturningWriter(LOCAL, list), () => {});
  }, []);
  // ⋮ → Send Feedback… opened any way (from the card or not): the feedback card is done for good.
  useEffect(() => {
    if (!feedbackOpen) return;
    finishFeedbackPrompt(LOCAL, 'done');
    setFeedbackDone(true);
    setActiveHint((a) => (a === FEEDBACK_HINT ? null : a));
  }, [feedbackOpen]);
  // draftlineapp.com/#feedback opens the form (lib/feedback.js): on arrival, or when an open tab follows the link.
  useEffect(() => {
    const open = () => {
      if (takeFeedbackLink()) setFeedbackOpen(true);
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);
  // Writing has started on the blank page: the sample card steps aside (not done: it can come back on
  // another blank page), and the Focus tip may follow at the next pause.
  useEffect(() => {
    if (activeHint === 'sample' && !scriptBlank) setActiveHint(null);
  }, [activeHint, scriptBlank]);
  // The writer got there another way (cards made by hand, a Value Shift set): the hint is done.
  useEffect(() => {
    const already = (activeHint === 'importScenes' && sceneCardCount > 0) || (activeHint === 'analyzeShifts' && shiftedCardCount > 0);
    if (already) {
      setHintStates((st) => markHint(globalThis.localStorage, activeHint, 'done', st));
      setActiveHint(null);
    }
  }, [activeHint, sceneCardCount, shiftedCardCount]);
  // Using the Format stepper or Doctor, spotlighting a character, or opening Plan, any way (even
  // before its hint ever showed), means that hint is never needed. It counts at the moment of use
  // (off → on), not while it stays on: otherwise Show tips again, clicked with a character still
  // spotlit, would be undone at once.
  const formatUsed = formatAt !== null || doctorOpen;
  const dialogueUsed = !!selectedChar;
  const usedBefore = useRef({ formatDoctor: false, dialogue: false, plan: false, focus: false });
  useEffect(() => {
    const now = { formatDoctor: formatUsed, dialogue: dialogueUsed, plan: inPlan, focus: focusMode };
    const used = Object.keys(now).filter((id) => now[id] && !usedBefore.current[id]);
    usedBefore.current = now;
    if (!used.length) return;
    setHintStates((st) => used.reduce((acc, id) => markHint(globalThis.localStorage, id, 'done', acc), st));
    setActiveHint((a) => (used.includes(a) ? null : a));
  }, [formatUsed, dialogueUsed, inPlan, focusMode]);
  /** A hinted tool was used (from the hint or not): that hint is done for good. */
  const hintToolUsed = useCallback((id) => {
    setHintStates((st) => markHint(globalThis.localStorage, id, 'done', st));
    setActiveHint((a) => (a === id ? null : a));
    setHintHandedOff(null);
    const c = hintClock.current;
    if (c.fromHint !== id) return;
    c.fromHint = null;
    // Only tools that change the script in place hand the cursor back; the others open a window, a
    // list, a spotlight or the Plan workspace, which keep focus themselves.
    if (!HINTS[id]?.caret) return;
    requestAnimationFrame(() => {
      const k = c.caret;
      if (!k?.el?.isConnected || k.el.offsetParent === null) return;
      k.el.focus({ preventScroll: true });
      try {
        k.el.setSelectionRange(k.start, k.end);
      } catch { /* the line changed meanwhile: focus is enough */ }
    });
  }, []);
  // Tools whose use is a click with no app state of its own (opening the Format stepper's list):
  // a click inside them, from the hint or not, ends that hint.
  useEffect(() => {
    const watched = HINT_IDS.filter((id) => HINTS[id].usedBy && hintStates[id] !== 'done');
    if (!watched.length) return undefined;
    const onClick = (e) => {
      for (const id of watched) if (e.target?.closest?.(HINTS[id].usedBy)) hintToolUsed(id);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [hintStates, hintToolUsed]);
  const runHint = () => {
    if (activeHint === FEEDBACK_HINT) {
      setFeedbackOpen(true); // ⋮ → Send Feedback…, opened directly (that ends the card: see below)
      return;
    }
    if (HINTS[activeHint].run && activeHint === 'sample') {
      loadSample(); // Sample… is inside the File menu: the card's button opens it directly
      return;
    }
    hintClock.current.fromHint = activeHint;
    setHintHandedOff(activeHint); // the tool takes over; closed without using it, the tip may come back another session
    hintTarget(HINTS[activeHint].target)?.click(); // exactly what clicking the tool does (its copy that's showing)
  };
  const dismissHint = () => {
    if (activeHint === FEEDBACK_HINT) {
      finishFeedbackPrompt(LOCAL, 'dismissed'); // Not now: never asked again
      setFeedbackDone(true);
      setActiveHint(null);
      return;
    }
    setHintStates((st) => markHint(globalThis.localStorage, activeHint, 'dismissed', st));
    setActiveHint(null);
  };
  const resetTips = () => {
    setHintStates(resetHints(globalThis.localStorage, globalThis.sessionStorage));
    setActiveHint(null);
    setHintHandedOff(null);
  };
  // Where the hint is now: a card beside the tool when its panel is open, else a dot on the button
  // that opens it (Analyze has no dot: it follows Import on the board). Hidden in Focus, Plan, Viewing.
  const hintHidden = !activeHint || hintHandedOff === activeHint || focusMode || inPlan || isLocked;
  // Is the tool's panel open (so the card can sit beside it)? The Format stepper and Plan are always on screen.
  const hintPanelOpen = {
    importScenes: showBoard,
    analyzeShifts: showBoard,
    populateBio: charactersOpen && characterTab !== 'dialogue',
    dialogue: charactersOpen && characterTab === 'dialogue',
    formatDoctor: true,
    plan: true,
    sample: true,
    focus: true,
    feedback: true, // ⋮ is in the top bar at every width
  }[activeHint] ?? false;
  const hintCardShown = !hintHidden && hintPanelOpen;
  // Characters already open on the other tab: the dot goes on the tab (clicking Characters would close it).
  const hintBeacon = hintHidden || hintPanelOpen ? null
    : activeHint === 'populateBio' && charactersOpen ? 'bios-tab'
      : activeHint === 'dialogue' && charactersOpen ? 'dialogue-tab' : HINTS[activeHint].beacon;
  const hintAction = activeHint === 'dialogue' && analysis.characterList[0] ? `Spotlight ${analysis.characterList[0].name}` : null;
  return (
    <>
      {/* The first Tab stop, shown only when focused: straight to the script (the line you were on), past the
          toolbar's 60-odd stops. Esc in the script still leaves it, as always. */}
      {showEditor && (
        <a
          className="skip-link"
          href="#script"
          onClick={(e) => {
            e.preventDefault();
            const line = document.querySelector('.sheet .el.is-active textarea.el-input') || document.querySelector('.sheet textarea.el-input');
            line?.focus();
          }}
        >
          Skip to script
        </a>
      )}
      <div
        className={[
          'app',
          `view-${focusMode ? 'page' : view}`,
          dock && !focusMode && (!inPlan || dock === 'snapshots') ? 'dock-open' : '',
          navVisible ? 'nav-open' : '',
          focusMode ? 'focus-mode' : '',
          noir ? NOIR_CLASS : '',
        ].filter(Boolean).join(' ')}
        data-canvas={canvasTheme}
      >
        <header className="bar" ref={barRef}>
          {/* Three zones: left (scenes · D · title ▾) never shrinks; the middle (file actions, element &
              formatting) gives way and clips, never overlaps; right (views, export, panels) never shrinks. */}
          {/* 1 · Left zone: identity */}
          <div className="bar-zone zone-left g-identity">
            <button
              ref={scenesBtnRef}
              className={`btn btn-icon${navVisible ? ' is-on-subtle' : ''}`}
              onClick={() => setNavOpen((o) => !o)}
              disabled={!showEditor}
              title="Scenes (Alt+S)"
              aria-label="Toggle scene list"
              aria-pressed={navVisible}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor" />
                <line x1="6" y1="2.5" x2="6" y2="13.5" stroke="currentColor" />
              </svg>
            </button>
            <BrandMenu onAbout={() => setHelpKind('about')} aboutOpen={helpKind === 'about'} />
            <div className={`doc-meta${authorCramped ? ' is-cramped' : ''}`}>
              <div className={`doc-switch${drawerOpen ? ' is-open' : ''}`}>
                {/* The wrapper sizes the field to its text (the hidden ::after copy), within its limits. */}
                <span className="doc-title-wrap" data-value={meta.title || 'Untitled'}>
                  <input
                    className="doc-title"
                    size={1}
                    value={meta.title}
                    onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
                    placeholder="Untitled"
                    aria-label="Script title"
                  />
                </span>
                <button
                  type="button"
                  className="doc-switch-btn"
                  data-projects-toggle
                  onClick={() => setDrawerOpen((o) => !o)}
                  title="Projects (Alt+P)"
                  aria-label="Projects"
                  aria-expanded={drawerOpen}
                >
                  <svg width="12" height="12" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>
              <span className="doc-by">by</span>
              <input
                ref={authorRef}
                className="doc-author"
                style={{ width: `calc(${Math.max(6, meta.author.length)} * 0.58em + 14px)` }}
                value={meta.author}
                onChange={(e) => setMeta((m) => ({ ...m, author: e.target.value }))}
                placeholder="Author"
                aria-label="Author"
              />
            </div>
            {/* [ Write | Plan ]: the two workspaces. Everything left of here is shared by both. */}
            <div className="seg ws-switch" role="radiogroup" aria-label="Workspace">
              {WORKSPACES.map(({ id, label, title, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={workspace === id}
                  className={`seg-btn ws-btn${workspace === id ? ' is-on' : ''}`}
                  data-workspace={id}
                  onClick={() => switchWorkspace(id)}
                  title={title}
                  aria-label={label}
                >
                  <Icon size={14} strokeWidth={1.75} aria-hidden />
                  <span className="ws-label">{label}</span>
                </button>
              ))}
            </div>
            {/* File ▾ (New · Open · Import · Title Page · exports · backup): with the identity, so it never
                shrinks away; outside any clipping box, so its list can drop down. */}
            <span className="file-menu">
              <Menu label="File" className="btn btn-file" items={fileItems} title="New, Open, Import, Title Page · Export · Backup" />
            </span>
            <input ref={fileInputRef} type="file" accept={`.fountain,.spmd,.txt,.fdx,.docx,${BACKUP_ACCEPT}`} hidden onChange={openFile} />
          </div>

          {/* 2 · Middle zone: File ▾, then the element & formatting tools */}
          <div className="bar-zone zone-middle">
          <span className="bar-sep" aria-hidden="true" />
          {/* Shrinks and clips if it ever runs out of room — it can never paint over a neighbour. */}
          <div className="zone-middle-tools">
          {/* Active element & formatting: only on a writing canvas (Page, Split, Focus) — not on the
              Scene Board or in Plan, where there's nothing to format and the room is better spent. */}
          <div className="bar-group g-format" hidden={!formatBarShown}>
            {formatTools}
            {/* Closes the Element · B I U S group, so it doesn't trail off into the bar's open space. */}
            <span className="bar-sep fmt-sep" aria-hidden="true" />
          </div>
          {/* Plan's tools for its scenes: the same slot, on Breakdowns and Stripboard (not Reports). */}
          {inPlan && planView !== 'reports' && planView !== 'budget' && <PlanFilter filter={planFilter} onChange={setPlanFilter} count={planCount} />}

          </div>
          </div>

          {/* 3 · Right zone, the same slots in both workspaces:
                 Write: [ Page | Split | Board | Shoot ]  Focus · Story Bible · Characters   · Snapshot · ⋮
                 Plan:  [ Breakdowns | Stripboard | Budget ]  Collapse All (Breakdowns) / + Shooting Day (Stripboard) · Snapshot · ⋮
                 (Shoot and Budget open a planned-feature preview; Reports is in ⋮; exports are all in File ▾.) */}
          <div className="bar-zone zone-right">
          <span className="bar-sep" aria-hidden="true" />
          {inPlan ? (
            <div className="seg plan-seg" role="radiogroup" aria-label="Plan view" ref={planSegRef}>
              {PLAN_TABS.map(({ id, label, title, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={planView === id}
                  aria-label={label}
                  className={`seg-btn${planView === id ? ' is-on' : ''}`}
                  onClick={() => setPlanView(id)}
                  title={`${label}: ${title}`}
                >
                  <Icon size={14} strokeWidth={1.75} aria-hidden />
                  <span className="seg-label">{label}</span>
                </button>
              ))}
              {PLAN_PLANNED_TABS.map(({ id, label, title }) => {
                const Icon = PLAN_PLANNED_ICONS[id];
                return (
                  <button key={id} type="button" aria-haspopup="dialog" aria-label={label} className="seg-btn" onClick={(e) => openPlanned(id, e.currentTarget)} title={`${label}: ${title}`}>
                    <Icon size={14} strokeWidth={1.75} aria-hidden />
                    <span className="seg-label">{label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
          <div className="seg view-seg" role="radiogroup" aria-label="Workspace view (Alt+B cycles)" ref={viewSegRef}>
            {writeViewList.map(({ id, label, title, Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={view === id}
                aria-label={label}
                className={`seg-btn${view === id ? ' is-on' : ''}${id === 'split' && hintBeacon === 'split' ? ' has-hint-beacon' : ''}`}
                onClick={() => setView(id)}
                title={`${label}: ${title} · Alt+B cycles`}
              >
                <Icon size={14} strokeWidth={1.75} aria-hidden />
                <span className="seg-label">{label}</span>
              </button>
            ))}
            {/* Shoot: a preview of the planned DraftLine Pro workspace; never a view of its own (yet), and not in Alt+B. */}
            <button type="button" aria-haspopup="dialog" aria-label={SHOOT_TAB.label} className="seg-btn" onClick={(e) => openPlanned('shoot', e.currentTarget)} title={`${SHOOT_TAB.label}: ${SHOOT_TAB.title}`}>
              <FileCheck2 size={14} strokeWidth={1.75} aria-hidden />
              <span className="seg-label">{SHOOT_TAB.label}</span>
            </button>
          </div>
          )}

          {/* Workspace tools, then the utilities both share (Snapshot, ⋮) */}
          <div className="bar-group bar-right">
            {inPlan && planView === 'breakdowns' && (
              <button
                ref={planFoldBtnRef}
                type="button"
                className="btn btn-plan-fold"
                onClick={foldAllPlan}
                disabled={!scenes.length}
                title="Open or fold every scene’s breakdown"
              >
                {planAllFolded ? 'Expand All' : 'Collapse All'}
              </button>
            )}
            {inPlan && planView === 'stripboard' && scheduleIsReadable(production.schedule) && (
              <button
                type="button"
                className="btn btn-plan-day"
                onClick={addShootingDay}
                disabled={!scenes.length}
                title={production.schedule ? 'Add another shooting day at the end' : 'Start a shooting schedule: arrange scenes into shooting days (your script is never changed)'}
                aria-label="Add shooting day"
              >
                {/* "+ Shooting Day" from 1024 px, "+ Day" below, a calendar-plus below 375 px (App.css) */}
                <Plus size={14} strokeWidth={2} aria-hidden="true" className="day-plus" />
                <span className="day-long">Shooting Day</span>
                <span className="day-short">Day</span>
                <CalendarPlus size={16} strokeWidth={1.75} aria-hidden="true" className="day-icon" />
              </button>
            )}
            {inPlan && planView === 'budget' && budgetReadable(production.budget) && !newerProject && (
              <button
                type="button"
                className="btn btn-plan-cost"
                onClick={(e) => { const anchor = e.currentTarget; setAddCost((a) => ({ anchor, n: (a?.n || 0) + 1 })); }}
                title="Add a cost of your own: crew, equipment, catering, a permit…"
                aria-label="Add cost"
                aria-haspopup="dialog"
              >
                {/* "+ Cost"; a plus alone under 375 px, like + Day (App.css) */}
                <Plus size={14} strokeWidth={2} aria-hidden="true" />
                <span className="cost-label">Cost</span>
              </button>
            )}
            <button ref={focusBtnRef} className="btn btn-focus" hidden={inPlan} onClick={() => setFocusMode(true)} title="Hide everything but the page (Esc to exit)">Focus</button>
            <button
              ref={bibleBtnRef}
              hidden={inPlan}
              className={`btn btn-bible${bibleOpen ? ' is-on' : ''}`}
              onClick={() => setDock((d) => toggleDock(d, 'bible'))}
              title="Story Bible: DNA · Notes · Glossary (Alt+I)"
              aria-pressed={bibleOpen}
            >
              Story Bible
            </button>
            <button
              ref={charactersBtnRef}
              hidden={inPlan}
              className={`btn btn-accent${charactersOpen ? ' is-on' : ''}${hintBeacon === 'characters' ? ' has-hint-beacon' : ''}`}
              onClick={() => setDock((d) => toggleDock(d, 'characters'))}
              title="Characters: Bios · Dialogue (Alt+C · Alt+T opens Dialogue)"
              aria-pressed={charactersOpen}
            >
              Characters
            </button>
            <button
              className={`btn btn-snapshot${snapshotsOpen ? ' is-on-subtle' : ''}`}
              onClick={() => setSnapshotPrompt(true)}
              title={`Snapshot this draft — a labelled checkpoint you can restore${revisions.length ? ` · ${revisions.length} saved (⋮ → View Snapshots)` : ''}`}
              aria-label="Snapshot"
            >
              <svg className="snap-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2.5 5h2l1.2-1.6h4.6L11.5 5h2a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                <circle cx="8" cy="9.2" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              <span className="snap-label">Snapshot</span>
              {revisions.length > 0 && <span className="btn-count" aria-label={`${revisions.length} saved`}>{revisions.length}</span>}
            </button>
            <Menu
              label={<span className="kebab" aria-hidden="true">⋮</span>}
              caret={false}
              className="btn btn-kebab"
              align="right"
              title="More: snapshots, margin notes, Format Doctor, keyboard shortcuts, User Guide, about"
              ariaLabel="More"
              items={() => moreMenuItems({
                // Checked as the menu opens: what the toolbar is showing isn't repeated here. In Plan
                // the Write panels don't apply, so they never show; Plan's own tools do when tucked away.
                // Undo / Redo are always reachable: the status bar's (until it runs out of room, lib/statusFit.js),
                // and, on a touch phone, always here too, whether or not the element row is up (it comes and goes
                // with the keyboard and the cursor, and a menu that changed with it would be unpredictable).
                // A narrow tablet, or any width where the status bar's are tucked away, lists them here as well.
                history: !phoneView && onScreen(statusRef.current?.querySelector('.status-history'))
                  ? null
                  : { undo, redo, canUndo: canUndo && !isLocked, canRedo: canRedo && !isLocked },
                bibleOnBar: inPlan || isOnBar(bibleBtnRef.current, barRef.current),
                charactersOnBar: inPlan || isOnBar(charactersBtnRef.current, barRef.current),
                onBible: () => setDock((d) => openDock(d, 'bible')),
                onCharacters: () => setDock((d) => openDock(d, 'characters')),
                onSnapshots: () => setDock((d) => openDock(d, 'snapshots')),
                snapshotCount: revisions.length,
                onNotes: () => {
                  setNoteId(null);
                  setDock((d) => openDock(d, 'notes'));
                },
                noteCount,
                onShortcuts: () => setHelpKind('shortcuts'),
                onFormatDoctor: openDoctor,
                onReports: openReports,
                onRenumberCast: inPlan && planView === 'stripboard' && production.castNumbers && scheduleIsReadable(production.schedule) ? () => setRenumberOpen(true) : null,
                // Table Read (the player) and Co-Write (a preview): Write only
                onTableRead: inPlan ? null : openTableRead,
                onCoWrite: inPlan ? null : () => openPlanned('coWrite'),
                issueCount: issues.length,
                onAbout: () => setHelpKind('about'),
                onFeedback: () => setFeedbackOpen(true),
                onSettings: () => setSettingsAt('top'),
                onGuide: () => setGuideOpen(true),
                focusOnBar: inPlan || focusShowing(),
                onFocus: () => setFocusMode(true),
                // Phones hide the Scenes button (App.css): the list is here instead.
                scenesOnBar: inPlan || !showEditor || isOnBar(scenesBtnRef.current, barRef.current),
                onScenes: () => setNavOpen((o) => !o),
                touch: touchUi, // no Keyboard Shortcuts item on a touch screen
                writeViews: inPlan ? null : {
                  onBar: isOnBar(viewSegRef.current, barRef.current),
                  views: [
                    ...writeViewList.map((v) => ({ label: v.label, on: view === v.id, onSelect: () => setView(v.id) })),
                    { label: SHOOT_TAB.label, on: false, onSelect: () => openPlanned('shoot') },
                  ],
                },
                planTools: inPlan ? {
                  viewsOnBar: isOnBar(planSegRef.current, barRef.current),
                  views: [
                    ...PLAN_TABS.map((v) => ({ label: v.label, on: planView === v.id, onSelect: () => setPlanView(v.id) })),
                    ...PLAN_PLANNED_TABS.map((v) => ({ label: v.label, on: false, onSelect: () => openPlanned(v.id) })),
                  ],
                  hasScenes: scenes.length > 0,
                  foldOnBar: planView !== 'breakdowns' || isOnBar(planFoldBtnRef.current, barRef.current),
                  foldLabel: planAllFolded ? 'Expand All' : 'Collapse All',
                  onFold: foldAllPlan,
                } : null,
              })}
            />
          </div>
          </div>
        </header>

        <Navigator
          open={navVisible}
          scenes={scenes}
          acts={acts}
          pageCount={layout.pageCount}
          currentSceneId={currentSceneId}
          // On a phone the list covers the page: after a jump it closes, so the scene you picked is in view.
          onJump={phoneWidth ? (...args) => { setNavOpen(false); jumpTo(...args); } : jumpTo}
          onClose={() => setNavOpen(false)}
          coverVisible={coverVisible}
          onShowCover={showCover}
          menuFor={sceneMenuFor}
          cutId={sceneClip?.kind === 'cut' && sceneClip.projectId === projectId ? sceneClip.sceneId : null}
        />

        {tableRead && (
          <TableRead
            key={projectId}
            blocks={blocks}
            target={readTarget}
            acts={acts}
            speakers={speakerNames}
            genders={bioGenders}
            sceneNumbers={analysis.sceneNumbers}
            projectId={projectId}
            hidden={!showEditor}
            scrollerRef={scrollerEl}
            onReading={setReadingId}
            onClose={closeTableRead}
            returnFocus={tableRead.from}
          />
        )}

        <div className="workspace">
          {/* The writing pane: under 1366px, Element and B I U S move here from the top bar (formatTools). */}
          <div className="write-pane" hidden={!showEditor}>
          <div className="write-tools" ref={writeToolsRef} role="toolbar" aria-label="Element and formatting" hidden={focusMode}>
            {formatTools}
            {/* Under 1100px Focus leaves the top bar for here (App.css); on phones it's in ⋮. Never greyed out by Viewing: it only hides things. */}
            <button ref={focusRowBtnRef} className="btn btn-focus" onClick={() => setFocusMode(true)} title="Hide everything but the page (Esc to exit)">Focus</button>
          </div>
          <main className="scroller" ref={scrollerRef} hidden={!showEditor}>
            {find.open && showEditor && (
              <div className="find-dock">
                <FindBar
                  state={find}
                  total={findList.length}
                  index={Math.max(0, findCur)}
                  locked={isLocked}
                  focusSignal={findFocus}
                  onChange={changeFind}
                  onStep={stepFind}
                  onReplace={replaceOne}
                  onReplaceAll={replaceAll}
                  onClose={closeFind}
                />
              </div>
            )}
            {coverVisible && (
              <div
                className="cover-wrap"
                style={{ '--in': `${Math.max(6, Math.round(16 * effectiveZoom)) * 6}px` }}
              >
                <div className="cover-tools">
                  <span className="cover-label">Page 0 · Title Page</span>
                  <button className="cover-btn" onClick={() => setTitleOpen(true)}>Edit</button>
                  <button className="cover-btn cover-primary" onClick={backToScript}>Back to Script ↓</button>
                  <button
                    className="cover-btn cover-close"
                    onClick={() => setCoverVisible(false)}
                    aria-label="Hide the title page"
                    title="Hide the title page (it still prints)"
                  >
                    ×
                  </button>
                </div>
                <TitlePageSheet meta={meta} className="cover-sheet" specStamp={specStamp} placeholders />
              </div>
            )}
            <Editor
              key={projectId}
              ref={editorRef}
              blocks={blocks}
              items={items}
              layout={layout}
              sceneNumbers={analysis.sceneNumbers}
              cast={castNames}
              findHits={findHits}
              activeId={activeId}
              highlightId={hoverId}
              readingId={tableRead ? readingId : null}
              spotlight={filter?.ids ?? null}
              dense={densityMode && density.dense ? density.ids : null}
              zoom={effectiveZoom}
              hidden={!showEditor}
              onCommit={commitBlocks}
              onTextChange={updateBlockText}
              onFormatState={setFmtState}
              openNoteId={notesOpen && !focusMode ? noteId : null}
              onOpenNote={openNote}
              onUndo={undo}
              onRedo={redo}
              onActiveChange={onActiveChange}
              onMeasure={onMeasure}
              reflow={phoneView}
              onNotice={notify}
              locked={isLocked}
              onLockedEdit={notifyLocked}
            />
          </main>
          </div>
          {showBoard && (
            <Suspense fallback={<div className="board-loading" aria-busy="true" />}>
            <BeatBoard
              key={projectId}
              beats={beats}
              onChange={setBeats}
              onMoveCard={moveCard}
              onExport={exportOutline}
              compact={view === 'split'}
              actMode={actMode}
              onActModeChange={changeActMode}
              scenes={boardScenes}
              pageCount={layout.pageCount}
              onJump={jumpTo}
              getBlocks={getBlocks}
              hidden={inPlan}
              onToolUsed={hintToolUsed}
            />
            </Suspense>
          )}
          {inPlan && (
            <Suspense fallback={<div className="plan" aria-busy="true" />}>
              <PlanningWorkspace
                view={planView}
                fold={planFold}
                onToggleCard={togglePlanCard}
                blocks={blocks}
                analysis={analysis}
                scenes={scenes}
                production={production}
                elementOps={elementOps}
                stripView={production.schedule ? stripViewOf(projectId) : 'script'}
                onStripView={chooseStripView}
                scheduleOps={scheduleIsReadable(production.schedule) ? scheduleOps : null}
                unattached={unattached}
                onAttach={attachUnattached}
                onRemoveUnattached={removeUnattached}
                onNotes={(id, text) => setProduction((p) => setSceneNotes(p, id, text))}
                onOpenScene={openSceneInWrite}
                layout={layout}
                onOpenCharacter={openCharacterInWrite}
                onReportCsv={exportReport}
                filter={planFilter}
                onFilter={setPlanFilter}
                onCount={setPlanCount}
                budgetStep={budgetStep}
                budgetReadOnly={newerProject}
                addCost={addCost}
                budgetFocus={budgetFocus}
                onOpenBudget={openBudgetRow}
                notify={notify}
              />
            </Suspense>
          )}
        </div>

        <CharactersDrawer
          key={`characters-${projectId}`}
          open={charactersOpen && !focusMode && !inPlan}
          onClose={() => setDock((d) => closeDock(d, 'characters'))}
          tab={characterTab}
          onTabChange={setCharacterTab}
          characters={characters}
          onCharactersChange={setCharacters}
          speakers={speakers}
          onRenameCharacter={setRenameFrom}
          revealBio={revealBio}
          dictionary={dictionary}
          onOpenGlossary={openGlossary}
          onPopulateBios={() => {
            // Characters → Populate Bio (lib/characterIntros.js): blank fields only, never what you typed.
            const r = populateBiosFromIntros(characters, blocks, speakers);
            if (r.filled.length) setCharacters(r.list);
            return r;
          }}
          onToolUsed={hintToolUsed}
          tabBeacon={{ 'bios-tab': 'bios', 'dialogue-tab': 'dialogue' }[hintBeacon] ?? null}
          dialogue={{
            analysis,
            pageOfBlock: layout.pageOfBlock,
            selected: selectedChar,
            onSelect: selectCharacter,
            onEditText: updateBlockText,
            onJump: jumpTo,
            onHover: setHoverId,
          }}
        />

        <footer className={statusClass} ref={statusRef} data-fit="0">
          {/* Left: what you're typing, then telemetry — saved / synced, Edit lock, scenes, notes, words.
              Format Doctor isn't here: its stepper (right) is its control, and ⋮ → Format Doctor opens it any time. */}
          <div className="status-left">
            <span className="status-type">
              {inPlan ? `Plan · ${PLAN_VIEWS.find((v) => v.id === planView).label}`
                : activeBlock && showEditor ? ELEMENT_META[activeBlock.type].label : VIEWS.find((v) => v.id === view).label}
            </span>
            {hints && showEditor && !isLocked && (
              <span className="status-hints">
                <kbd>Enter</kbd> {hints.enter}
                <kbd>Tab</kbd> {hints.tab}
              </span>
            )}
            <button
              type="button"
              className={`status-save is-${saveStatus.tone}${saveStatus.busy ? ' is-busy' : ''}`}
              onClick={onSaveStatusClick}
              aria-label={saveStatus.label}
              title={[saveStatus.title, saveStatus.busy ? 'Saving…' : saved.at ? `Last saved ${timeLabel(saved.at)}` : '', !online && saved.ok ? 'Offline: everything still saves on this device' : ''].filter(Boolean).join(' · ')}
            >
              <span className="save-dot" aria-hidden="true" />
              <span className="status-save-label">{saveStatus.label}</span>
            </button>
            <LockBadge locked={isLocked} newer={newerProject} onToggle={toggleLock} />
            {/* Counts: the first thing to give way when the bar is short of room (also in Scenes and Reports). */}
            <span className="status-counts">
            {settings.showCounts && <span>{analysis.sceneCount} scenes</span>}
            {noteCount > 0 && (
              <button
                type="button"
                className="status-btn"
                onClick={() => {
                  if (notesOpen) closeNotes(false);
                  else {
                    setNoteId(null);
                    setDock((d) => openDock(d, 'notes'));
                  }
                }}
                title={`Margin notes${resolvedNoteCount ? ` (${resolvedNoteCount} resolved)` : ''} — private: not in PDF or Fountain, kept in Backup Project`}
              >
                {noteCount} {noteCount === 1 ? 'note' : 'notes'}
              </button>
            )}
            {settings.showCounts && <span>{analysis.words.toLocaleString()} words</span>}
            </span>
          </div>
          <span className="status-spacer" />
          {/* Right: active tool steppers [Dialogue] [Density], then the view — page, paper, undo, zoom. */}
          <div className="status-right">
            <div className="status-tools" hidden={inPlan}>
              {filter && (
                <DialogueStepper
                  name={filter.name}
                  stops={dialogueStopList}
                  index={dialogueIndex}
                  onStep={stepSpeech}
                  onGo={jumpToSpeech}
                  onClear={() => setSelectedChar(null)}
                />
              )}
              {findOn && !find.open && (
                <FindStepper
                  matches={findList}
                  index={findCur}
                  query={find.query}
                  blocksById={blocksById}
                  pageOfBlock={layout.pageOfBlock}
                  onStep={(dir) => stepFind(dir === 'prev' ? -1 : 1)}
                  onGo={(i) => stepFind({ index: i })}
                  onOpen={() => openFind(false)}
                  onDismiss={endFind}
                />
              )}
              {showFormatStepper && (
                <FormatStepper
                  issues={issues}
                  index={formatIndex}
                  pageOfBlock={layout.pageOfBlock}
                  onStep={(dir) => jumpToIssue(stepRisk(formatIndex, issues.length, dir))}
                  onGo={jumpToIssue}
                  onFix={(it) => fixIssues([it])}
                  onIgnore={ignoreIssue}
                  onOpenDoctor={openDoctor}
                  onDismiss={() => setFormatHidden(new Set(issues.map(issueKey)))}
                />
              )}
              <DensityStepper
                density={density}
                on={densityMode}
                index={densityIndex}
                locations={densityLocations}
                onStep={(dir) => {
                  setDensityMode(true); // ‹ › before the highlights are on turns them on
                  jumpToRisk(stepRisk(densityMode ? densityIndex : -1, density.dense, dir));
                }}
                onGo={(i) => {
                  setDensityMode(true);
                  jumpToRisk(stepRisk(densityIndex, density.dense, { type: 'go', index: i }));
                }}
                onOff={() => {
                  setDensityMode(false);
                  setDensityIndex(-1);
                }}
              />
              {noir && (
                <button type="button" className="status-noir" onClick={() => setNoirMode(false)} title={`Film Noir — ${NOIR_COMBO} or Esc to leave`}>
                  <span aria-hidden="true">🌧</span> Noir Active · Esc to exit
                </button>
              )}
            </div>
            <span title="54 lines per page">
              {currentPage && showEditor ? `p. ${currentPage} of ${layout.pageCount}` : `${layout.pageCount} ${layout.pageCount === 1 ? 'page' : 'pages'}`}
            </span>
            <button
              type="button"
              className={`mini status-canvas is-${canvasTheme}`}
              onClick={toggleCanvasTheme}
              title={`Page colour: ${canvasThemeInfo(canvasTheme).label}. Switch to ${themeNext.label} — ${themeNext.hint}`}
              aria-label={`Page colour: ${canvasThemeInfo(canvasTheme).label}. Switch to ${themeNext.label}`}
            >
              <span className="canvas-swatch" aria-hidden="true" />
              <span className="canvas-label">{canvasThemeInfo(canvasTheme).label}</span>
            </button>
            <span className="status-history">
              <button className="mini" onClick={undo} disabled={!canUndo || isLocked} aria-label="Undo" title="Undo script edit (Ctrl+Z)">↶</button>
              <button className="mini" onClick={redo} disabled={!canRedo || isLocked} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">↷</button>
            </span>
            {/* The phone writing view has no page to zoom: no zoom controls there. */}
            {!phoneView && (
            <span className="status-zoom">
              <button className="mini" onClick={() => zoomBy(-1)} aria-label="Zoom out">−</button>
              <button
                className="mini zoom-val"
                onClick={() => setZoom(1)}
                title={isFitted ? 'Shrunk to fit beside the open panels · click to reset zoom' : 'Reset zoom'}
              >
                {zoomPct(effectiveZoom)}%{isFitted ? ' fit' : ''}
              </button>
              <button className="mini" onClick={() => zoomBy(1)} aria-label="Zoom in">+</button>
            </span>
            )}
          </div>
        </footer>

        {focusMode && (
          <div className="focus-controls">
            <button type="button" className="focus-exit" onClick={toggleCanvasTheme} title={`Switch to ${themeNext.label}`}>
              {themeNext.label}
            </button>
            <button type="button" className="focus-exit" onClick={() => setFocusMode(false)}>Exit focus<span className="focus-exit-key"> · Esc</span></button>
          </div>
        )}
        {syncConflict && (
          <SyncConflictModal
            title={syncConflict.there.title}
            folderName={folderSync.getState().folderName}
            theirsAt={syncConflict.there.updatedAt}
            oursAt={saved.at}
            onKeepMine={keepMyVersion}
            onUseTheirs={useFolderVersion}
            onLater={() => setSyncConflict(null)}
          />
        )}
        {tabConflict && (
          <SyncConflictModal
            key={tabConflict.kind}
            source={tabConflict.kind === 'changed' ? 'tab' : 'deleted'}
            closedTab={tabConflict.kind === 'orphan'}
            title={tabConflict.title}
            theirsAt={tabConflict.stored?.updatedAt}
            dirty={tabConflict.kind === 'orphan' || dirty}
            busy={tabBusy}
            onKeepMine={resolveTabKeepMine}
            onUseTheirs={resolveTabUseTheirs}
            onLater={() => {}}
          />
        )}
        {renumberOpen && (
        <RenumberCastModal
          count={Object.keys(production.castNumbers || {}).length}
          onConfirm={scheduleOps.renumberCast}
          onClose={() => setRenumberOpen(false)}
          returnFocus={barRef.current?.querySelector('.btn-kebab') || null}
        />
      )}
      {planned && <PlannedFeatureModal id={planned.id} returnFocus={planned.from} onClose={() => setPlanned(null)} />}
        {feedbackOpen && (
          <Suspense fallback={null}>
            <FeedbackModal
              onClose={() => setFeedbackOpen(false)}
              onSent={() => {
                setFeedbackOpen(false);
                notify('Thank you for your feedback!', 4000);
              }}
              onFailed={() => notify('Could not send feedback. Check your internet connection.', 4000)}
            />
          </Suspense>
        )}
        {toast && <div className="toast" role="status">{toast}</div>}
        {exportToast && (
          <ExportToast
            key={exportToast.key}
            fileName={exportToast.fileName}
            message={exportToast.message || undefined}
            tip={exportToast.tip}
            onClose={closeExportToast}
          />
        )}
        {milestone && (
          <div className="milestone-toast" role="status" key={milestone}>
            {(() => {
              const Icon = MILESTONE_ICONS[milestone];
              return Icon ? <Icon size={15} strokeWidth={1.75} aria-hidden className="milestone-icon" /> : null;
            })()}
            <span>{MILESTONES[milestone]}</span>
          </div>
        )}
        {hintCardShown && (
          <HintCard id={activeHint} action={hintAction} onAction={runHint} onDismiss={dismissHint} />
        )}
        {showElementBar({
          phone: phoneWidth, touch: touchUi, writing: writingOnPhone, editor: showEditor && !!activeBlock, locked: isLocked,
        }) && (
          // Phones: Scene · Action · Character · Dialogue · ( ) · Transition on top of the keyboard.
          <ElementBar type={activeBlock.type} onPick={(t) => editorRef.current?.setType(activeId, t, { keepCaret: true })}
            onUndo={undo} onRedo={redo} canUndo={canUndo} canRedo={canRedo} />
        )}
        {backupTipShown && (
          <BackupToast
            copy={backupToastCopy({ supported: sync.supported, family: BROWSER_FAMILY, standalone: RUNNING_STANDALONE })}
            onAction={() => {
              closeBackupTip();
              if (sync.supported) openStorage('folder');
              else backupProject();
            }}
            onDismiss={() => closeBackupTip()}
            onNever={() => closeBackupTip(true)}
          />
        )}
        {bibleExportOpen && (
          // Export → Story Bible (PDF)…: loads (with lib/biblePdfExport.js) the first time it's opened.
          <Suspense fallback={null}>
            <ExportBibleModal project={{ meta, storyDna, storyNotes, characters, actMode }} onClose={() => setBibleExportOpen(false)} />
          </Suspense>
        )}
        {budgetPdf && (
          // Export → Budget (PDF)…: Summary or Detailed; loads with lib/budgetExport.js's report.
          <Suspense fallback={null}>
            <ExportBudgetModal data={budgetPdf} onClose={() => setBudgetPdf(null)} />
          </Suspense>
        )}
        {pendingDelete && (
          <DeleteProjectModal
            key={`${pendingDelete.id}-${pendingDelete.stage}`}
            title={pendingDelete.title}
            synced={sync.active}
            folderName={sync.folderName}
            stage={pendingDelete.stage}
            failed={pendingDelete.failed}
            busy={pendingDelete.busy}
            onConfirm={confirmDelete}
            onHardDelete={hardDelete}
            onPurge={purgeMissing}
            onCancel={cancelDelete}
          />
        )}
        <CueBioCard root={scrollerEl} characters={characters} onEdit={editBio} disabled={!showEditor || printing} />

        <ProjectBibleDrawer
          key={`bible-${projectId}`}
          open={bibleOpen && !focusMode && !inPlan}
          onClose={() => setDock((d) => closeDock(d, 'bible'))}
          tab={bibleTab}
          onTabChange={setBibleTab}
          projectTitle={meta.title}
          storyNotes={storyNotes}
          onStoryNotesChange={setStoryNotes}
          actMode={actMode}
          onActModeChange={changeActMode}
          onRealignActs={realignStoryActs}
          storyDna={storyDna}
          onStoryDnaChange={changeStoryDna}
          dictionary={dictionary}
          onDictionaryEdit={editDictionary}
          glossaryTerm={glossaryTerm}
          onOpenTerm={openGlossary}
        />

        <SnapshotsDrawer
          open={snapshotsOpen && !focusMode}
          revisions={allSnapshots}
          folderName={sync.active ? sync.folderName : null}
          projectTitle={meta.title}
          onClose={() => setDock((d) => closeDock(d, 'snapshots'))}
          onSnapshot={() => setSnapshotPrompt(true)}
          onRestore={(id) => setRestoreId(id)}
          onCompare={(id) => setCompareId(id)}
          onDelete={deleteSnapshot}
        />

        <NotesDrawer
          open={notesOpen && !focusMode && !inPlan}
          blocks={blocks}
          noteId={noteId}
          pageOf={layout.pageOfBlock}
          projectTitle={meta.title}
          signature={noteSig}
          onSign={signNotes}
          onSelect={(id) => {
            openNote(id);
            editorRef.current?.revealBlock?.(id);
          }}
          onChange={changeNote}
          onDelete={deleteNote}
          onRestoreVersion={restoreNote}
          onResolve={resolveNoteById}
          onReopen={reopenNoteById}
          onJump={(id) => editorRef.current?.focusBlock(id)}
          onClose={closeNotes}
          onReviewResolve={reviewResolve}
          onReviewReopen={reviewReopen}
          onReviewRemove={reviewRemove}
          onBringIn={openBringIn}
        />

        {snapshotPrompt && (
          <SnapshotPrompt
            count={revisions.length}
            onSave={takeSnapshot}
            onViewAll={() => {
              setSnapshotPrompt(false);
              setDock((d) => openDock(d, 'snapshots'));
            }}
            onClose={() => setSnapshotPrompt(false)}
          />
        )}
        {compareId && getRevision(allSnapshots, compareId) && (
          <Suspense fallback={null}>
            <SnapshotCompare
              key={compareId}
              revision={getRevision(allSnapshots, compareId)}
              current={blocks}
              restore={compareRestore}
              onClose={() => setCompareId(null)}
            />
          </Suspense>
        )}
        {compareWithOpen && (
          <Suspense fallback={null}>
            <CompareWithModal
              loadChoices={loadCompareChoices}
              onClose={() => setCompareWithOpen(false)}
              onScript={(p) => { setCompareWithOpen(false); setCompareOther({ title: p.title?.trim() || 'Untitled', kind: 'script', script: p.script }); }}
              onFile={(f) => { setCompareWithOpen(false); setCompareOther({ title: f.title, kind: 'file', fileName: f.fileName, script: f.script }); }}
              onSnapshots={() => { setCompareWithOpen(false); setDock((d) => openDock(d, 'snapshots')); }}
            />
          </Suspense>
        )}
        {bringInOpen && (
          <Suspense fallback={null}>
            <CompareWithModal
              notes
              loadChoices={loadCompareChoices}
              onClose={() => setBringInOpen(false)}
              onScript={(p) => { setBringInOpen(false); setBringInFile({ title: p.title?.trim() || 'Untitled', script: p.script }); }}
              onFile={(f) => { setBringInOpen(false); setBringInFile({ title: f.title, script: f.script }); }}
            />
          </Suspense>
        )}
        {bringInFile && (
          <Suspense fallback={null}>
            <ImportNotesModal
              blocks={blocks}
              file={bringInFile}
              onApply={applyBringIn}
              onOpenNotes={() => { setBringInFile(null); setNoteId(null); setDock('notes'); }}
              onClose={() => setBringInFile(null)}
            />
          </Suspense>
        )}
        {compareOther && (
          <Suspense fallback={null}>
            <SnapshotCompare
              key={`${compareOther.kind}:${compareOther.title}`}
              other={compareOther}
              current={blocks}
              restore={compareRestore}
              onClose={() => setCompareOther(null)}
            />
          </Suspense>
        )}
        {restoreId && getRevision(allSnapshots, restoreId) && (
          <RestorePrompt
            revision={getRevision(allSnapshots, restoreId)}
            dirty={!revisions.length || JSON.stringify(revisions[revisions.length - 1].script) !== JSON.stringify(blocks)}
            onRestore={(keep) => restoreSnapshot(restoreId, keep)}
            onClose={() => setRestoreId(null)}
          />
        )}

        <ProjectsDrawer
          open={drawerOpen}
          activeId={projectId}
          live={{ title: meta.title, author: meta.author, pages: layout.pageCount, scenes: analysis.sceneCount, updatedAt: saved.at, dirty }}
          loadProjects={loadLibrary}
          libraryRev={libraryRev}
          sync={sync}
          onClose={() => setDrawerOpen(false)}
          onSwitch={switchProject}
          onCreate={newScript}
          onRename={renameProject}
          onDuplicate={duplicateProject}
          onExport={exportProject}
          onDelete={deleteProject}
          onToggleLock={toggleProjectLock}
          loadTrash={sync.active ? null : () => localSnaps.trashed()}
          onUntrash={untrashProject}
        />

        {settingsAt && (
          <Suspense fallback={null}>
            <SettingsModal
              settings={settings}
              onChange={changeSettings}
              canvas={canvasTheme}
              onCanvas={(next) => {
                setCanvasTheme(next);
                writeCanvasTheme(next);
              }}
              storage={storageControls}
              focus={settingsAt === 'top' ? null : settingsAt}
              tips={{ finished: HINT_IDS.filter((id) => hintStates[id]).length, total: HINT_IDS.length, onReset: resetTips }}
              onClose={() => setSettingsAt(null)}
            />
          </Suspense>
        )}

        {guideOpen && (
          <Suspense fallback={null}>
            <UserGuideModal onClose={() => setGuideOpen(false)} />
          </Suspense>
        )}

        <Suspense fallback={null}>
        {helpKind && (
          <HelpModal
            kind={helpKind}
            storage={{ ok: saved.ok, savedAt: saved.at, bytes: JSON.stringify({ meta, blocks, beats, characters, storyNotes, storyDna, production }).length, countProjects: () => projects.getAllProjects().then((l) => l.length), sync }}
            onClose={() => setHelpKind(null)}
            tipsFinished={HINT_IDS.filter((id) => hintStates[id]).length}
            tipsTotal={HINT_IDS.length}
            onResetTips={resetTips}
          />
        )}

        {doctorOpen && (
          <FormatDoctorModal
            issues={issues}
            pageOfBlock={layout.pageOfBlock}
            onFix={(it) => fixIssues([it])}
            onFixAll={() => fixIssues(issues, { bulk: true })}
            onFixGroup={(list) => fixIssues(list, { snapshot: 'Add time of day' })}
            onIgnore={ignoreIssue}
            onShow={(id) => {
              closeDoctor();
              requestAnimationFrame(() => jumpTo(id));
            }}
            onClose={closeDoctor}
            onTerm={(id) => {
              closeDoctor();
              openGlossary(id);
            }}
            supportFooter={doctorTip && issues.length === 0 ? (
              <DoctorSupportFooter
                onDismiss={() => {
                  muteTip(FORMAT_DOCTOR_TIP);
                  setDoctorTip(false);
                }}
              />
            ) : null}
          />
        )}
        {importSeed && (
          <ImportModal
            initialText={importSeed.text}
            initialName={importSeed.name}
            currentBlockCount={blocks.length}
            locked={projectLocked}
            lockedTitle={meta.title.trim() || 'Untitled'}
            onImport={importScript}
            onBackup={restoreBackup}
            onClose={() => setImportSeed(null)}
          />
        )}
        {renameFrom && (
          <RenameCharacterModal
            oldName={renameFrom}
            project={renameSource}
            speakers={speakers}
            onConfirm={(newName, categories) => renameCharacterEverywhere(renameFrom, newName, categories)}
            onClose={() => setRenameFrom(null)}
          />
        )}
        </Suspense>
        {pdfOpen && (
          <ExportPdfModal
            showSceneNumbers={!!meta.showSceneNumbers}
            onChange={setSceneNumbers}
            onClose={() => setPdfOpen(false)}
            onDownload={() => {
              setPdfOpen(false);
              exportCompiledPdf({ showSceneNumbers: !!meta.showSceneNumbers });
            }}
          />
        )}
        {shareRec && (
          <ShareCopyModal counts={shareCounts(shareRec)} onClose={() => setShareRec(null)} onDownload={downloadShare} />
        )}
        {fdxOpen && (
          <ExportFdxModal
            includeNotes={!!meta.fdxIncludeNotes}
            noteCount={ownNotes.open}
            resolvedCount={ownNotes.resolved}
            onChange={setFdxNotes}
            onClose={() => setFdxOpen(false)}
            onDownload={() => {
              setFdxOpen(false);
              exportFDX();
            }}
          />
        )}
        {titleOpen && (
          <TitlePageModal
            meta={meta}
            specStamp={specStamp}
            onSpecStampChange={setSpecStamp}
            onClose={() => setTitleOpen(false)}
            onSave={(next) => {
              setMeta((m) => ({ ...m, ...next }));
              rememberAuthorDefaults(next); // the next new script starts with this author / contact
              setTitleOpen(false);
              notify('Title page updated');
            }}
            onViewCover={(next) => {
              setMeta((m) => ({ ...m, ...next }));
              rememberAuthorDefaults(next);
              setTitleOpen(false);
              showCover();
            }}
          />
        )}
      </div>

      {printing && (
        <PrintView meta={meta} items={items} layout={layout} sceneNumbers={analysis.sceneNumbers} showSceneNumbers={!!meta.showSceneNumbers} />
      )}
    </>
  );
}
