# Changelog

All notable changes to DraftLine are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Fixed

- **Project files renamed by a phone now open as projects.** Android and iOS can rename a downloaded Backup Project or
  Share a Copy file (to `.draftline.json`, `.txt` or no extension), which made DraftLine read its JSON as screenplay
  text. A DraftLine project file is now recognised by what is inside, in Open, Import, Compare with… and Bring in Notes…,
  and goes through the same validation as before; a damaged or too-new file reports an error instead of being imported
  as a script, and other JSON files are refused. Downloads are now served as an opaque file type to discourage renaming
  (they keep the `.draftline` name), and the file pickers also accept `.json` files.

### Added

- **Bring back one line or scene from Compare.** In Compare (a snapshot, another script or a file) each row where the other side
  has something to bring offers one button: **Restore this line**, **Bring back**, **Bring back scene…** (**Use this version**,
  **Add this line**, **Add scene…** for another script or file). Whole lines only, formatting included; each is one undo step
  (an Undo sits in the window), and the comparison refreshes afterwards. Lines only in your draft and scenes that only moved
  get no button; nothing is offered while Viewing or locked. Only script text changes: notes, Board, Plan, schedule, budget,
  title page and Story Bible are untouched. A deleted scene asks first and is reconnected to its saved breakdown, shooting day and Board card
  only when one of this script's own snapshots has it (otherwise it is a new scene); no card is renamed or moved and no planning data is overwritten.
- **Bring in Notes….** File → Bring in Notes… brings a reviewer's margin notes back from the copy they returned (a script in
  Projects, or a `.draftline` file that is read and then forgotten). You review first (**Ready to add**, **The line
  changed**, **Not added**), then the chosen notes appear in Margin Notes under **From reviewers**, beside your own. Notes
  match only by the lines' own ids, so a note whose line is gone is listed, never guessed at. Your notes, your script and
  everything else are untouched; reviewer names and their own dates and history are kept; the same file twice adds nothing;
  each reviewer note can be resolved, reopened or removed; one undo reverses an import. Notes from different reviewers
  never overwrite each other, even with the same name or none. They never go into print,
  PDF, Fountain, Final Draft or a shared copy.
- **Shared copies and Compare with….** A file made by Share a Copy now opens as a project marked **Shared copy · date** in
  Projects, and when it looks like a script you already have, one notice says it **may be related** to it (with
  **Compare…**). Nothing is stored in what you share, and DraftLine never says two scripts are the same. **File → Compare
  with…** compares your script, read-only, with another script in Projects, a snapshot or a `.draftline` file; scripts
  that look related come first as **Possibly related**, and a chosen file is compared without being added to your
  library. It uses the same Compare window as snapshots, plus **Swap sides**.
- **Resolve and reopen margin notes.** A note can be marked **Resolved** instead of deleted: it keeps its text and
  history and moves to a **Resolved** list (an **Open / Resolved** switch in the Margin Notes drawer appears once you
  have one, and ‹ › follow the list you are on); its margin marker becomes a dashed outline, and **Reopen** puts it back.
  Each is one Undo step, and editing a resolved note doesn't reopen it. Resolved notes are left out of Final Draft
  exports (open notes only; the dialog says how many of each) and are kept in backups, snapshots and, with notes ticked,
  Share a Copy. The status bar and ⋮ menu count open notes.
- **Optional note signature.** **Sign my notes…** at the foot of the Margin Notes drawer adds a name or initials to notes
  you start from then on. It is kept on this device only, is never required, and doesn't change existing notes. Share a
  Copy mentions it when the notes you're sharing carry names.
- **Scene commands in the Scenes list.** Every scene has a **⋯** menu with **Cut, Copy, Paste, Duplicate and Delete Scene**
  (with Ctrl/⌘ shortcuts that work only while a scene row has focus; the Title Page row pastes before Scene 1). Pasted
  and duplicated scenes get new ids and, within the same script, keep the margin notes' current text and the Plan
  breakdown (same shared elements, nothing added to the budget, not scheduled); into another script they are script
  only. Cut only marks the scene until you paste, and the moved scene keeps its Board card, breakdown and shooting day;
  its card follows it into the act of the scene it now follows (when both have cards). A copied scene's heading is
  flagged so a Board card whose scene was deleted can't relink to it by heading text, even after a reload; the flag
  is kept in backups, snapshots and Share a Copy. Right-click a row for its menu. Delete leaves its card, breakdown and day for Undo, and deleting the last scene leaves a blank
  script. Each command is one Undo step; on touch screens the page and length stay visible beside the ⋯.
- **Share a Copy.** File → Share a Copy… downloads an editable `.draftline` for a reader or co-writer. The script, title
  page and formatting are always included; margin notes, snapshots, the Story Bible and characters, the Scene Board and
  production planning and budget are each left out unless you tick them (all start unticked and are never remembered).
  Left-out parts are never written, including inside snapshots you do include. The copy opens as a new project, so it
  can't replace yours. Backup Project is unchanged and still holds everything.

### Changed

- **Typing is a little quicker in long scripts.** A line is no longer re-measured after every character while it still
  fits (it is, once you pause or it wraps), the Format Doctor reads the script a beat behind your typing instead of inside
  each keystroke, and the hint timer no longer recalculates after every key. In a 106-page script a keystroke takes about
  9% less time (median) than before; short scripts are unchanged. Pagination, formatting, undo and autosave are as before.
- **Undo and Redo are always on screen.** The status bar's arrows (now named for screen readers, with a bigger tap area on
  touch screens and no taller bar) are where they were; a phone's element row above the keyboard ends with them too; and
  **⋮** lists them first on every phone (whether or not the element row is up, so the menu doesn't change with the keyboard)
  and wherever the status bar has no room for them, such as a narrow tablet.
- **Phone and keyboard polish.** Choosing a scene on a phone
  closes the Scenes list. Menus and the Scenes list work with the arrow keys, Escape returns focus to the button that
  opened a menu, focus comes back to where it was when a dialog closes, and a **Skip to script** link leads the
  page. The offline pill and Settings say when your work was last saved on this device.
- **Clearer notes where results could mislead.** The Scene Board says when acts were placed by page count (so pacing
  badges measure the targets, not your structure). Compare lists the scenes that changed. A Scene Breakdown or
  report export now says when breakdowns no longer in the script were left out.

- **Automatic and safety snapshots without a Linked Folder.** Until now they needed a linked folder, which Safari,
  Firefox and phones can't have, so most writers never got them (and the User Guide's promise of a snapshot before
  Replace All wasn't kept in App Storage). Now, in App Storage too, DraftLine takes an automatic snapshot every 15
  minutes when the script has really changed (a few words, not a typo), and always right before Replace All,
  Format Doctor Fix All, an import or an append. They're kept in this browser, beside the script but not inside it,
  so autosaves and Backup Project stay as light as before: the newest 10 of each kind per script, marked
  **Auto · this browser** in View Snapshots. Snapshots you take yourself are untouched and never pruned. With a
  linked folder nothing changes: automatic snapshots still go to its Snapshots folder, never to both.
- **A deleted script can come back.** Without a linked folder, deleting a script used to erase it. Now it waits in
  **Projects → Recently deleted** for 30 days (in this browser), where **Restore** brings it back with its automatic
  snapshots. A linked folder keeps using its own Trash folder.
- **No ad tag runs in the editor any more.** Google Ads measurement (Google Tag Manager, with its consent card) moved
  from the editor to the website's Welcome, Features and Compare pages. The tag reads the page it runs on, including
  the page title and, through its automatic data collection, email addresses and phone numbers it finds there, so in
  the editor it could have seen a script's title or a title page's contact details. Now nothing about a script is
  ever beside it. Cookie choices are changed with **Cookie settings** at the foot of those pages (⋮ → Cookie
  Settings… is gone from the editor, which no longer sets ad cookies).
- **Margin notes: what "private" means, said precisely.** The Notes drawer and the margin-note button said notes are
  "never printed or exported". They're never printed and aren't in PDF or Fountain, but a Final Draft export can
  include them when you tick the option, and Backup Project keeps them (it's the whole project). The wording now
  says so.
- **Paragraphs pasted into Action stay paragraphs.** Text with blank lines between paragraphs, pasted into an
  Action element, now becomes one Action element per paragraph (as if you'd pressed Enter between them), so each
  one edits, moves and paginates on its own instead of arriving as one long block. Line breaks inside a
  paragraph stay; text before and after the caret or selection stays put; Windows and Mac line endings and blank
  lines at either end are handled; the caret lands after the pasted text; one Ctrl+Z undoes it all. A single
  paragraph, and every other element, paste exactly as before.
- **Budget: a priced item that adds nothing yet says so.** When an item has a rate but its total is 0 for now
  (its scenes aren't on a shooting day, say), the total is muted with the reason on hover, and **Not scheduled**
  in Basis is shown as a warning. A confirmed-free 0 and an unpriced dash read as before; totals, exports and the
  costing itself are unchanged.
- **The first-visit Focus and sample tips wait for a real pause:** 10 seconds after the last keystroke instead of
  3, so a thinking pause mid-scene isn't taken for a break. Every other tip, and when tips may appear at all, is
  unchanged.

### Fixed

- On a short phone the status bar covered the bottom of the File menu, so its last item couldn't be tapped; the menu now ends above it.

- **Find no longer covers the top bar's menus.** With Find open, the lower items of the ⋮ and File menus sat under
  the Find card and couldn't be clicked. The card now stays under the toolbar and its menus.
- **The same script in two tabs: your cursor stays put when several saves arrive at once.** A tab with nothing
  unsaved already took another tab's newer version in place and put the cursor back where it was. If two or more
  saves arrived before that tab drew again (it was in the background while you worked in the other one), the
  cursor ended up at the end of a line instead. It now goes back to where you left it.

## [0.12.0] - 2026-11-25

### Added

- **Budget (Plan → Budget), part of free DraftLine Core.** What the production could cost, worked out from the
  project: every speaking character, breakdown item and filming location is a row, priced by typing a rate and
  costed per unit, per day, per unit per day, per week, per unit per week, per person-day or as a flat fee, from the
  breakdowns (each scene's quantity, reusable or used up) and the Stripboard's shooting days, or from quantities
  and days you enter. Add your own costs with **+ Cost**; contingency, fixed or percentage fees and taxes; filming
  locations, each standing in for one or more scripted places. Money is exact, in one currency chosen when the
  first amount is entered (suggested, never set silently; changing it later converts nothing). An unknown rate is
  never counted as zero, and **Total**, **Estimated total** and **Partial total** say how complete the budget is.
  Merging, deleting or renaming what a cost belongs to keeps the cost, waiting for review and out of the totals,
  in the same undo step. Every change is one undo step; opening the Budget saves nothing. See
  [`docs/specs/budget.md`](docs/specs/budget.md).
- **Budget exports.** **File ▾ → Export Planning & Production → Budget**: a report to print or save as PDF
  (**Summary**, or **Detailed** with every item, its method, basis, rate and amount, and calculation notes), on A4
  or Letter, in black and white; and a spreadsheet (`Title_Budget.csv`) whose Amount column adds up to the
  Budget's total exactly, with review costs apart, unknown amounts blank and user text protected from running as
  a formula. Both match the Budget on screen, work offline and change nothing. A budget without rates exports too,
  as a costing worksheet.
- **Breakdowns in eight categories, with shared elements (Phase 2B).** Each scene card has Background / Extras,
  Props & Set Dressing, Wardrobe, Hair & Makeup, Vehicles, Stunts, Special Effects and Visual Effects (four across,
  two rows, on a wide screen). Typing in **+ Add** suggests what's already in the project in that category, with its
  scenes, by keyboard or touch; **+ New “…”** keeps a separate item with the same name. Clicking an item opens its
  card: rename everywhere, change category (asks first when other scenes use it), this scene's quantity and note,
  the scenes and shooting days that use it, **Separate here**, **Merge into…** (you choose where quantities differ;
  nothing is lost), **Remove from scene** and **Delete everywhere…**. Items from the old mixed lists say where they
  came from until you confirm or change their category. A shooting day lists each item once with every scene's
  quantity and note, never added up. The Scene Breakdown `.csv` has a column per category, with quantities and
  notes. Every change is one undo step. Only `Enter` or a pick adds an item (clicking away or `Esc` adds nothing);
  an item no scene uses can be deleted from its suggestion row (trash can, undoable). Renaming shows **Press Enter
  to rename** until confirmed; `Esc` closes an item's card without keeping unconfirmed edits.
- **Shared production elements (groundwork, Phase 2A).** Every breakdown item is now an element with a stable
  identity that scenes link to, with that scene's own quantity and note, in eight categories (Background / Extras,
  Props & Set Dressing, Wardrobe, Hair & Makeup, Vehicles, Stunts, Special Effects, Visual Effects). Existing projects
  convert by themselves when opened, losslessly and without writing anything until the next edit: the same item in
  several scenes (capitals and spacing aside) becomes one element, nothing is split, merged by guesswork or
  reclassified by its text. Breakdowns looks as before; an item that appears in several scenes with different
  capitals now shows one spelling everywhere. A shooting day's needs list each element once. Older DraftLine
  versions still open and edit these projects, and nothing they'd drop is lost. Design:
  `docs/specs/production-elements.md`.
- **The same script in two tabs or windows never loses work.** Every save checks, in the same IndexedDB transaction
  as the write, that the stored version is still the one the tab has, so a tab never saves over another tab's newer
  version, even when both save at the same instant. A tab with nothing unsaved quietly takes the newer version (view,
  scroll and caret kept); one with unsaved changes asks **Keep this version** or **Use the other tab's version**, and
  the other is kept as a snapshot (the choice itself is checked, so a third tab saving meanwhile is never overwritten).
  A script deleted in another tab is only restored on purpose. Crash journals are now one per tab and never write over
  newer work: a closed tab's unsaved changes come back as the script, or as a snapshot if it was saved since. Linked
  folder writes are ordered across tabs, so an older save finishing late never replaces a newer file. Different
  scripts in different tabs are unaffected; nothing is shown in normal use.
- **Shooting schedule (DraftLine Core, free).** Plan → Stripboard → **+ Shooting Day**. Scenes go into shooting days
  in an order of their own (the script is never changed): drag a strip's handle, use its **Move to Day…** menu, or
  `Alt+↑` / `Alt+↓`. **Script | Schedule** switches between script order (with a quiet D3 on scheduled scenes) and
  shooting order (day headers with dates, pages, Day-Out-of-Days cast codes, places, needs, notes, a page target).
  Quiet advisory notes, never errors. Every change is a step in the one undo history. Cast numbers are fixed from the
  first shooting day (new characters get the next number; Rename keeps it; **Renumber cast…** only on purpose).
  Without a shooting day the Stripboard is exactly as before. Plan's tabs are now **Breakdowns | Stripboard | Budget**.
  A day's details open with its date and the page target; each cast code explains itself on hover, tap or click;
  **Renumber Cast…** lives in Plan's ⋮ on the Stripboard (the whole project's numbers), asks first, and is undoable.
- **Table Read (DraftLine Core, free).** ⋮ → Table Read… reads the script aloud: a narrator for scene headings and
  action and a voice for each speaking character, busiest characters first (voices are shared at slightly different
  pitches when there are more characters than voices). Read the current **Scene**, **Act** (as the Scene Board places
  it) or **Script** (from the top or **From here**), with previous / play-pause / next and 1× / 1.25× / 1.5×; the line
  being read is tinted and kept in view, never printed. **Voices…** lets you change any voice, hear a sample,
  Auto-Assign, and choose whether action, headings and parentheticals are read. In Chrome, Google's voices are
  preferred; they're online, so Table Read asks once per device before sending any text to Google, and uses on-device
  voices offline or if you'd rather. Voice choices are saved on the device, never in the project. It replaces the
  Table Read preview. Uses the browser's Web Speech API: no AI, no account, no new dependency.
- **Act labels in the Scenes sidebar.** Quiet ACT 1 / ACT 2 (2A, 2B) / ACT 3 labels, read live from the Scene Board's
  cards and its 3 Acts / 4 Acts switch.
- **Previews of what's planned.** **Shoot** (Lucide `file-check-2`) now follows Page | Split | Board; **Schedule** (`calendar-check`) and **Budget** (`calculator`) follow Breakdowns | Stripboard in Plan; and Write's ⋮ menu has **Table Read…** and **Co-Write…** after Reports. Each opens a short note about the planned feature and a **Close** button, and nothing else: your view, script and project stay exactly as they were, and focus goes back to what you clicked. Nothing is built behind them yet, there's nothing to buy, and no badges or prices sit on the toolbar. Plan keeps its clapperboard. (Table Read, Schedule and Budget have since been built, above: ⋮ → Table Read…, the shooting schedule on the Stripboard, and Plan → Budget. Shoot and Co-Write are still previews of planned features.)
- **Roadmap: the approved plan.** DraftLine Core stays free forever and gains Table Read, then Schedule & Budget (all three are in this release, above); **DraftLine Pro** is planned as a one-time purchase with Shoot and production revisions (deferred); **DraftLine Co-Write** is planned as an optional subscription that works with Core or Pro (last). New design note: `docs/specs/data-integrity.md` (what has to be in place before new project data ships).
- **A Welcome page: draftlineapp.com/welcome/.** A short introduction for people discovering DraftLine: the slogan, *Just Write.*, the promise, what you get free, and links to Philosophy, Features and Compare, with **Start Writing** straight into the editor. The editor in its laptop frame is a real screenshot of DraftLine with the sample script *The Last Ferry*, in the dark or light version to match your theme. The root address still opens the editor straight away; nobody is sent to the Welcome page.
- **The DraftLine logo opens a menu.** **Welcome to DraftLine**, **Core Philosophy**, **Explore Features** and **Compare DraftLine** (each in a new tab, so your script stays open), then **About DraftLine**. About is still in **⋮** too.
- **System Default theme, now the default.** Settings → Appearance offers **System Default**, **Espresso Noir** and **Editorial Light**, three across the same width as the Paper and Midnight page choices (stacked on a narrow screen). System Default follows the device's light or dark setting, and switches with it while DraftLine is open. A theme you pick stays on that device until you change it. Writers who had chosen Editorial Light keep it; everyone else moves to System Default.
- **A Philosophy page: draftlineapp.com/philosophy/.** Why DraftLine exists, in Eric's words: the philosophy (*Your Story. Your Rules.*), the promise, the mission, the story behind it (including writing the first feature in Google Docs across a PC and a ChromeOS Pixelbook) and five principles. It opens under the full slogan, *No subscriptions. No distractions. No compromises.* above *Just Write.* About links to it first (**Core Philosophy**), the Features and Compare footers link to it, and the sitemap and /llms.txt list it.
- **A direct link to the feedback form: draftlineapp.com/#feedback.** It opens DraftLine with **⋮ → Send Feedback…** already up, on a first visit, a return visit or in a tab that's already open, then takes `#feedback` off the address so a reload doesn't reopen it.
- **The feedback form asks a little more, all optional:** how you found DraftLine, where you write (computer, phone, tablet), **Google Docs / Word**, **WriterSolo** and **Beat** among the apps you used before, an email if you'd like a reply, and whether a comment may be quoted anonymously on the DraftLine site (unticked until you tick it). The title is now **Share Feedback**, and the note reads "Anonymous unless you add your email. No cookies, accounts, or IP addresses collected."
- **favicon.ico** at the site root (16, 32 and 48 px, from the app icon), where search engines and other sites look for a logo.
- **Faster first paint: DraftLine's fonts ship with it.** The interface font, Inter, used to load from Google Fonts before any page could appear. It's now served from draftlineapp.com with the app (Inter 4, one variable file per script; a browser fetches only the ones a page shows, normally just Latin, which each page preloads), as Courier Prime already was. /features/ and /compare/ use the same files for Inter and Courier Prime and load nothing from Google. Only the optional Title Page fonts still come from Google Fonts, and they never block the page. The service worker precaches Inter with the build, so it works offline from the first visit. Both fonts are under the SIL Open Font License (public/fonts/).
- **Structured data: linked folders described as they work.** The feature list now reads "Optional linked folder in Chrome or Edge on a computer, including folders synced by Google Drive, Dropbox or OneDrive", not "Linked-folder sync … (Google Drive, Dropbox, OneDrive)", which read like built-in integrations.
- **Clearer file documentation.** /features/ and the README now explain what each format is for: Fountain as plain text you can keep in any editor, backup or Git repository; Final Draft for exchanging scripts, with the few things that don't carry over; and .draftline as the only format that keeps the whole project. They no longer say notes travel "included" (Fountain never writes them; Final Draft only when you choose), and the README no longer suggests scripts are stored as Fountain. The phone section notes there's no separate mobile app to buy, and the README ends with how to report a bug or contribute.
- **PDF export keeps Greek, Cyrillic, Polish, Romanian, Vietnamese and more.** The compiled PDF used a one-byte font encoding (WinAnsi), so any character outside Latin-1 printed as "?". It now writes Unicode text, so copy and search give back the real characters. Courier Prime draws everything it has, which already covered Polish, Czech, Turkish and the rest of Latin Extended-A. A small subset of Cousine (SIL Open Font License, about 350 KB for four styles, cached for offline use like Courier Prime) fills in the rest at Courier Prime's exact character width. Pages, line breaks, (MORE) / (CONT'D) and the title page are unchanged: all 288 pages of the reference scripts render pixel for pixel as before. Chinese, Japanese, Korean, right-to-left scripts and emoji still print as "?"; the export now names those characters and points to Print Script…, which keeps them.
- **About links to the comparison page.** "How it compares" sits beside "See all features", and /features/ lists it last in its contents.
- **A fuller comparison page.** draftlineapp.com/compare/ now opens with what DraftLine is (formatting, story development and production planning in one free app, with no generative AI) instead of "one writer and one script". It adds a "Where DraftLine stands out" section and table rows for story planning and production planning, each competitor's entry checked against its own pages in November 2026. Production planning (breakdowns, stripboard, reports) is now kept apart from production revisions (colored pages), which DraftLine doesn't do. "Where others are the better choice" stays. The README, /features/ and /llms.txt use the same wording.
- **Search engines and AI assistants: clearer public information about DraftLine.** Nothing in the editor changes; draftlineapp.com still opens straight into it.
  - **draftlineapp.com/compare/**: DraftLine beside Final Draft, Fade In, WriterDuet, Celtx and Beat, with where each of those is the better choice and the vendor pages each fact was checked against (November 2026). The README's table now matches it: Final Draft also sells subscriptions, its iPhone and iPad app is the separate Final Draft Go, and WriterDuet's revision tools are on its Pro plan.
  - **Writing on a phone** is described on draftlineapp.com/features/ and in the README: the 16px writing view, the element bar, page breaks worked out at full page width, and editable split speeches. Both say plainly that linking a folder is for Chrome or Edge on a computer.
  - **One description everywhere.** A shorter search description that mentions phones; the structured data names the app and the website with fixed IDs that /features/ and /compare/ point to, adds the phone features, the version (from package.json) and DraftLine's own Ko-fi and Patreon pages, and says it's for screenplays, not novels or casting. No ratings or reviews are claimed.
  - **/llms.txt**: a short plain-text summary with links, for AI tools that read one.
  - **A plain description for browsers with JavaScript off.** With JavaScript on (every normal visit) it's never drawn.
  - **The install prompt shows real screenshots** of the app (computer and phone, the sample script). The sitemap lists /compare/.

- **Phones: steadier typing, faster opening (mobile hardening, round 2C).**
  - **Fixed: predictive text in a speech split across a page.** With a keyboard that composes words (Gboard, Samsung, iOS suggestions), typing at a page break could repeat letters ("not qququiquiet") or misplace words. While a word is being composed, the speech's page views and the cursor are left exactly as the keyboard has them. The break is placed again once the word is committed, with the cursor right after it. Tapping the element bar mid-word keeps the word, once. `npm run test:browser` replays these keyboards in Chromium.
  - **Long scripts open much faster, everywhere.** Script lines that appear together are measured together, in one layout instead of one per line. A 120-page script showed in about 1 s instead of 8.5 s (desktop and phone). Pagination, exports and the page itself are unchanged.
  - **Lighter typing on phones.** A split speech's page break is worked out again only when its text, type or lines change. The element bar skips locating the cursor's row when the whole line already clears it.
  - **Turning the phone keeps the cursor** on the same character, including inside a split speech.
  - **Phone text fields are at least 16px** (the script title, Title Page, Story Bible, Characters, Find & Replace, margin notes…), so iPhone Safari no longer zooms in when you tap one. Only on phone-width touch screens.
  - **The element bar's buttons keep a finger's width** when a large system text size narrows them. The hidden page-width copy now reads its real line height, so a browser's text-size boost can't misplace page breaks. Accessibility text scaling isn't restricted.

- **Phones: a readable writing view (mobile polish, round 2B).** On a phone-width touch screen the script is no longer a shrunken US Letter page. It's drawn to the phone's width at a reading size (16px Courier Prime, so Safari doesn't zoom on tap), keeping the screenplay's shape: bold capitalised scene headings, Character furthest in, then Parenthetical, then Dialogue, and Transitions on the right.
  - **Pagination is unchanged.** Page breaks still come from page-width wrapping, measured on a hidden copy of the script at print size, never from the phone's own lines. Page count, page breaks, (MORE)/(CONT'D), print, PDF and exports are exactly as on a desktop, and a script edited on a phone opens identically on a desktop. The copy is laid out just after the script appears, so opening a long script doesn't wait for it.
  - **Page breaks:** a faint divider with the page number marks where each real page begins. A speech split across a page shows "(MORE)" and "NAME (CONT'D)", and each side holds exactly that page's words. Typing, deleting, the arrow keys, formatting and undo all work across the break.
  - **Dual dialogue** is stacked and joined by a thin rule, with a quiet "spoken together" note.
  - **Scene numbers and CUE tags** sit small in the left margin. Margin-note marks sit in the right margin, with a larger tap area. Tapping one opens the Margin Notes panel, and "add a note" appears faintly beside the line you're on.
  - **The zoom controls** leave the status bar in this view, since there's no page to zoom. Desktop, tablets, the Scene Board and Plan are unchanged.

- **Phones: an element bar above the keyboard (mobile polish, round 2A).** While you write on a phone, a slim row on the keyboard's top edge offers Scene · Action · Character · Dialogue · ( ) · Transition, standing in for Tab and Alt+1…8.
  - Tapping one switches the line you're on, keeping the cursor or selection where it was. It's one undo step, like Alt+1…8.
  - It never takes the focus, so the keyboard stays up. The current element is underlined.
  - It keeps the line you're writing, and Character suggestions, clear of the keyboard.
  - It shows only on a phone-width touch screen with the cursor in the script, and never while Viewing, on the Board or in Plan. Desktop and tablets are unchanged.

- **Phones and touch screens (mobile polish, round 1).** Everything here applies only to a phone-width window or a touch screen; a desktop with a mouse is unchanged.
  - **File ▾ on a phone** opens as a sheet under the bar, 8px from each edge, and scrolls when it's taller than the screen. The bar's other menus scroll too.
  - **Touch screens** hide keyboard-shortcut hints (Alt+S, Ctrl+/, F1…) in menus, the Element list and the suggestion list. The ⋮ menu leaves out Keyboard Shortcuts, and the User Guide opens without its F1 / Ctrl+/ paragraph. Counts, file types and the printed guide are unchanged.
  - **Phones offer Page · Board.** Split doesn't fit two panes, so a phone shows Page instead. Jumping to a scene from the Board opens Page.
  - **Bigger tap areas on the top bar.** On a touch screen, each top-bar button takes a 44px-tall tap (5px wider on each side) through an invisible layer. The icons and buttons look the same.
  - **One panel at a time on phones.** Where panels fill the screen, opening Characters, the Story Bible, Snapshots or Margin Notes closes the Scenes list, and the other way round. Nothing in either is lost.
  - **iPhone and iPad: "Keep your pages safe" comes early, once.** In Safari (not from the Home Screen), the tip appears when the first scene is saved: a scene heading, 50+ words, never backed up, and not the sample. It's the same card and wording, with the Add to Home Screen line. Closing it in any way uses up the early showing; after that the usual 10 pages / 5,000 words rules apply. It never shows with a linked folder, and other platforms are unchanged.

- ⋮ → About DraftLine: **See all features ↗** opens draftlineapp.com/features/ in a new tab. The features page's **Open DraftLine** buttons now go to `/?from=features` and carry an ad click's identifiers (gclid, utm_…) to the app, so a Google Ads conversion can tell visits that came through the features page.
- **draftlineapp.com/features/**: a plain page that describes every tool (writing, pagination, files, Scene Board, Format Doctor, Dialogue Tuner, bios, Story Bible, snapshots, Plan, storage, privacy) so search engines can read it; it's in the sitemap and linked from the README. The structured data's feature list now names all of them. Fixed: the service worker cached any page you opened as the offline app, so opening another page on the site (now features/) while online could make the app open that page offline; only the app's own page is kept now.
- README: **How DraftLine compares**, a short table against Final Draft, Fade In, WriterDuet, Celtx and Beat, with where each of those is the better choice (colored production revisions, live co-writing, Mac-only). The page title, link previews and README heading are now **DraftLine — Free Screenwriting Software** (no "(PWA)"). ⋮ → About DraftLine → Your Data says plainly that DraftLine never uploads your scripts, and adds **Another Device**: link the same folder there, or carry a Backup Project file.
- Fixed: **Delete…** said "This is your only script" when the other scripts were only in your synced folder ("In folder" cards). DraftLine now checks the folder too, brings the newest of those scripts into the browser first, and then deletes as usual.
- Fixed: on draftlineapp.com the offline app never installed. `CNAME` was in the service worker's install list, GitHub Pages answers it with a 404, and one missing file fails the whole install; without a service worker Chrome uninstalled the app and asked again for folder access every visit. Files the site never serves (`CNAME`, dot-files) are now left out.
- DraftLine now lives at **draftlineapp.com**. The build serves from the domain root (`base: '/'`), `public/CNAME` keeps the custom domain set on every deploy, and the canonical link, link previews, structured data, sitemap, robots.txt and README all point to the new address. The old `nanashi86.github.io/DraftLine/` address redirects there.
- Search engines: schema.org `SoftwareApplication` structured data in the page head (free, MIT, web/PWA, the main features), so DraftLine is indexed as a software product. No ratings or reviews are claimed.
- Google Ads conversion tracking (Google Tag Manager) with a cookie banner. Visitors in the EU, the UK and Switzerland (and anyone on a European time zone) start with advertising cookies off; European time zones see a small bottom-left card with equal **Decline** and **Accept** buttons that never takes focus from the page. Everyone else starts with them on. **⋮ → Cookie Settings…** reopens the card to change the choice any time, and declining also removes Google's ad cookies. Your writing is never part of it. Nothing loads on the admin's own devices (`?dev=true`), same as the page-view counter.
- Feedback card: a session is now one sitting. A tab left open (or an installed app window you never close) starts a new session after a 4-hour break, or on a reload after one, so writers who never close DraftLine are counted (and get their one tip per session) like everyone else. A sitting with 1,000+ words of your own counts as two, so a writer who writes several pages in one go is asked on their next sitting. Still one card per session, chosen by the same check as the tips, so the feedback card and the tips never overlap.
- File → Backup → **Snapshot History** is now **View Snapshots**, the same name as ⋮ → View Snapshots and the Snapshot dialog's link, since all three open the same list.
- Projects closes when you click outside it. A click on the top bar closes it and still does what you clicked: **File ▾** and **⋮** menus used to open under the dimmed page and ignore every click, and Element and B I U S did nothing. A click on the dimmed page only closes it (so it can't land on a card or button underneath), the ▾ beside the title still toggles it, and a rename in progress is saved.
- Format Doctor → **Missing time of day**: the time is now your pick, never assumed. Each row's **Add time…** lists DAY, NIGHT, MORNING, AFTERNOON, EVENING, CONTINUOUS and LATER; with two or more missing, **Add to all N…** beside the finding counts adds the same time to every one (snapshot first, one Ctrl+Z). The status-bar Format list offers **DAY** / **NIGHT**. Fix All still never adds a time, and when nothing else is fixable its tooltip says why. (Previously the only fix was **Add DAY**.)
- Tips for six easy-to-miss tools, each shown once, when it would help: **Import Scenes** (8+ scenes or 10+ pages, no scene cards yet), **Analyze Value Shifts** (scene cards, none with a Value Shift), **Populate Bio** (3+ characters whose introductions would fill an empty bio field), the **Format stepper** (5+ findings), the **Dialogue spotlight** (3+ speaking characters, 20+ speeches) and **Plan** (90+ pages). A small pulsing dot marks **Split** or **Characters** (or the **Bios** / **Dialogue** tab when Characters is open on the other); a card beside the tool gives two sentences, the tool's own button (**Spotlight MARIE** names your top speaker) and **Got it**; tools always on screen get the card straight away, flipped above the status bar with its notch pointing down. It never takes focus, runs nothing without a click, returns the cursor to the script after Import Scenes or Populate Bio, and waits for a calm moment (3 s after typing, a minute after a script opens; not in Focus, Plan, Viewing or under another corner card). It never overlaps anything: it hides while its tool is covered (a drawer, a dialog) or a menu, dropdown, hover card or toast would overlap it, and steps aside as soon as its button opens the tool. One new tip per session (Analyze may follow Import). Using a tool any way, even before its tip showed, ends its tip; states are saved per browser (`draftline_hints`). **⋮ → About DraftLine → Tips** is always shown: how many you've seen (**2 of 6 seen**), **Show tips again** to bring them back, and a confirmation once it's done. A tool counts as used at the moment you use it, so resetting sticks even with a character still spotlit, a Format finding selected or Plan open. Reduced motion turns off the pulse and slide.
- Story Bible → DNA → Glossary: a third section, **Screenplay Format**, with 19 terms. The page's elements come first, in the order they appear: Scene Heading (Slugline), Action, Character Cue, Dialogue, Parenthetical (Wryly), V.O. / O.S. / O.C., (CONT'D), (MORE), Dual Dialogue, Transition. Then, A–Z: Beat, Insert, Intercut, Montage / Series of Shots, One Page One Minute, Page Eighths, Pre-lap, Spec Script, Super. Like every glossary term they start as DraftLine's **starter** wording and can be replaced with your own. In the Format Doctor, a finding's chip (Scene heading format, Dangling parenthetical, Character cue without dialogue…) now opens the term that explains it, marked with a small book icon. The **starter** and **yours** badges explain themselves on hover, and the User Guide now walks through replacing a definition with your own.
- File → Final Draft opens **Export Final Draft**, with **Include margin notes (as Final Draft Script Notes)**. Checked, every margin note goes into the .fdx as a Final Draft `<ScriptNote>` on its element (multi-line notes kept line by line, notes in dual dialogue on their speech, a note on an empty line keeping that line), with the Script Note definition Final Draft keys them to. It's off by default, since margin notes are private, and the dialog says how many notes the script has (disabled with none). Saved per script as `fdxIncludeNotes`, in the library, backups and snapshot files; exporting another script from Projects follows that script's setting. Unchecked, the .fdx is byte for byte what it was before. Imported Script Notes still become margin notes, so notes now round-trip.
- User Guide: a **Final Draft (.fdx)** section under Export & Deliverables, with **What doesn't carry over to Final Draft**: 12A / locked scene numbers (renumbered 1, 2, 3…), Shot / act-break / Lyrics / Cast List elements (become Action), and Final Draft's own settings (SmartType, page layout, element settings, revision colours, All Caps display).
- Plan: a scene filter in the top bar's empty middle on Breakdowns and Stripboard: **Find scenes…** (heading, location, speaking character, or an exact scene number; capitals and accents ignored), **INT | EXT** and **DAY | NIGHT** (INT./EXT. counts as both). While set it shows **5 of 53 scenes ✕**, and the summary line counts scenes and pages shown. It closes with a divider like Write's Element · B I U S group, moves to the top of the Plan page under 1500px, only hides scenes (exports and Reports cover the whole script), and clears when another script opens.
- Characters → Dialogue: in a cast of more than 15 speakers, the character pills fold after the 12 with the most lines, behind a dashed **+N more** pill (**Show fewer** folds them again; the choice is remembered), so the stats and speeches stay near the top. A picked character in the fold stays shown, lit, after the top 12.
- Characters → Dialogue: the **monologues** count is now a toggle. On, the speech list keeps only that character's monologues (over 5 printed lines or 60 words), each tagged **Monologue · N lines**, with Go ↗ to jump to it; click again, ✕, or pick another character to see every speech. Nothing is flagged in the script or the status bar.
- Format Doctor: **Unclosed parenthetical** ("beat", "(beat" → "(beat)", formatting kept); **Consecutive character cue** (the same speaker twice with nothing between → **Merge speeches**; cues that already say (CONT'D), differ in extension, or are dual dialogue are left alone); **Missing time of day** for a heading that has INT./EXT. (**Add - DAY** on its own row; Fix All skips it). "Parenthetical without dialogue after it" is now **Dangling parenthetical**, and its Make Action fix drops the parentheses.
- Format Doctor: **Leading spaces** — Action that starts with spaces or tabs ("   Dave jumped up.") is flagged, and **Remove leading spaces** fixes it with bold / italic kept in place. Only the first line counts, so indented lyrics or letters further down a paragraph aren't flagged. A scene heading with spaces before it is now caught as **Scene heading format** (its fix already removed them). Nothing is trimmed while you type.
- A backup tip: when a script saved only in this browser reaches 10 pages (or 5,000 words), a small card in the bottom-right corner suggests linking a folder, with **Link Folder** (opens Projects on the Linked Folder card), **Dismiss**, **Don't show again** and ✕. It never takes focus and waits while another corner toast or Focus mode is showing. In browsers that can't link a folder (Safari, Firefox, phones and tablets) it offers **Backup Project** (a .draftline download, reopened with File → Open) instead, and comes back once the script has been saved 7+ days after its last backup (from the tip or the File menu). Safari adds a line about Add to Dock (Mac) or Add to Home Screen (iPad, iPhone), which stops Safari clearing the site after a week away; it's left out when DraftLine is already opened that way.
- Protected storage is requested automatically: after the first save with words in it (Chrome, Edge, Safari: silent, retried each session until granted), or in Firefox, whose request shows a permission bar, on the first Backup Project click (once). About's **Protected** line shows the result.
- Characters → Bios: a **Gender** picker (Male, Female, Non-Binary, Other, or not set) beside Age / Timeline, shown on the cue hover card and in the Story Bible PDF.
- Characters → Bios → **Populate Bio** (header, beside expand / close): reads each character's introduction in the Action (`MARJORIE (30s)--warm-dark skin, …`) and fills empty **Age / Timeline** (`30s`, `early 40s`, `mid-40s`, `50-something`), **Gender** (a word that names them first — `her female FRIEND (45)`, `--petite, amber-skinned woman`, `THEO (20s), her brother` — then the pronouns that clearly dominate; a stray "at him" for someone else doesn't count) and **Physical Description** fields, adding bios for speaking characters who don't have one yet. Fields with text or a choice are never changed, so it's safe to run again; Undo reverses it.
- Page breaks keep lead-in Action with what it introduces: a short line ending in a colon, a SUPER / INSERT / TITLE / CHYRON / PRE-LAP / "IN … WITH SUBTITLES" line, or a one-line all-caps line right before a cue or heading never ends a page (editor, Print and PDF). The Format Doctor flags anything still stranded at the bottom of a page, away from what it introduces: **Stranded at the bottom of a page** (no automatic fix).
- Anonymous in-app feedback: ⋮ → **Send Feedback…** (just above About DraftLine) asks which app you used before (optional), the missing feature keeping you from using DraftLine daily (required) and any details or bug notes (optional). It sends only those answers and a coarse OS name (Windows / macOS / Other) to DraftLine's feedback Worker (`VITE_FEEDBACK_ENDPOINT` overrides it at build time), with no cookies, no referrer and nothing from your scripts. A 4-second toast thanks you, or says it couldn't be sent and keeps what you typed.
- Find & Replace (Ctrl+F / Ctrl+H): a slim floating bar, highlights in the text (across page seams), match case, whole words, search one element type, Replace one or All (one undo step, snapshot first, formatting kept), a Find stepper in the status bar after closing; View Only allows Find only.
- Plan → Reports: Scenes, Characters, Locations and Script tables worked out from the script, sortable, each row a doorway (open the scene, spotlight the character, list a location's scenes), each exportable as .csv. Also ⋮ → Reports from Write.
- File → PDF opens **Export PDF**: **Include Scene Numbers (Production Draft)**, unchecked by default so the compiled PDF is an unnumbered spec script, then **Download PDF**. The choice is saved per script, and Print Script… (Ctrl+P) follows it through the print stylesheet with no dialog. The editor always shows scene numbers.
- Design notes in `docs/specs/`: Table Read (local-first read-aloud; since built, above) and Revision Mode (planned, not built).
- File → PDF: a PDF built inside DraftLine, off the main thread, with Courier Prime embedded — US Letter, 1.5 / 1 / 1 / 1 in margins, 54 lines a page, standard indents, page numbers from page 2, title page first, and the editor's page breaks including (MORE) / (CONT'D). Same bytes on every machine; no new dependencies.
- No-mouse writing: Tab in a Scene Heading moves on to the time of day (then down to Action); Tab on a Character name cycles (O.S.) → (V.O.) → (CONT'D) → none; Backspace on an empty non-Action line steps it back to Action before deleting.
- Smarter autocomplete: locations ranked by use, then recency; character names ranked by who speaks in the current scene, then the script, then Story Bible characters who haven't spoken yet.
- Export toast: every script export (.fountain, .fdx, .draftline, print / PDF) is confirmed bottom-right, closing itself after 8 s (paused while hovered or focused) without taking focus. At most every 14 days it adds a quiet Ko-fi / Patreon line with **Don't show again**.
- Format Doctor: a clean report (no findings, ignored ones included) can end with "Independent & ad-free · Support on Ko-fi · Patreon · Dismiss", at most every 30 days. Both callouts are throttled and permanently mutable per browser, and silent when localStorage is unavailable.
- Snapshot Compare: **Compare** beside each snapshot opens a read-only comparison with the current draft, Inline (red strike-through for deletions, green for additions, retyped elements tagged) or Side by Side. Element- and word-level Myers diff, run in a Web Worker; unchanged stretches fold away. Nothing is added to the writing canvas.
- Dialogue splitting across pages: a speech breaks when at least 2 dialogue lines fit on the page and at least 2 carry over, with a centred `(MORE)` at the foot of the page and `NAME (CONT'D)` at the top of the next. Never splits inside or directly after a parenthetical. You can type straight through the seam in the editor, and Print/PDF shows the same breaks.
- Per-element spellcheck: spellcheck and autocorrect on for Action, Dialogue and Centered; off for Scene Headings, Character cues, Parentheticals, Transitions and Format Cues.
- MIT license, linked from the About box footer.

### Changed

- **Export Breakdown left Plan's toolbar.** **File ▾ → Export Planning & Production → Scene Breakdown (.csv)** makes
  the same file, in Write and Plan. Workspace toolbars keep working actions; exports live in File.
- **Reports moved into ⋮, in Plan as well as Write.** It opens the same Reports, still shown as **Plan · Reports**; Plan's tabs are now **Breakdowns | Stripboard | Budget**.
- **The same three names everywhere:** **Core Philosophy**, **Explore Features** and **Compare DraftLine**, in About DraftLine (which said See All Features and How It Compares), the logo's menu and the Welcome page.
- **Features, Compare and Philosophy follow the app's theme.** They read the same Settings choice before they draw, so a writer on Editorial Light sees light pages and System Default follows the device there too. They used to follow only the device's setting.
- **Features, Compare and Philosophy share one wider column** (1,040 px on a computer, the comparison table's width), so the table no longer reaches past the text. Philosophy uses the same type sizes as the other two.
- **The feedback form's answers are one-line pills that wrap**, with "None (New Writer)" beside "Other", and a little less space between questions.
- The **Glossary** is now its own Story Bible tab: **DNA · Notes · Glossary**, with a book icon. DNA shows the story blueprint directly, so the Blueprint / Glossary switch is gone. The Glossary itself works exactly as before (search, three sections, Edit / Reset to starter text). Every ⓘ in DNA and Characters → Bios, and every Format Doctor chip, opens the Glossary tab at its term. The DNA tab keeps its name. The User Guide's Glossary section now follows Notes, and the README lists the three tabs.
- Every dropdown is now DraftLine's own (`components/Select.jsx`) instead of the browser's `<select>`, whose open list the operating system draws: Windows' bright blue highlight, its own font and square edges. That covers Element ▾, Characters → Bios (Primary Role, Secondary Function, Gender), Story DNA (Conflict type, + Add device…), the Find bar's Search in, Story Notes' Import into, and the Title Page's Title Font and Title Size.
  - **Look:** the File ▾ surface, an accent highlight on the active row, a ✓ on the current choice, hints in a right-hand column and titled groups. The closed Element control now reads just "Character"; the shortcuts moved to their own column. Title fonts show in their own face, with their note beside them.
  - **Keyboard and screen readers:** it works like a `<select>`: ↓ ↑ Enter Space Alt+↓ or a letter open it; arrows, Home / End and Page Up / Down move; Enter picks; Esc closes only the list; Tab moves on; typing jumps to an option. It follows the ARIA select-only combobox pattern.
  - **Element ▾ keeps the caret in the script** while you choose. Inside a dialog the list is drawn in the dialog, so it's never hidden behind one.
  - **Stored values are unchanged.** A test fails if a native `<select>` comes back. The Title Page's Credit and Draft suggestions are still the browser's own (`<datalist>`).
- Story DNA card titles drop their parentheses: **Complications** (was Rising Action (Complications)), **All Is Lost / Crisis** and **Climax / Resolution**. Their ⓘ tooltips and Glossary entries match: Complications, All Is Lost / Crisis, and Resolution / Falling Action, with the Craft section kept A–Z. Searching "rising action" still finds Complications. Question wording and storage keys are unchanged, so saved answers stay where they are. The Scene Board's Act 3 name, Climax & Resolution, is a separate label and is unchanged.
- Story DNA's Conflict picker groups the six conflict types under Robert McKee's three levels, as `<optgroup>`s: **Inner Conflict** (Individual vs. Self), **Personal Conflict** (Individual vs. Individual) and **Wider World Conflict** (vs. Society, Nature, Technology, Supernatural). The Glossary's Conflict / Obstacle entry nests the same six under **Inner**, **Personal** and **Wider World**, and its ⓘ tooltip groups them the same way. The stored values are unchanged, so saved scripts and loose spellings ("vs self", "Man vs. Nature") load exactly as before.
- Story DNA and the Glossary use screenwriting terms. Every saved answer, plot device and custom definition stays where it was.
  - **Blueprint questions:** "Why doesn't that work?" is now **Crisis (All Is Lost)** (it was labelled Climax, but it's the low point before the climax). "How does it end?" is now **Climax & Resolution**. Conflict / Debate is **Conflict / Obstacle** ("Debate" is a different Save the Cat beat), and Rising Action is **Rising Action (Complications)**. Each question keeps its storage key and wording, so existing answers stay under the same question; only the labels and their ⓘ links changed.
  - **Plot Devices:** **Ticking Clock** replaces Deus ex machina in the picklist. A script that already added Deus ex machina keeps its row, Yes / No and notes, and can still remove it.
  - **Glossary:** Climax now means the final confrontation, after the crisis. Falling Action is **Resolution (Falling Action)**. Deus ex machina reads as something to avoid. Conflict adds McKee's three levels (inner, personal, wider world). Catalyst notes Save the Cat's use of the word, after the original definition. New craft terms: **Crisis (All Is Lost)**, **Ticking Clock**, **Want vs. Need**, **Midpoint**, **Stakes**, **Setup & Payoff**, **B-Story** (57 terms in all). Renamed entries keep their ids, so a writer's own wording stays on the same entry.
- **View Only** is now **Viewing**, and its partner **Edit** is now **Editing**: the status bar badge names the mode you're in, not a button. Its tooltip says what a click does (**Switch to Viewing (read only)** / **Switch to Editing**), and the toasts, Element picker and Replace tooltips, keyboard shortcuts list, User Guide (the section is now **Editing and Viewing**) and README use the same words. Saved scripts still store it as `viewOnly`, so older scripts and backups open exactly as before.
- Top bar on smaller screens: Write and Plan now follow one rule.
  - **Element ▾ and B I U S move instead of disappearing.** Under 1200px they leave the bar together and sit in a row just above the script, in Page and Split (not Board or Focus), lined up with the script's gutter. That's what Plan's scene filter already did. Before, B I U S vanished under 1200px and the Element picker under 900px, leaving only keyboard shortcuts, so a tablet without a keyboard couldn't change element type or format at all. One shared fragment (`formatTools`) draws both copies, and CSS shows exactly one.
  - **Page | Split | Board turns to icons at the same width as Breakdowns | Stripboard | Budget** (under 900px; it was 768px), in one CSS rule.
  - **Below 440px, where the view switch leaves the bar, ⋮ now lists Page / Split / Board** with the current one marked Showing, as it already did for Plan's views. Before, Write's views were left on Alt+B only.
- Status bar steppers share one icon weight: the Dialogue stepper's speech bubble is now Lucide's MessageSquare (it was the drawer tab's own icon, which drew 1.75px thick, nearly twice the others), and the Format cross goes from stroke 1.5 to 1.75. Dialogue, Format, Density and Find are all Lucide at 14px and 1.75, about 1px of line each. The Characters drawer's Dialogue tab keeps its own bubble, to match the other tab icons.
- Snapshots: **Restore**, **Compare** and **Delete** fade in when you hover over a snapshot or Tab into it, so the list reads as dates and labels. They're always shown on the newest snapshot, on a card asking "Delete?", and on touch screens. The Delete? / Keep confirmation is unchanged.
- Characters → Bios: **Rename** and the ↑ ↓ order arrows fade in on row hover or keyboard focus (the arrows used to rest half-faded) and are always shown on an open bio and on touch screens. Both fades are opacity only: the buttons keep their space, so names and meta never shift, and they stay in the Tab order with their labels. While hidden they take no clicks (`pointer-events: none`), so a click on the empty spot does nothing; they take clicks again as soon as they show (hover, focus, an open bio, the newest or confirming snapshot, touch screens). No fade with reduced motion. The User Guide's Status bar, Scene Board, Plan filter, Breakdowns, Snapshots and Bios sections describe all six changes.
- Plan's scene filter shows its count once. Under 1500px, where the filter sits at the top of the Plan page, only its ✕ (**Clear the scene filter**) shows while a filter is set; the summary line right under it already says "4 of 53 scenes · … · filtered". In the header on wider windows it still reads **4 of 53 scenes ✕**.
- Plan → Breakdowns opens folded for scripts with more than 10 scenes, so a long script reads as a list of scenes to pick from (the header button reads **Expand All**); 10 scenes or fewer still open with every card open. It's decided once per script, the first time Plan opens for it (before the first paint, so there's no flash of open cards), and again when another script is opened. After that, Expand All / Collapse All and the single-card toggles work as before, and switching between Write and Plan keeps whatever you chose.
- Scene Board in Split view: act columns keep a 220px minimum (was 176px), so they no longer squeeze into slivers when Characters or Story Bible is open; past that the board scrolls sideways. Card headlines break only between words ("STATION / SIX", never "STATIO / N SIX") and are never hyphenated; only a single word too long for the whole line is split. A leading "1." in a headline is hidden when it repeats the number beside the card's grip. This is display only: the saved title keeps it, editing the headline puts it back, and a card moved to another position shows its number again.
- Status bar priority: as the window narrows, the bar now gives up low-priority items one at a time, from what it actually measures rather than from fixed breakpoints (`src/lib/statusFit.js`, `data-fit` 0–7 on the footer). The order is: keyboard hints first (hidden under 1400px and whenever a stepper is showing), then the scene / notes / word counts, then the Paper label (icon only), then Undo / Redo, then zoom − / + (the percentage stays). After that, stepper labels shrink to their arrows and count, and last of all Save and View Only show their icon without a label (the label stays as a tooltip and for screen readers). The element type, save state, Edit / View Only, page counter and every active stepper (Filter, Find, Format, Density) are never dropped. It refits when a stepper appears or the window resizes.
- Colour tokens for every interactive state (index.css): `--hover-bg` (one 4% white overlay for subtle hovers on any dark surface: toolbar and status buttons, B I U S, dropdown triggers, list rows; stacked on a resting fill where there is one, so hover still lightens it), `--border-hover`, `--accent-border` with `--accent-tint` / `-card` / `-field` (selected and open cards: the active project, the chosen storage destination, About's community cards on hover, open bios and glossary entries, export options), `--accent-soft` (on segments: B I U S, Plan's filters) and `--danger`. Header toggles keep two families, both from tokens: segmented switches ([Write | Plan], [Page | Split | Board]) select with the neutral chip, panel toggles (Story Bible, Characters) fill with the accent. Hardcoded whites on accent fills are now `--on-accent`. Hovers on the paper-coloured Scene Board and Snapshot Compare, and semantic colours (amber, notes yellow, danger), are unchanged. 24 files; `tests/colorTokens.test.js` fails if any of these states goes back to a hard-coded colour.
- Story Bible's top-bar button now matches Characters: outlined at rest and filled with the accent while its panel is open (it used the subtle grey chip). The two share the right-hand panel and switch each other off.
- Top bar spacing is one system. A single `--bar-gap` (22px, 18px under 1800px, 14px under 1650px …) sets the space between groups, and every divider sits exactly `--sep-space` (16px) from the nearest control on each side at every width (its margin adds only what the gap doesn't). Element ▾ has an explicit 12px before B I U S; B, I, U and S are 30px segmented targets 2px apart with uniform 4px 6px padding. A divider 16px after S closes the group (the same 16px as the divider before Element ▾) and stands in for the one before Page | Split | Board while the group shows; on the Board and in Reports the old divider returns, and Plan's scene filter closes the same way. Checked from 1920px to 768px, and at 1920, 1366 and 1024px in Write and Plan with Projects, Characters and the Story Bible open: nothing wraps, clips or truncates.
- View Only (status bar badge, Ctrl+Alt+L) is now saved with each script as `viewOnly` on its record: it survives reloads, switching scripts restores each one's setting, and it travels in .draftline backups and the linked folder (the newest copy wins on another computer). Scripts saved before this open editable; duplicates start editable. It stays separate from the Project Lock padlock (`isLocked`).
- Projects is easier to find: **File ▾ → Projects…** (Alt+P) is now the first item in the File menu, and the ▾ beside the title is a wider (28px), brighter button with a hairline divider. Title and ▾ share one outline on hover, while editing and while Projects is open, the tooltip reads "Projects (Alt+P)", and there's clearance before "by Author".
- The title in the top bar now sizes to its actual text, from 120px up to 512px on wide screens (448px under 1024px, 320px under 768px, unchanged on phones), so medium titles like "THE MIDNIGHT COURIER" show in full. When the bar is short of room the title shortens with "…" before any toolbar control is clipped.
- The status bar's save indicator has three states, named like Storage Destination: **App Storage Only** (hollow muted circle; click to link a folder), **Click to resume folder sync** (amber circle; click for the browser's permission prompt) and **Linked Folder Synced** (green dot). Saving no longer swaps the words for "Saving…": the dot pulses instead. "Not saved" and "Folder sync paused" still show when a save fails.
- File ▾: **Export Outline & Bible** is now **Export Planning & Production**, with **Scene Breakdown** (.csv) above Spreadsheet Outline: the same file as Plan's Export Breakdown, available from Write too. (Plan's own Export Breakdown button has since left its toolbar: see the first entry under Changed.)
- Spreadsheet Outline (.csv): a card not linked to a scene takes its Scene Number from its title ("13. INT. …") or its place in the outline, and Heading drops the "13. " prefix (a title like "1986 coup" is left alone).
- Scene Board: **Populate from Script** is now **Import Scenes**, with a muted film-strip line icon; the same menu (Auto-Distribute, Manual Scene Ranges…).
- Projects → Storage Destination: the options are now **App Storage (Zero Setup)** ("Saves automatically inside DraftLine on this device. Start writing instantly. Export a backup before you clear your browser history.") and **Linked Folder (File Backup)** ("Saves .draftline files directly into your chosen computer folder, including locally synced cloud storage like Google Drive, Dropbox, or OneDrive.").
- Keyboard Shortcuts (Ctrl+/): Ctrl+P now reads **Print Script…** (the browser's print preview) instead of "Export Script (PDF)"; the compiled PDF download is File → PDF.
- File ▾ → Export Script now reads PDF (compiled) · Final Draft · Fountain · Print Script… (Ctrl+P); the other sections are unchanged.
- Enter at the end of a Dialogue line now ends the speech and starts Action (as in Final Draft) instead of another Dialogue line; Enter mid-line still splits a speech.
- Elements taller than a whole page break at the page edge (at least 2 lines each side) instead of running off the paper in print, and a heading above one stays with its first lines.
- Orphan prevention: a scene heading needs at least 2 lines of what follows on its page, or it moves to the next one. Transitions still never start a page.
- Long scripts run shorter where speeches used to jump whole to the next page and now split instead.

### Removed

- **The Editorial Light suggestion card** (shown once on a light-mode device or in daytime, with **Switch to Light** / **Keep Dark**). System Default already gives a light-mode device the light theme.

### Fixed

- **Phones and narrow windows: the header and the Stripboard.** The title's ▾ no longer runs under the Write | Plan
  switch (in Plan, at several phone and tablet widths): short of room, the title ends in "…" and nothing slides
  underneath. + Shooting Day reads "+ Day" under 1024px and becomes a calendar-plus under 375px. On phones the
  Stripboard summary keeps to scenes and pages without scrolling sideways, the Cast heading hides with its
  column instead of sitting alone on a second line, and strips keep their columns apart (a FLASHBACK or MOVING
  pill shortens instead of running into D/N).
- **Write's header on laptops.** Element ▾ and B I U S stay on the header only where it has room for them (from
  1366px; below, in the row above the script), so the title's ▾ no longer runs under Write | Plan between 1200
  and 1310px. Story Bible (from 1496px) and Snapshot's label (from 1552px) likewise appear only where they fit,
  instead of squeezing the title against Write | Plan; below that they're in ⋮ and an icon.
- **Two tabs: typing at the moment another tab's save arrives.** A tab with nothing unsaved now takes the other
  tab's version in the same instant it checks, so a key pressed just then lands on the new version instead of being
  replaced, and the caret is put back only if you haven't moved it or typed since.
- **Cast numbers are fixed from the script at the first shooting day.** They were briefly stored empty and then refilled
  from the line counts, which matched in practice but meant Renumber Cast… always reported a change.
- **`npm run dev` shows the public pages.** `/features/`, `/compare/`, `/welcome/` and `/philosophy/` opened the editor
  in development (Vite sends unknown addresses to the app); they now open their own pages, as on the live site.
- **A blank screen after a new version went live.** A tab left open across an update could go black when it next opened a panel (Feedback, Settings, Plan…), and starting the app within ten minutes of an update could load an out-of-date page. An open tab now reloads once onto the new version, and the offline cache always checks for the newest page.
- ⓘ definition cards (Story DNA questions, Plot Devices, the Bios role pickers) and the **character cue bio card** in the script no longer open behind an open dropdown list (the Element ▾ list drops over the script on narrower windows). The browser draws a `<select>`'s list above the whole page, so a card opened under it was hidden. Cards now wait for a 350 ms hover instead of opening on contact, so the pointer passing over an ⓘ on its way to a dropdown doesn't flash one. They stay closed while any dropdown list is open (`src/lib/pickerGuard.js` follows native pickers through mouse, keyboard, change and focus events) and close on any click, as well as on scroll, resize and Escape. Keyboard focus still shows the card at once; clicking the ⓘ still opens the Glossary, without flashing the card first.
- Characters → Dialogue: the clickable **monologues** count no longer overlaps **Rename…** when the stats wrap onto two lines. It had a negative vertical margin that pulled it outside its row; it now sits inside it, and the rows are 8px apart.
- Plan on smaller screens (under 1500px): the scene filter and the summary line now share the column of the list below them. On Breakdowns they were 120px wider than the cards (1100px against 980px), so they started 60px further left; each view now sets one `--plan-w` (980px Breakdowns, 1100px Stripboard and Reports) that the filter, summary, cards, strips and reports all use, so the Find box sits flush with the cards' accent strip and nothing extends past the list.
- The same script could show different page counts and Density flags on two computers (96 vs 97 pages, 8 vs 10 skim risks), with a blank line under some paragraphs on one of them. When Courier Prime arrived from the network after the page was first laid out, lines were measured in the fallback Courier, whose slightly wider characters wrap a full 60-character line early, and were never measured again. Courier Prime now ships with DraftLine (the files the PDF already embeds, precached for offline use) instead of coming from Google Fonts, and every script line is measured again in one pass once it has loaded.
- Format Doctor no longer flags language directions kept as Action (`IN FRENCH WITH ENGLISH SUBTITLES:`, `IN CREOLE WITH ENGLISH SUBTITLES:`, `… SUBTITLED`, `IN CREOLE:`) as "Format cue tagged as Action". They can stay Action or be Format Cues; sequence cues such as `BEGIN FLASHBACK` are still flagged.
- Right-click on script text is never redirected: the sheet's click-to-nearest-line handler and the page-seam caret routing now act on the left button only, and every layer over the text is click-through, so the browser's own menu (spelling suggestions, Add to dictionary) opens on the word under the pointer. A chosen suggestion is an ordinary edit: it updates the script and is undoable with Ctrl+Z.
- Scene Board drag-reorder stopped moving scenes in the script after **File → Import… → Load into Editor**: the import gave every element a new id and left the scene cards pointing at the old ones, so a drag only moved the board. Scene cards now follow their headings into an imported script (in the same Ctrl+Z step), boards already left unlinked mend themselves when the project opens, and every drag checks the links first.

### Notes

- `(MORE)` and `(CONT'D)` are layout only. They never enter the script data, Fountain, Final Draft or `.draftline` exports.
