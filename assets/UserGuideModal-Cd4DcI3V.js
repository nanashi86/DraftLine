import{i as e,t}from"./react-DgawKyfb.js";import{i as n,n as r,r as i}from"./beats-1mV91qqx.js";import{Bn as a,En as o,L as s,Ln as c,Qt as l,Rn as u,S as d,Sn as f,Un as p,Zt as m,_n as h,b as g,bn as _,cn as v,f as y,in as b,ln as ee,m as x,n as S,nn as C,nt as te,on as ne,p as re,pn as ie,r as ae,rn as oe,sn as se,tt as ce,un as w,vn as T,xn as E,yn as D,z as O,zn as k}from"./index-Bfnt_iyy.js";/* empty css                  */var A=e(),j=`# DraftLine User Guide

DraftLine is a distraction-free screenwriting app that runs in your browser. It writes in Courier Prime at 12 pt with standard screenplay margins, saves as you type, and works offline. This guide covers everything from your first scene heading to the final PDF.

Press {{key:F1}} at any time to open this guide. {{key:Ctrl+/}} shows every keyboard shortcut. On a Mac, read \`Ctrl\` as \`⌘\` and \`Alt\` as \`⌥\`.

## Workspace & Storage

### The workspace

The top bar holds your script's title, the **Write | Plan** switch, the **File ▾** menu, the Element picker and the B / I / U / S formatting buttons (only while you're on the page: **Page**, **Split** or Focus), the view switch (**Page**, **Split**, **Board**) and **Snapshot**. Story Bible and Characters open as panels on the right.

On a smaller screen the top bar makes room the same way in Write and Plan. A workspace's own tools move to a row at the top of the workspace instead of disappearing: Write's Element picker and B / I / U / S sit just above the script (under 1200px wide), as Plan's scene filter sits above the scenes. **Page | Split | Board | Shoot** and **Breakdowns | Stripboard | Budget** both turn to icons at the same width (point at one for its name), and on a phone-sized screen, where the switch leaves the bar, **⋮** lists the views. **Undo** and **Redo** are always on screen somewhere. The arrows at the right of the status bar are the usual place ({{key:Ctrl+Z}} and {{key:Ctrl+Shift+Z}} work too). On a phone, the Element picker row above the keyboard ends with the same two buttons. On a phone they're also always the first two items in **⋮** (dimmed when there's nothing to undo or redo), and on a narrow tablet, where the status bar has no room for them, they're there too. They all use the same history.

The status bar at the bottom shows the current element, where your work is saved, scene and word counts, page count, page colour, undo / redo and zoom.

- **Page** shows the script. **Split** shows the script beside the Scene Board. **Board** shows the Scene Board alone. {{key:Alt+B}} cycles through them.
- **Focus** hides everything but the page. Press {{key:Esc}} to come back, or **Exit focus** at the top right (on a touch screen it stays in plain view). On a tablet or a narrower window, Focus sits at the right end of the row above the script, beside B / I / U / S; on a phone it's in the **⋮** menu.
- The **Scenes** sidebar ({{key:Alt+S}}) lists every scene with its length in eighths of a page. Click one to jump to it, or type to find a scene. Once scenes are linked to cards on the Scene Board, quiet **ACT 1**, **ACT 2** (or **ACT 2A** and **ACT 2B**) and **ACT 3** labels show where each act starts, following the board's 3 Acts / 4 Acts switch and every card you move, as you move it. A scene without a card stays under the act above it. The labels never reorder or change the script, and while you search, a label shows only above a matching scene.
- Each scene in the **Scenes** list has a **⋯** menu (on a touch screen it is always shown, beside the page and length) with **Cut**, **Copy**, **Paste**, **Duplicate** and **Delete Scene**. Copy keeps a scene on DraftLine's own scene clipboard (not the system clipboard), and **Paste Scene** puts a fresh copy right after the scene you chose, as many times as you like; the **Title Page** row at the top of the list pastes a scene before Scene 1. **Duplicate** copies a scene in place. Within the same script a copy brings its margin notes (without their history) and its Plan breakdown, linked to the same shared elements, so nothing is counted twice, and it starts unscheduled; into another script it is the script only. **Cut** only marks the scene (dimmed, “Cut · paste to move”): the move happens when you paste, in the same script, and the scene keeps its Board card, breakdown and shooting day. Scene numbers and generated card titles renumber, and a moved scene's Board card follows it into the act of the scene it now follows (right after that scene's card; before the next scene's card if it goes first), as if you had dragged the card there. That happens only when both scenes have cards: otherwise the card stays where it was, and the toast says so. Your own cards, other cards and every card's content are left alone, and no card is made for you. Copies get no card until you make one (Import Scenes). **Delete Scene** leaves its card, breakdown and shooting day waiting for Undo; a copy's card never moves onto a copy just because their headings read the same. Each command is one Undo step. Right-click a row (or press the Menu key) to open its menu. With a scene row focused, Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+D and Delete (⌘ on a Mac, and ⌘⌫ to delete) do the same; they never act in the search box or the script. While Viewing, only Copy works.
- **Write | Plan** switches between writing the script and planning the shoot (see Production & Planning). Write is where you start.
- The status bar's steppers (**Format · 1 of 7**, **Density · 1 of 9**, a character's **MARIE · 1 of 8**) all work the same way: before your first step they show just how many there are (**Format · 7**), then ‹ › step through, clicking the name lists every one, and ✕ closes it.
- On a narrower window the status bar makes room by giving up the least important things first, one at a time: the keyboard hints (shown only on wide windows with no stepper open), then the scene and word counts, then the page colour's name (its icon stays), then undo / redo, then zoom's − and + (the percentage stays). If it's still tight, steppers drop their names down to ‹ ›, the count and ✕, and the save status and **Editing / Viewing** badge show just their icons (hover for the words). The current element, the save status, **Editing / Viewing**, the page count and every open stepper never disappear.
- **File ▾** holds everything to do with files, in three parts. **Script**: New… ({{key:Ctrl+Alt+N}}), Open… ({{key:Ctrl+O}}), Import…, Sample… (adds *The Last Ferry*, with its Scene Board cards, Story Bible and an earlier draft in Snapshots, to your Projects; a blank, untitled script you haven't written in is replaced rather than left behind) and Edit Title…. A new script starts with **First Draft** as its Draft Version on the title page; change it there any time. **Export Script**: PDF, Final Draft, Fountain and Print Script…. **Export Planning & Production**: Story Bible, Scene Breakdown (the same .csv as Plan's Export Breakdown), Budget (.pdf and .csv), and the Scene Board as a Spreadsheet, Markdown or Fountain Outline. **Backup & Sharing**: Backup Project, Share a Copy…, View Snapshots, Compare with… and Bring in Notes…. Each export shows its file type on the right (.fountain, .fdx, .pdf, .csv, .md, .draftline).
- Narrow windows move panels you can't see on the bar into the **⋮** menu (on a phone, that includes **Scenes**). On a phone, choosing a scene closes the list and takes you to it.
- With a keyboard, the first {{key:Tab}} stop on the page is **Skip to script**. In any menu, the arrow keys, Home and End move between items, {{key:Enter}} chooses and {{key:Esc}} closes it and returns you to its button; in the Scenes list the up and down arrows move between scenes. When a dialog closes, you land back where you were.
- On a phone, a small tablet or a narrow window, the Scenes list and the side panels would cover the page, so DraftLine opens with all of them closed and the script in view. On a wider screen it opens with what you last had open (a first visit: the Scenes list beside the page, nothing else).

**Tips.** Some tools are easy to miss, so DraftLine points each one out once, when it would help:

- **Import Scenes**, once the script has 8 scenes or 10 pages and the Scene Board has no scene cards.
- **Analyze Value Shifts**, once the board has scene cards and none has a Value Shift.
- **Populate Bio**, once three or more characters' introductions would fill an empty bio field.
- **The Format stepper**, once it shows 5 or more findings.
- **The Dialogue spotlight**, once the script has 3 or more speaking characters and 20 or more speeches.
- **Plan**, once the script reaches 90 pages.

And two for your first visit, when DraftLine opens on a blank page:

- **The sample script**, while the page is still blank: *The Last Ferry*, to look around in before you write. Its button opens it as its own project.
- **Focus**, once you've started writing on that blank page (on a phone, where Focus is in the **⋮** menu, this one doesn't appear; on a touch screen it says to tap **Exit focus** rather than press Esc). If the sample tip is up when you start typing, it steps aside and Focus can follow it.

These two are only for someone new to DraftLine: if you already had scripts here when this version arrived, you won't see them (Show tips again brings them back).

**Feedback.** Once you've written in DraftLine across three sessions (150 words or more in each; a session is one sitting, so a tab you leave open starts a new one after a 4-hour break, and a sitting where you write 1,000 words or more counts as two; if you were already writing in DraftLine before this was added, your next one counts as the third), a card under **⋮** asks, once, whether you have thoughts to share: a bug, an idea, or just what you think. It waits for a real pause (45 seconds without typing, or right after you close a panel or dialog, close Projects, or switch between Write and Plan) and never shows while another card is up. **Share feedback** opens the same form as **⋮ → Send Feedback…**, which is anonymous unless you add your email: no cookies, accounts or IP addresses are collected. **Not now** and it won't ask again. It isn't counted among the tips, and Show tips again doesn't bring it back.

**Cookies.** DraftLine's website pages (Welcome, Features, Compare) use Google advertising cookies to see which ads bring writers here. No ad tag runs in the editor, so your writing is never part of it. In the EU, the UK and Switzerland they stay off unless you accept them on the small card at the bottom left of those pages. **Cookie settings** at the foot of each page changes your choice any time, and **Decline** also removes the ad cookies already set.

When the tool is inside a panel, a small dot appears first, on **Split** or **Characters** (or on the **Bios** or **Dialogue** tab if Characters is already open on the other one). Open it, and a short card beside the tool explains it, with the tool's own button and **Got it**. Tools that are always on screen (the Format stepper, Plan, File, Focus) get the card straight away. Nothing runs until you click, and the card never takes your cursor: after Import Scenes or Populate Bio runs, you're back where you were typing. The card also never sits on top of anything else: when you open a menu or dropdown over it, open a dialog, or a drawer covers its tool, it steps aside and comes back when there's room. Once you click its button, it gets out of the way of whatever the tool opens.

Tips only appear at a quiet moment: a few seconds after you stop typing (ten seconds for the two first-visit tips), a minute after a script is opened or imported (ten seconds for the two first-visit tips), never in Focus, Plan or Viewing, and never while another corner card is up. You'll see at most one new tip per session (Analyze Value Shifts may follow Import Scenes, and Focus the sample tip, straight away), and each one shows once: using the tool, any way at all (even before its tip appeared), or choosing Got it ends it for good. **⋮ → About DraftLine** has a **Tips** line showing how many you've seen; choose **Show tips again** there (or in **⋮ → Settings…**) to start over.

### Projects and browser storage

Every script lives in your **Projects** library ({{key:Alt+P}}, the ▾ beside the title, or **File ▾ → Projects…**). From there you can create, switch, rename, duplicate, export or delete scripts. To close it, press {{key:Esc}} or click anywhere outside it. A click on the top bar also does what you clicked (File opens, Bold bolds), while a click on the dimmed page only closes Projects, so it never lands on something underneath. Deleting asks first: the **Delete Screenplay?** dialog only deletes when you press **Permanently Delete**; **Cancel** leaves everything as it was. Without a linked folder, a deleted script stays in **Recently deleted** at the bottom of Projects for 30 days, in this browser, where **Restore** brings it back with its automatic snapshots.

**Project Lock.** The padlock to the left of a script's ⋮ menu locks it (it turns amber). A locked script can't be deleted, and nothing is loaded over it: Import and pasted scripts open as a new script beside it (Append is hidden), and snapshots can't be restored over it. You can still type in it; to stop all editing switch to Viewing ({{key:Ctrl+Alt+L}}). The lock is saved with the script, in backups and in a linked folder. Click the padlock again to unlock. Duplicates start unlocked.

By default, scripts are saved in this browser's own database (IndexedDB) on this computer. Saving is automatic, about half a second after you stop typing. {{key:Ctrl+S}} saves immediately. Nothing is uploaded and no account is needed.

Browser storage belongs to this browser profile. Clearing the browser's site data removes those scripts, so keep backups (see below) or link a folder.

### Folder Sync (Google Drive / Local Disk)

In Chrome, Edge and other Chromium browsers on a computer, DraftLine can also keep every script as a file in a folder you choose. Pick a folder inside Google Drive, Dropbox or OneDrive, and your scripts follow you to any computer that has that folder.

1. Click the save status in the status bar (it says **App Storage Only**, beside a hollow circle), or open **⋮ → Settings…**. Settings opens on **Storage & Backup**.
2. Under **Storage Destination**, in the **Linked Folder (File Backup)** card, choose **Link Folder…** and pick a folder.
3. Allow the browser to edit files in that folder.

From then on, every save goes to the browser first (instant and offline-safe) and then to the folder, as \`Your-Title.draftline\`. The status bar shows **Linked Folder Synced** beside a green dot (the dot pulses while a save is on its way).

- **Scripts from the folder** appear in Projects. One marked **In folder** isn't in this browser yet; open it to bring it in. One marked **Newer in folder** was changed on another computer; opening it loads that newer copy.
- **After a browser restart**, the browser may ask again before DraftLine can write to the folder. The status bar then says **Click to resume folder sync**, beside an amber circle. One click brings up the browser's own prompt: choose **Allow** (or **Allow on every visit**) and syncing resumes.
- **If the folder can't be written** (an unplugged drive, for example), your work is still safe in the browser and the status bar says **Folder sync paused**.
- **A reminder at 10 pages:** once a script reaches 10 pages (or 5,000 words) and it's saved only in this browser, a small card in the bottom-right corner suggests linking a folder. **Link Folder** opens Settings on the Linked Folder card, **Dismiss** or ✕ hides it for this session, and **Don't show again** hides it for good. It never blocks typing, and it doesn't appear in Focus mode.
- **Change Folder…** links a different folder. **Disconnect** stops syncing and leaves the files where they are. Choosing **App Storage (Zero Setup)** pauses syncing but remembers the folder.
- **Deleting a script** in DraftLine also takes its file out of the linked folder, so it doesn't come back. The file isn't erased: it's moved into a **Trash** folder inside the linked folder, renamed with the date it was deleted, so you can recover it there. If it can't be moved, DraftLine leaves it where it is and asks whether to delete it permanently.
- **Two computers, one script:** the most recent save wins. DraftLine doesn't merge edits made on two computers at the same time.
- **Two tabs or windows, one script** (on one computer) never save over each other. A tab with nothing unsaved quietly shows the other tab's newer version (**Updated with changes from another tab**). If both have unsaved changes, the one that didn't save first asks: **Keep this version** or **Use the other tab's version**, and the other is kept as a snapshot. A script deleted in another tab isn't brought back unless you choose **Restore it**. Changes from a tab that closed before saving come back the next time DraftLine opens, as the script or, if it was saved since, as a snapshot. Different scripts in different tabs don't affect each other at all.

Safari, Firefox and phone browsers can't link folders. There, DraftLine uses browser storage only, so keep a backup file now and then (**File → Backup Project**, reopened with **File → Open**):

- **The same reminder at 10 pages** offers **Backup Project** instead of Link Folder. After a backup it stays away until you've written in that script 7 or more days later; any Backup Project, from the reminder or the File menu, resets it. **Don't show again** hides it for good.
- **In Safari**, it adds one line: on a Mac, add DraftLine to your Dock (File → Add to Dock); on iPad or iPhone, to your Home Screen (Share → Add to Home Screen). Safari clears data from sites you haven't visited in about a week, but not from apps opened that way. The line disappears once you open DraftLine from there.

**Protected storage.** DraftLine also asks the browser not to clear your scripts to free up space. Chrome, Edge and Safari decide quietly, with no prompt; Firefox shows its own Allow / Block bar the first time you choose Backup Project. ⋮ → About DraftLine shows the answer on its **Protected** line. Clearing your browsing history or site data still deletes everything, in every browser, which is why a linked folder or a backup file matters.

### Snapshots

A snapshot is a named checkpoint of the whole project: script, title page, Scene Board and Story Bible.

- Click the camera button (**Snapshot**) in the top bar, give it a label (or keep the date and time), and save.
- **⋮ → View Snapshots** lists them, newest first. **Restore** puts a snapshot back. It offers to snapshot your current draft first (on by default), and {{key:Ctrl+Z}} undoes the restore.
- **Restore**, **Compare** and **Delete** appear when you point at a snapshot or Tab to it, so the list stays easy to scan. They're always showing on the newest snapshot, on one you're deleting (**Delete?** asks you to confirm or **Keep** it), and on touch screens.
- **Compare** shows what changed since a snapshot, without changing anything. **Inline** shows one column: deleted text struck through in red, added text highlighted in green, and a tag such as **Action → Scene Heading** where an element changed type. **Side by Side** puts the snapshot on the left and your current draft on the right. Long unchanged stretches fold into a **Show** bar. **Close Comparison** (or {{key:Esc}}) takes you back to the list. A **Scenes with changes** line above the comparison lists the scene numbers (in your current draft) that differ; point at one for its heading. Only the script is compared, not the title page, Scene Board or Story Bible. See **Bringing back a line or a scene** below for taking one piece of the older version into your draft.
- Snapshots you take are saved with the script and included in backups.
- With Folder Sync on, each snapshot is also written to \`{{sync.snapshotDir}}/Your-Title_YYYY-MM-DD_HHmm.draftline\` inside the linked folder. Snapshots found only in that folder (from another computer, for example) show **In folder** and can be restored like any other.
- **Automatic snapshots** (Folder Sync on): every {{snapshots.autoMinutes}} minutes, if the script has changed since the last one, DraftLine writes one to \`{{sync.snapshotDir}}\` named **Auto-snapshot**. It also writes one right before anything that replaces a lot at once: an import (**Auto · before import**), a Format Doctor **Fix All**, or deleting a script. Each script keeps its newest {{snapshots.autoKeep}} automatic snapshots; older ones are removed as new ones arrive. Snapshots you take yourself are never removed automatically. Automatic snapshots appear in **View Snapshots** with the rest and restore the same way.
- **Automatic snapshots without a folder** (App Storage): the same safety net, kept in this browser. Every {{snapshots.autoMinutes}} minutes, if at least a few words of the script (or anything on the Scene Board, in the Story Bible, Plan or title page) changed, DraftLine takes an **Auto-snapshot**, and it always takes one right before Replace All, Format Doctor **Fix All**, an import or an append (**Auto · before …**). They show **Auto · this browser** in View Snapshots. Each script keeps its newest 10 of each kind. They live in this browser only and aren't part of backups, so they don't replace **Backup Project**: clearing this site's data removes them with everything else.

### Backups

**File → Backup Project (.draftline)** downloads one file holding everything the project is: script, formatting, margin notes, title page, Scene Board, Story Bible, characters and snapshots. Open it with **File → Open…** on any computer to restore it exactly. A restored backup never overwrites an existing script; if the same script is already there, the backup comes in beside it.

**File → Share a Copy…** makes an editable \`.draftline\` for a reader or co-writer. The script, title page and formatting are always in it; margin notes, snapshots, the Story Bible and characters, the Scene Board, and production planning and budget are each left out unless you tick them (every box starts empty, and nothing you ticked last time is remembered). A snapshot you include carries only the parts you ticked, so it can't bring back a margin note you left out. The copy opens as a new project, so it can't replace yours, and your original and Backup Project are unchanged.

A file made this way is marked as a shared copy. When you open one, Projects shows a quiet **Shared copy** label with the date it was shared, and, if it looks like a script you already have, one notice says it **may be related** to that project, with a **Compare…** button. DraftLine can't be sure (it only notices that the two share a lot of the same lines), so it never says they are the same script, and nothing about where a copy came from is stored in anything you share onward.

**File → Compare with…** shows how your open script differs from another script in Projects, one of your snapshots, or a \`.draftline\` file. Scripts that look related are listed first as **Possibly related**. Choosing **Choose a .draftline file…** lets you **compare a file without adding it to your library**: it is read and then forgotten. It opens in the same Compare window as snapshots, with the other script on the left and your current draft on the right; **Swap sides** reverses them. The other script is never changed. Your own script changes only if you choose a line to bring in, as described next.

**Bringing back a line or a scene.** In Compare, a row where the other side has something to bring shows one small button under it: **Restore this line** (a line that changed), **Bring back** (a line you deleted) or **Bring back scene…** (a whole deleted scene). For another script or a file the buttons read **Use this version**, **Add this line** and **Add scene…**. It puts that one whole line, with its formatting, into your open script and nothing else; the comparison then refreshes, and **Undo** (or {{key:Ctrl+Z}}) takes it back as one step. Lines that exist only in your draft, and scenes that merely moved, get no button, and nothing is offered while you are Viewing or the script is locked. A line goes back next to the line it followed; it is offered only when something next to it is still in your draft. Margin notes, the Scene Board, Plan, schedule, budget, title page and Story Bible are never touched. A deleted scene asks first. If one of this script's own snapshots has it, the question lists what will be reconnected (its breakdown, shooting day and Board card, whichever are still saved) and you can restore the scene with those connections or bring it back as a new scene. Nothing you have now is changed, no card is renamed or moved, and the budget counts the scene again without repeating any cost. If nothing in this script's history has the scene, it comes back as a new scene with no breakdown, day or card. Only whole lines and whole scenes can be brought back, and a line whose only change is bold or italic formatting is not shown as changed.

**File → Bring in Notes…** brings a reviewer's margin notes back from the copy they returned. You made the copy with **Share a Copy** (tick *Margin notes* if you want them to see yours); they wrote their notes in it and sent the file back. Choose the returned copy, either a script already in Projects or a \`.draftline\` file (a file is read and then forgotten, never added to your library). You then see their notes first: **Ready to add** (the line is still in your script and reads the same), **The line changed** (your line no longer reads the way it did in their copy, so it isn't ticked) and **Not added** (the line is gone from your script, or their file lists it twice; DraftLine never guesses where such a note belongs). Tick what you want and choose **Add**. The notes appear in Margin Notes under **From reviewers**, with the reviewer's name (if they signed) and their own date, beside your notes. Your notes, your script and everything else stay exactly as they were. Each reviewer's note can be **Resolved**, **Reopened** or **Removed** on its own, and its earlier versions are kept under **History**. Bringing in the same file again adds nothing twice, an edited version of a note you already brought in replaces that entry (the old text goes into its history), while notes from different people never overwrite each other, even if they signed the same name or nothing at all. Anything you left unticked, or that couldn't be placed, is offered again if you bring in the same file again. Undo reverses a whole import in one step. Notes only match by the lines' own identity, so a returned copy must come from your script (a copy made by Share a Copy, or by Backup Project). Notes from reviewers are never printed, never in PDF, Fountain or Final Draft, and never included when you share a copy: they stay with you. It all works offline.

About DraftLine (**⋮ → About DraftLine**, or click the DraftLine logo → **About DraftLine**) shows where your scripts are stored. The logo's menu also opens DraftLine's Welcome, Philosophy, Features and Compare pages, each in a new tab, so your script stays open.

## Screenplay Editor

### Elements

A screenplay is made of elements, each with its own margins:

- {{element.scene}}: INT. / EXT., location and time of day.
- {{element.format_cue}}: MONTAGE, SERIES OF SHOTS, INTERCUT and their END cues.
- {{element.action}}: what we see and hear.
- {{element.character}}: the name above a speech.
- {{element.parenthetical}}: (beat), (whispering), and so on.
- {{element.dialogue}}: what the character says.
- {{element.dual}}: two characters speaking at once, side by side. It isn't an element of its own: it pairs the speech your cursor is in with the one before it. Use it again inside the pair to undo it.
- {{element.transition}}: CUT TO:, DISSOLVE TO:.
- {{element.centered}}: centred text such as THE END.

The Element picker in the top bar shows the current element and changes it. Dual Dialogue is in it too, right after Dialogue, the same order as the keyboard shortcuts list.

### The Tab & Enter flow

You rarely need the mouse. **Enter** moves on to the element that usually comes next:

- Scene Heading → Action
- Action → Action
- Character → Dialogue
- Parenthetical → Dialogue
- Dialogue → Action (Enter in the middle of a Dialogue line splits it into two Dialogue paragraphs instead)
- Transition, Format Cue or Centered → Action

**Tab** branches or changes the type:

- In Action with text, Tab starts a **Character** cue.
- In Dialogue with text, Tab inserts a **Parenthetical**.
- In a Scene Heading, Tab after the location adds \` - \` and shows the times of day; on a finished heading it starts the Action line below.
- On a Character name, Tab cycles its extension: **(O.S.)**, **(V.O.)**, **(CONT'D)**, then none.
- On an empty line, Tab cycles Action → Character → Transition → Scene Heading → Action. {{key:Shift+Tab}} goes backwards.
- Pressing Enter on an empty Character, Dialogue or Parenthetical line steps back out to Action.
- **Backspace** on an empty line that isn't Action first turns it into Action; press it again to remove the line.
- Typing \`(\` at the start of an empty Dialogue line turns it into a Parenthetical.
- {{key:Shift+Enter}} adds a line break inside Action or Dialogue.
- Pasting paragraphs into Action (with blank lines between them) makes each one its own Action element, as if you'd pressed {{key:Enter}} between them; line breaks inside a paragraph stay. One {{key:Ctrl+Z}} undoes the whole paste.

The status bar always shows what Enter and Tab will do next.

### Autocomplete

Scene Headings suggest INT. / EXT. from the first letter, then the locations you've used (most used first, then most recent), then times of day. Character cues suggest names as you type: whoever speaks in the current scene first, then the rest of the cast, then Story Bible characters who haven't spoken yet. Use ↑ ↓ to pick, then Enter or Tab to accept: a name goes straight to its Dialogue line. {{key:Esc}} dismisses the list.

### Formatting

Select text and press {{key:Ctrl+B}} (bold), {{key:Ctrl+I}} (italic), {{key:Ctrl+U}} (underline) or {{key:Ctrl+Shift+X}} (strikethrough). With nothing selected, formatting applies to the word at the cursor. {{key:Ctrl+\\}} clears formatting. The toolbar's **B I U S** buttons do the same.

### Title page

**File → Edit Title…** edits the title, credit, author, source material, draft version and date, and contact details, plus the title's font, size and weight. The title page shows above page 1 and prints first.

### Find & Replace

{{key:Ctrl+F}} opens a small Find bar at the top right of the page; {{key:Ctrl+H}} (or the arrow at its left) adds Replace. It's not a window over your script: you can keep reading and typing.

- Matches are highlighted in the text. Enter goes to the next one, Shift+Enter to the previous; the bar shows **3 of 12**.
- **Aa** matches capitals exactly; **W** finds whole words only ("cat" won't find "catch"). The list chooses where to look: every element, or only Scene Headings, Action, Character cues, Dialogue, Parentheticals or Transitions — "night" → "dusk" in headings only, say.
- **Replace** changes the highlighted match and moves to the next; **All** changes every match at once. Either way {{key:Ctrl+Z}} undoes it, and DraftLine takes a snapshot before **All**. Bold, italic and underline stay where they were.
- {{key:Esc}} closes the bar and leaves the match selected in your script. If a search is still on, **Find · 3 of 12** stays in the status bar: ‹ › step through the matches, clicking **Find** lists them all, ✕ ends the search.
- While Viewing, Find works but Replace is turned off.

### Margin notes

{{key:Alt+N}} opens a private margin note for the current line. Selected words are quoted into the note. Notes open in the Notes drawer (**⋮ → Margin Notes**). They're never printed and aren't in PDF or Fountain files; a Final Draft export includes them only if you tick **Include margin notes**. **Backup Project** keeps them, since it's the whole project.

**Resolve** a note when you've dealt with it. It stays in the script with its text and history, and moves from **Open** to **Resolved**; its margin marker turns from yellow to a dashed outline. The **Open · 3 / Resolved · 2** switch at the top of the drawer appears once you have resolved a note, and ‹ › step through whichever list is showing. Open a resolved note and press **Reopen** to bring it back. Editing a resolved note doesn't reopen it, **Delete note** is still there for removing one for good, and each Resolve or Reopen is one Undo step. The counts are notes, one per annotated line. The status bar and ⋮ menu count open notes.

At the foot of the drawer, **Sign my notes…** lets you add a name or initials (optional). It's kept on this device only, put on notes you start from then on, and shown beside them; existing notes aren't changed. A signed note keeps its name if you share it: **Share a Copy** says so when your notes carry names.

### Table Read

**⋮ → Table Read…** (in Write) reads your script aloud with your computer's own voices: the narrator reads scene headings and action, and each speaking character gets a voice of their own. A small player appears above the status bar; nothing plays until you press **Play**, and you can keep writing while it reads.

- The player's line shows what **Play** will read (for example **Ready · Scene 5**). Click into the script or pick a scene in the Scenes sidebar to choose it, even while paused; clicking around while it's playing never interrupts it. From the Title Page it starts at the first scene.
- **Scene** (the default) reads the scene you've chosen, from its heading. **Act** reads the act it's in, as the Scene Board places it (Act is unavailable until the scene is on a card). **Script** reads from the top, or with **From here**, from wherever the caret is when you press Play.
- **⏮** and **⏭** move to the previous or next element, **▶ / ❚❚** plays and pauses, and **1×**, **1.25×** or **1.5×** sets the speed. With the player focused, the space bar plays and pauses; {{key:Esc}} closes it, and the caret goes back where it was.
- The element being read is tinted in the script and kept in view; while you're typing in the script it stays where you are. The tint never prints or exports.
- **Voices…** lists the narrator and every speaking character with their voice. Pick another, or **Automatic**; the speaker button plays a short sample. **Auto-Assign** gives everyone automatic voices again. Characters with the most lines get different voices first; with more characters than voices, voices are shared, each at a slightly different pitch. Your own choices are kept each time you open Table Read. A character's Bio gender is used as a hint when a voice's name suggests one.
- **Read Action & Headings** off reads dialogue only; **Read Parentheticals** reads them in the character's voice. Character names, (V.O.), (O.S.) and (CONT'D), transitions and THE END are never read aloud.
- Voice choices are kept **on this device**, for each script. They aren't part of the script, its backups or snapshots, because the voices themselves belong to your computer: on another computer, everyone simply gets automatic voices. Renaming a character keeps their voice.

Voices come from your operating system and browser, so what you hear depends on them. In Chrome, DraftLine picks **Google voices** automatically, because they sound best. They are **online voices**: Chrome sends the text being read to Google to speak it, so they need a connection. They're marked "online" in **Voices…**, and the player shows **Online voice** while one is speaking. Before an online voice reads anything for the first time (a sample included), Table Read asks once: **Use Online Voice** or **Use On-Device Voice**. Nothing is sent until you answer; it remembers your answer on this device. With **Use On-Device Voice**, it reads with your computer's own voices and keeps your saved voice choices for later; choosing an online voice yourself in **Voices…** asks again at the next Play. **On-device voices** (Microsoft voices on Windows, and most macOS, ChromeOS and Android voices) work offline, and the text never leaves your computer. Choose one in **Voices…** to keep a character on the device. Without Google voices (Edge, Safari, Firefox), or offline, or if an online voice fails, Table Read uses on-device voices and carries on where it was. If a browser has no voices, or none for read-aloud, the player says so. Pausing restarts the current sentence when you resume.

### Editing and Viewing

The badge in the status bar shows which mode the script is in: **Editing** (a muted open padlock) or **Viewing** (amber, locked). {{lock.combo}}, or clicking the badge, switches between them. While **Viewing** you can read, scroll, select and copy, and character bio cards still appear, but nothing can be typed, deleted, formatted or undone. The Element picker and B / I / U / S are dimmed. Press {{lock.combo}} again (or click the badge) to go back to **Editing**.

Viewing is remembered for each script: it's still on after a reload, each script opens in its own setting when you switch, and it's saved in backups and in a linked folder, so the script opens the same way on another computer. Duplicates start editable.

### Checking your pages

- **Format Doctor** checks the script against spec-script conventions (see below) and fixes what it can in one click, or all at once. Open it from **⋮ → Format Doctor** at any time; the menu shows how many findings there are, or **Clean**.
- While it has findings, a **Format · 1 of 7** stepper sits on the right of the status bar, and it's the Format Doctor's only control there: ‹ › go from one to the next, clicking **Format** lists them all with **Fix** and **Ignore** on each (Ignore hides one for this session), and ✕ hides the stepper until something new turns up.
- **Density** (status bar) flags Action paragraphs that run past {{density.lines}} lines, or that are walls of text. It's the same compact stepper as Format: **Density · 9** (how many there are). ‹ › highlight them and step from one to the next (the pill then reads **Density · 1 of 9**), click **Density** for a list of every one by scene and page, and ✕ turns the highlights off.
- **Hover a character cue** to see that character's bio card. Click **Edit in Bios →** to open their bio.

When the Format Doctor finds nothing at all (findings you've ignored count as unresolved), its report may end with one quiet line about supporting DraftLine, at most once a month. **Dismiss** turns it off for good in this browser.

### What the Format Doctor checks

- Elements that are probably tagged wrong: a scene heading or a character cue typed as Action, dialogue with no character above it, empty elements.
- A character cue with no dialogue under it.
- **Dangling parenthetical**: a parenthetical with no dialogue right after it. **Make Action** turns it into Action without its parentheses ("(beat)" becomes "beat").
- **Unclosed parenthetical**: one not wrapped in ( ) ("beat", "(beat"). **Wrap** adds what's missing and keeps bold or italic on the words.
- **Consecutive character cue**: the same speaker twice in a row with nothing between them, one speech split in two. **Merge** removes the second cue and joins the lines. A cue that already says (CONT'D), or has a different extension ("THEO" then "THEO (V.O.)"), counts as deliberate, and so does dual dialogue. A speaker who returns after a line of Action isn't flagged, with or without (CONT'D).
- Scene headings: case, periods and dashes are fixed for you (\`int kitchen–night\` becomes \`INT. KITCHEN - NIGHT\`). A heading with INT. / EXT. but no time of day shows **Missing time of day**. The time is always your call, never assumed: on that row, **Add time…** lists DAY, NIGHT, MORNING, AFTERNOON, EVENING, CONTINUOUS and LATER, and with several missing, **Add to all N…** (beside the finding counts) adds the same one to every heading, after saving a snapshot. The Format list in the status bar offers **DAY** and **NIGHT**. Fix All never adds a time, since only you know when the scene happens; when those are the only findings, its tooltip says so. Or write the right one yourself. A heading with no INT. / EXT. is flagged for you to complete. \`INT./EXT.\`, \`INT/EXT.\` and \`I/E.\` are all accepted, and a time of day still counts with more after it (\`- NIGHT - BACK TO SCENE\`, \`- NEXT DAY\`, \`- NIGHT (FLASHBACK)\`).
- A speaking character whose first mention in the Action isn't in capitals ("Marie" for MARIE). The fix capitalizes it.
- Double blank lines inside an element, which are stripped.
- **Leading spaces**: Action that starts with spaces or tabs ("   Dave jumped up."). The fix removes them and keeps any bold or italic on the same words. Only the first line counts: an indented line further down a paragraph (lyrics, a poem, a letter) is left alone. A scene heading with spaces before it is flagged as **Scene heading format**, and its fix removes them too.
- Anything left alone at the bottom of a page, away from what it introduces: a scene heading, a character cue, or a lead-in line of Action (one that ends in a colon, like "She reads it aloud:", or starts with SUPER, INSERT, TITLE, CHYRON, PRE-LAP or "IN … WITH SUBTITLES"). Page breaks already keep these with what follows, so this only shows up where they can't, such as before an element taller than a page. There's nothing to fix automatically: move or trim something nearby, or Ignore it.

### Scene headings: formatting tips

A scene heading (slugline) goes from the biggest place to the smallest, then the time:

\`INT./EXT. MASTER LOCATION - SPECIFIC ROOM OR AREA - TIME OF DAY\`

**Hyphens ( - ) are for physical spaces.** Each one steps further in:

- \`INT. BOUCHARD RESIDENCE - MASTER BEDROOM - NIGHT\`
- \`INT. POLICE STATION - INTERROGATION ROOM - DAY\`
- \`EXT. CINEUS RESIDENCE - BACKYARD - NIGHT\`

**Parentheses ( ) are for everything that isn't a place**: the state of a vehicle, the mode of the story, the camera or the sound.

- Vehicle state: \`INT. TAP-TAP - NIGHT (MOVING)\`
- Story mode: \`(FLASHBACK)\`, \`(DREAM)\`, \`(FANTASY)\`
- Sound and perspective: \`(INTERCUT)\`, \`(PRE-LAP)\`
- Sequence: \`(SERIES OF SHOTS)\`

Keeping them apart pays off later: Plan reads the hyphenated parts as the location and shows the parentheses as a separate tag, so \`EXT. CROIX-DES-BOSSALES - NIGHT (FLASHBACK)\` schedules as a night exterior at Croix-des-Bossales, marked FLASHBACK.

**Interior and exterior together.** Write the combined prefix with no spaces around the slash (\`INT./EXT.\`, or \`INT/EXT.\`), and lead with the side where the camera setup begins: \`INT./EXT. CAR - NIGHT\` when we start inside, \`EXT./INT. PORCH - DAY\` when we start outside. Plan colours the strip by the side you lead with.

**Time of day.** DAY and NIGHT are the clearest, and anything containing them works too (\`NEXT DAY\`, \`LATER THAT NIGHT\`). CONTINUOUS, LATER and MOMENTS LATER say the scene follows straight on, so it keeps the previous scene's light.

### Settings and appearance

**⋮ → Settings…** ({{key:Ctrl+,}}) holds everything about how DraftLine looks and saves:

- **Appearance:** the interface theme, **System Default** (the default: it follows your device's light or dark setting, and switches with it), **Espresso Noir** (deep roast and cinematic) or **Editorial Light** (warm linen & editorial), and the page colour, **Paper** or **Midnight**. The two are separate, so a light workspace can have a Midnight page. Printing and PDFs are always black on white. Your theme is remembered on this device, and DraftLine's Features, Compare and Philosophy pages use it too.
- **Storage & Backup:** where scripts are kept (see Folder Sync above). Clicking the save status in the status bar opens Settings right here.
- **Drafting:** show or hide the scene and word counts in the status bar, and **Show tips again**.

Settings are kept in this browser, on this computer: a laptop and a desktop can each have their own theme. They're never part of a script, so they don't travel with \`.draftline\` files or the linked folder.

### Page colour and zoom

The status bar switches the page colour: {{themes}}. The zoom controls sit at the far right. The page shrinks to fit when panels are open.

## Story Bible

The Story Bible ({{key:Alt+I}}) keeps everything about the story that isn't the script, in three tabs: **DNA**, **Notes** and **Glossary**. It's saved with the project and switches with it in Projects. The ⤢ button in the panel's header expands it to the full window; {{key:Esc}} collapses it again.

### DNA

The **DNA** tab walks through the spine of the story in {{dna.count}} questions:

{{dna.questions}}

The Conflict question also records its type: Individual vs. {{dna.conflictTypes}}.

It also records genre, theme and **Plot Devices**. {{dna.defaultDevices}} are always listed. You can add {{dna.optionalDevices}}, each with Yes / No and notes. The ⓘ beside any term shows its definition.

### Notes

**Notes** holds free-form cards: {{notes.sections}}. Rename, remove or add your own sections. Every card has **Edit** / **Done** and saves as you type. Cards accept Markdown: headings, lists, quotes, **bold** and *italic*.

### Synopsis & Treatment

{{acts.cards}} sit right after {{notes.fixedAfter}}, written act by act, in {{acts.structures}}, the same switch as the Scene Board's (the **3 Acts** / **4 Acts** buttons above the notes change both).

- **Synopsis**: in 3 acts, {{acts.labels.3}}; in 4 acts, {{acts.labels.4}}.
- **Treatment**: your full narrative treatment, sequence-by-sequence prose, scene breakdowns and subplots, in the same acts. It adapts to the active 3- or 4-act view. Write each act there, or paste it in with Import from Notes.

Switching never loses text, and never adds any. Going from 4 acts to 3 joins Act 2A and Act 2B into Act II with a blank line between them; DraftLine quietly remembers where Act 2B began, so switching back splits them exactly where they were, even if you've added to Act II meanwhile. Otherwise, going from 3 acts to 4 splits Act II at a \`### Act 2B\` or \`## Midpoint\` heading, a \`---\` line or an \`[ACT 2B]\` tag if you've put one in. Failing that, Act 2B starts at the first paragraph that names the location of the first Act 2B scene on the Scene Board, or mentions the story's midpoint, whichever comes first, and otherwise at the paragraph break nearest the middle. (If Act 2B already has text, going to 4 acts leaves both as they are.) In 4 acts, **Auto-Align Acts** re-splits an existing Act 2A and Act 2B the same way, in both the Synopsis and the Treatment; text only moves between the two.

### Copying and importing notes

- **Copy as Markdown** copies every note, in order, ready to paste into a document. The acts come out in the active view: the Treatment as {{acts.headings.3}} in 3 acts, or {{acts.headings.4}} in 4 acts.
- **Import from Notes** pastes text from Docs, Word, Notion or Apple Notes into a section (or straight into one act of the Treatment), appended or replacing what's there. **Split by headings** turns each heading into a section. Under a \`## Treatment\` or \`## Synopsis\` heading, act headings fill that act: both traditional Roman numerals and 4-act numbers are recognized, such as {{acts.importExamples}}. Any other sub-headings stay inside the act they follow, so Copy as Markdown output imports straight back.

### Glossary

The **Glossary** tab defines every story term in three sections, {{glossary.sections}}. **Screenplay Format** covers the page itself: scene headings, action, cues, dialogue and parentheticals, V.O. / O.S., (CONT'D) and (MORE), transitions, and the terms writers look up most (Intercut, Montage, Pre-lap, Insert, Super, Page Eighths, Spec Script…). Search filters all three at once.

Every definition starts as DraftLine's, marked **starter**. To use your own wording, from a class handout, a book or a teacher, click a term to open it, click **Edit** under its definition, paste your wording and click **Save**. The badge turns to **yours**. Your wording is kept for all your projects in this browser and travels in **Backup Project** files. **Edit → Reset to starter text** brings DraftLine's back.

In the **Format Doctor**, a finding's chip at the top (Scene heading format, Dangling parenthetical…) opens the Screenplay Format term that explains it.

Every ⓘ in the app, in DNA and beside the Bios role pickers, opens the Glossary at its term when you click it.

## Characters

Characters ({{key:Alt+C}}) has two tabs, **Bios** and **Dialogue**.

### Bios

Each bio has:

- **Name**
- **Primary Role**: {{roles.primary}}.
- **Secondary Function**: an archetype such as {{roles.secondary}}.
- **Relationship**: free text, for example "Brother-in-law to Fito, manages textile warehouse".
- **Age / Timeline**: for example "10 in 1986, 45 in 2021".
- **Gender**: Male, Female, Non-Binary or Other, or left blank. It sits beside Age / Timeline.
- **Physical Description**: how they look, for example "Tall, lean, weathered hands, always wearing a faded denim jacket".
- **Traits**
- **Backstory / Motivation**

The ⓘ beside each role picker explains the role, and clicking it opens that term in the Glossary. A collapsed bio shows its roles, for example "FITO · Deuteragonist (Foil)".

### Script characters and your own additions

DraftLine reads the character cues in your script. Anyone who speaks but has no bio appears under **Missing bios**; click a name to start their bio. You can also add bios yourself with **+ Add Character**, for characters who haven't spoken yet or never do. Filter, sort A–Z, or move bios up and down with ↑ ↓.

**Populate Bio** (top of the Bios tab, beside expand and close) reads how your script introduces each character, the standard way: \`MARJORIE (30s)--warm-dark skin, in a blue and white server's outfit\`. It puts the age (\`30s\`, \`early 40s\`, \`mid-40s\`, \`50-something\`…) in **Age / Timeline** and the short description after it in **Physical Description**, stopping where the description turns into action (\`…, drags a suitcase\`) or the sentence ends. It sets **Gender** from the most direct clue first: a word that names them, just before the name or in their description (\`her female FRIEND (45)\`, \`SANDRA (late-40s)--petite, amber-skinned woman…\`, \`THEO (20s), her brother\`), and otherwise the pronouns in the introduction and the sentence after it (\`NEWS REPORTER (40s)--fills the frame. She's a striking woman\` is Female). A pronoun for someone else in the scene ("looks up at him") doesn't outweigh a clear description. Evenly mixed pronouns, or none, leave it blank, and "they" never sets it. Only empty fields are filled: anything you've typed or picked is never changed, so clicking it again is safe. Speaking characters the script introduces who don't have a bio yet get one. A note says what it did, with **Undo**.

**Rename** changes a character's name everywhere at once: cues, dialogue and action mentions, the Scene Board, the Story Bible and other bios. It shows a review first and is one undo step.

**Rename** and the ↑ ↓ arrows appear when you point at a bio or Tab to it, and stay showing while a bio is open and on touch screens.

### Dialogue

The **Dialogue** tab ({{key:Alt+T}}) gathers every line one character speaks, in script order, with its scene and page. Pick a character at the top: they're listed by how many lines they speak. In a cast of more than 15, only the 12 biggest speakers show, followed by **+N more**; click it to see everyone (and **Show fewer** to fold the list again). DraftLine remembers which you chose, and the character you've picked always stays visible. You can edit lines right there (changes go straight into the script), filter the lines, show the line before each speech for context (**Cue context**), and jump to any line in the script with **Go ↗**. Nothing is picked when you open it. Picking a character also highlights their speeches in the script, scrolls to their first line, and shows a stepper in the status bar, **MARIE · 1 of 8**: step through their speeches with ‹ › (or {{key:Alt+Down}} / {{key:Alt+Up}}), click the name for a list of every speech, and clear the filter with ✕ or \`Esc\`. The stepper is the filter's only control: nothing covers the page.

Above the lines are the character's totals: lines, words, scenes and average words per line, plus **Monologues** (speeches over five printed lines or 60 words) and **Cadence**: **Fast / Banter** under 8 words a line, **Expository** over 20, **Balanced** in between.

Click the **monologues** count to show only that character's monologues, each tagged with its length (**Monologue · 7 lines**); **Go ↗** jumps to one in the script. Click the count again (or its ✕), or pick another character, to see every speech. Long speeches are often the point of a scene, so nothing is flagged in the script or the status bar.

## Scene Board & Pacing

The **Scene Board** (formerly the Beat Board; **Board** or **Split** view) lays the story out as index cards in act columns.

### Acts and cards

- Switch between **3 Acts** ({{board.columns.3}}, with a Midpoint divider in Act 2) and **4 Acts** ({{board.columns.4}}). Switching never moves or loses a card. It's the same setting as the act switch in Notes, so it also splits or joins Act II of the Synopsis and Treatment (see Synopsis & Treatment).
- Each card has a headline, a synopsis and colour tags: {{board.tags}}. Click a tag in the legend to show only those cards.
- **Value Shift** (the **+/−** button on a card) records how the scene's emotional charge turns: **+ / −** (a setback), **− / +** (a small win or insight), or **+ / +** and **− / −**, which are marked as warnings because the scene doesn't turn. It's saved with the project.
- **Analyze Value Shifts** (beside Import Scenes) reads every scene and suggests its Value Shift. It compares the opening quarter of the scene's Action and Dialogue with the closing quarter: calm, help and agreement count as **+**; threats, obstacles and tension as **−**, and at the end, interruptions, weapons, violence, sudden exits and discoveries count double. The list shows each scene's number, slugline, the suggested shift and the card's current one. Hover a suggestion to see the words it's based on; **weak** means the scene gave little to go on. ✓ sets one card, **Apply to All Cards** sets every linked card (with Undo). Scenes without a card need **Import Scenes** first. It's a word-level reading, so treat it as a second opinion.
- **+ Add Card** adds a card to a column. Cards you add are your own beats, not tied to the script, so you can outline the story on the board before you write a page. Drag cards by their grip to reorder them or move them between acts.
- The number beside a card's grip is its place on the board. When a headline starts with that same number ("1. INT. STATION SIX - NIGHT" on card 1), the board doesn't repeat it: the card shows **1** beside **INT. STATION SIX - NIGHT**. It's still in the saved title (and the outline exports); if the card moves, the number shows again.
- In **Split**, act columns stay at least wide enough to read, even with Story Bible or Characters open; when they don't all fit, scroll the board sideways. Headlines wrap between words, never in the middle of one.

### Linking cards to scenes

**Import Scenes** fills the board from your script, one card per scene, linked to that scene:

- **Auto-Distribute…** places scenes by page: about {{board.targets.3}} for 3 acts, or {{board.targets.4}} for 4 acts. While the cards sit exactly where it put them, a note above the board says the pacing badges are measuring those page targets, not your structure; move a card, or set real act breaks with Manually Assign, to measure your own.
- **Manually Assign…** lets you say which scenes belong to each act (for example 1–12, 13–40, 41–55). The boxes open with your board as it is now (when every scene has a card), otherwise with the Auto-Distribute split. Nothing moves until you **Apply**.
- **Clear Board…** removes every card (the script isn't touched), with Undo. Use it when you'd rather start the board over.

Running Import Scenes again keeps your linked cards and your edits to them: they just move to their new acts, and new scenes get new cards. Your own cards stay where they are.

Import Scenes works one way, from the script to the board. It never turns your own beat cards into scenes and doesn't match them to scenes you write later, so a beat you've since written can be deleted or kept beside its scene card. Only linked cards move scenes in the script.

Moving a linked card also moves its scene in the script (one undo step). A card stays linked when you rename or retype its scene heading: if the heading comes back as a new line in the same place, the card finds it again. It also keeps its link when you replace the script with **Load into Editor**, as long as the card's title is still the generated "12. INT. HOUSE - NIGHT" one or the scene is in the same place between its neighbours. A card shows **Scene removed** only when its scene is really gone.

### Pacing distribution

Once cards are linked to scenes (your own beat cards don't count), each act column shows how many pages its scenes add up to and what share of the script that is, for example "24 pgs · 25%". An arrow appears when an act runs more than {{board.tolerance}} points away from its usual share: **↑** when it runs long, **↓** when it runs short (3 acts: {{board.targets.3}}; 4 acts: {{board.targets.4}}). Hover the badge for details.

### Outline export

The Scene Board's **Export Outline** downloads the board as a **Fountain Outline**, **Markdown**, or a **Spreadsheet** (.csv, named "Title_Scene_Outline.csv") with one row per card: scene number, act, heading, summary, tags, Value Shift and page. The same three are in **File ▾ → Export Planning & Production**. In the spreadsheet, a card that isn't linked to a scene takes its number from its title ("13. INT. KITCHEN") or, failing that, its place in the outline, and the Heading column never repeats the "13. " prefix.

## Production & Planning

**Plan** (the **Write | Plan** switch in the top bar) turns the script into a production breakdown and a stripboard, for writer-directors getting ready to shoot. Everything that comes from the script is worked out from it each time you look, so there's nothing to keep in step: rewrite a scene and its breakdown follows.

### Write and Plan

- **Write** is the screenplay editor, with **Page**, **Split** and **Board** (and **Shoot**, a preview of a planned feature), **Focus**, **Story Bible** and **Characters** on the right of the top bar. In **Plan** those same places hold **Breakdowns | Stripboard | Budget**, **Collapse All / Expand All** (on the Stripboard, **+ Shooting Day**; on the Budget, **+ Cost**); the title, **Write | Plan**, **File ▾**, **Snapshot** and **⋮** stay put. On a smaller screen Plan's view switch turns to icons and its tools then move into **⋮**, the same way Write's do; the scene filter moves above the scenes, as Write's Element picker and B / I / U / S move above the script.
- The title, the Projects library, **File ▾**, **Snapshot** and the ⋮ menu (About, User Guide) stay in both.
- Switching never loses anything. Your script stays exactly as it was, unsaved typing included, and it keeps saving. Coming back to Write puts the script and the Scene Board where you'd scrolled them.
- **Write** on a breakdown card, or a click on a strip, takes you back to Write at that scene.

### Planned features

A few places in the app show what's planned next. **Shoot** (after Board) and **⋮ → Co-Write…** (in Write) each open a short note about the planned feature and a **Close** button. Nothing is built behind them yet: opening one doesn't change your view, your script or your project. Shoot is planned for DraftLine Pro, a future optional upgrade; Co-Write as a future optional hosted service. Everything DraftLine does today stays free. (**Table Read**, the **shooting schedule** and the **Budget**, once previews here, are now part of DraftLine Core: see Table Read, Shooting schedule and Budget.)

### Finding scenes

On **Breakdowns** and **Stripboard**, the top bar holds a scene filter: **Find scenes…**, **INT | EXT** and **DAY | NIGHT**. On smaller screens it sits at the top of the Plan page instead.

- **Find scenes…** matches a heading or location (\`Bouchard\`), a speaking character (\`Tati\`), or a scene number on its own (\`32\` finds scene 32 only). Capitals and accents don't matter.
- **INT | EXT** and **DAY | NIGHT** narrow it further. An INT./EXT. scene counts as both, and CONTINUOUS takes the light of the scene before.
- While anything is set, the top bar shows **5 of 53 scenes** with ✕ to clear it, and the line above the scenes counts what's showing (**5 of 53 scenes · 7 7/8 of 98 5/8 pages**). On a smaller screen, where the filter sits right above that line, it shows only the ✕, so the count isn't said twice.
- The filter only hides scenes from view: nothing is changed or reordered, and **File ▾ → Scene Breakdown** and **Reports** still cover the whole script. It stays on as you switch between Breakdowns and Stripboard, and clears when you open another script.

### What comes from the script

- **Scene number and slugline**: every scene heading, numbered in script order.
- **INT / EXT**: from the start of the heading, as written: INT, EXT, INT/EXT or EXT/INT. A combined heading is coloured by the side it leads with: INT./EXT. (and I/E) as an interior, EXT./INT. as an exterior.
- **Day or night**: from the part after the location that holds a day or night word, so \`NEXT DAY\`, \`FOLLOWING NIGHT\`, \`LATER THAT DAY\` and \`DAY - CONTINUOUS\` all read. DAY, MORNING, AFTERNOON, DAWN and SUNRISE are day; NIGHT, EVENING, DUSK and SUNSET are night. CONTINUOUS, LATER and MOMENTS LATER take the light of the scene before. The stripboard's D/N column shows the result as DAY or NIGHT; a heading without one is marked **DAY/NIGHT?**.
- **Modifiers**: anything in parentheses — \`(FLASHBACK)\`, \`(DREAM)\`, \`(MOVING)\` — is shown as a tag beside the location and never hides the time of day (see Scene headings: formatting tips).
- **Page eighths**: each scene's length in eighths of a page, the way a call sheet counts it: **6/8**, **1 2/8**. It's measured from the lines the scene takes on the page (a page is {{plan.pageLines}} lines), and every scene counts as at least 1/8.
- **Cast (Speaking)**: everyone with a line in the scene, from the character cues (extensions like (V.O.) and (CONT'D) are left off). Each character gets a **cast number**, as on a call sheet: 1 is the character with the most lines in the script, then 2, 3 … Once you add a shooting day the numbers are fixed, as a production needs them to be: see Shooting schedule.

### Breakdowns

One card per scene: **number · slugline · INT/EXT and DAY/NIGHT badges · length in eighths**, the speaking cast as pills, and eight categories you fill in: **Background / Extras**, **Props & Set Dressing**, **Wardrobe**, **Hair & Makeup**, **Vehicles**, **Stunts**, **Special Effects** and **Visual Effects** (four across, two rows, on a wide screen). **Production Notes** takes anything else: permits, locations to scout, a stunt to rehearse. The ▾ folds a card.

- **Adding.** Click **+ Add** in a category and type. What's already in the project in that category is suggested as you type, with the scenes it's in (**sc 4, 12**), including things no scene uses any more. Pick one with the arrow keys and \`Enter\`, or tap it, and this scene uses that same item. \`Enter\` on its own adds what you typed (commas add several at once); a name that's already in the project is the same item. To keep a separate one with the same name (a second Black SUV), choose **+ New “…”**. Nothing is added until you press \`Enter\` or pick: \`Esc\`, or clicking elsewhere, leaves what you typed unadded. The × on an item removes it from this scene only.
- **Deleting a typo.** Items no scene uses stay in the suggestions for later. One you don't want (a typo, an accidental entry) has a trash can in its row: click it to delete it from the project. {{key:Ctrl+Z}}, still in the field, brings it back.
- **Enter once, use everywhere.** An item is one thing however many scenes need it: rename it once and every scene shows the new name.
- **An item's card.** Click an item for its card:
  - **Element** (every scene): its **name** (press \`Enter\` to rename it everywhere: **Press Enter to rename** shows until you do; if a scene already has another item with that name, it says so and leaves it as it was) and its **category**. Moving an item used in several scenes asks first (**Move everywhere**).
  - **In scene N**: this scene's own **Qty** and **Note** (another scene keeps its own; \`Enter\` or moving to another field confirms). A quantity shows on the item: **Ferry passengers ×20**.
  - **Used in**: the scenes that need it (click one to go there) and their shooting days.
  - \`Esc\` closes the card and keeps nothing you hadn't confirmed (an open dropdown closes first). Clicking outside keeps the quantity and note, and tells you if a new name wasn't confirmed.
  - **Separate here** gives this scene its own copy, apart from the others. **Merge into…** joins it with another item of the same category; where a scene had both with different quantities, you choose which one stays, and notes are kept side by side. **Remove from scene**, and **Delete everywhere…** (asks first).
- **Items from before.** Projects made before the eight categories convert by themselves. Anything that was in the old **Wardrobe & SFX** list starts in Wardrobe, and anything in **Vehicles & Stunts** in Vehicles; its card says so, so you can pick the right category or click **That's right**.
- Every change is one step that {{key:Ctrl+Z}} undoes.

A script with more than 10 scenes opens Breakdowns with every card folded, so you see the list of scenes first: open the ones you're working on, or click **Expand All**. Shorter scripts open with every card open. After that, Breakdowns stays the way you leave it as you go back and forth between Write and Plan, until you open another script.

### Stripboard

Every scene as one strip, in script order, coloured the standard way: **INT. DAY** white, **EXT. DAY** yellow, **INT. NIGHT** blue, **EXT. NIGHT** green (grey when the heading has no day or night). Each strip shows the scene number, INT/EXT, location, time of day, length in eighths and the cast numbers of who speaks. The legend at the top counts scenes, pages and strips of each colour.

### Shooting schedule

The Stripboard is also where you plan the shoot. Until you add a shooting day it stays exactly as above.

- **+ Shooting Day** (in the top bar, on the Stripboard) adds a day. The first one switches the Stripboard to **Schedule**, and **Script | Schedule** appears at the right of the summary line, so you can go back and forth. DraftLine remembers your choice for each project on this device.
- **Schedule** shows the same strips grouped by day: **DAY 3 · Tue 12 May · 4 2/8 pgs**, then that day's scenes in shooting order, then **Unscheduled** (every scene not on a day yet, in script order; a scene you write later starts here).
- **Moving a scene.** Each strip has a handle (⋮⋮) on its left. Drag it onto a day, or click it for **Move to Day…**, **Unscheduled**, **Move Up** and **Move Down**. With the handle or the strip focused, {{key:Alt+Up}} / {{key:Alt+Down}} move the scene one place, across into the next or previous day at the edges. While the scene filter is on, dragging is off (you'd be dropping between hidden scenes); the handle's menu still works.
- **Clicking a strip** opens the scene in Write, in both views, as it always has.
- **A day's details.** Click a day's header. At the top: its **date** (and **Date the days after**, one a day from there, skipping weekends if you like) and a **page target** for every day. Then any notes, its cast with Day-Out-of-Days codes, the places it uses, what its breakdowns need (each item once, with every scene's quantity and note beside it, never added up), a day note, and **Earlier**, **Later** and **Remove Day**. Point at a cast code, or tap or click it, for what it means: **SW** start · work (their first day), **W** work, **WF** work · finish (their last day), **SWF** start · work · finish (their only day), **H** hold (not working that day, but between their first and last, so still booked). Removing a day sends its scenes back to Unscheduled; removing the last one takes the Stripboard back to how it was before.
- **Notes, never errors.** A dot on a day's header marks something worth a look: more pages than the target (only when you've set one), day and night scenes on the same day, or three or more different places (possibly more than one location: one property can hold several sets). They're hints; nothing stops you.
- **Script view** keeps the script's order and adds a quiet **D3** in the slugline cell of each scheduled scene.
- **Cast numbers stay put.** The first shooting day fixes everyone's cast number. A character who appears later gets the next free number, and **Rename** keeps a character's number. Nothing is renumbered unless you ask: on the Stripboard, **⋮ → Renumber Cast…** asks first, then numbers everyone again by lines (it's for the whole project, not one day). {{key:Ctrl+Z}} undoes it.
- **Undo.** Every schedule change is a step in the same undo history as your writing: {{key:Ctrl+Z}} takes back one move at a time. The schedule never changes your script: it's an order of scenes kept beside it, saved with the project.
- If a scene on a day leaves the script (its heading deleted or turned into action), it stays on its day, hidden, in case you undo. The summary line says so, with **Remove from the schedule** to clear it on purpose.
- The same project open in two tabs or windows is safe: see Storage, sync & offline.

### Budget

**Budget** (in Plan, after Stripboard) works out what the production could cost from what's already in the project: the cast, your breakdowns, the filming locations and the shooting schedule. Opening it changes nothing; the budget is only saved once you enter something. It's a planning estimate, not accounting: it doesn't track what's actually spent, pay anyone or compare actual costs with the budget.

**Making one.** Open **Plan → Budget**: every speaking character (Cast), every breakdown item (by its category) and every filming location is already listed. Give each a rate; add your own costs (crew, equipment, catering…) with **+ Cost**. **Breakdowns** supply what's needed and how many (each scene's quantity); the **Stripboard**'s shooting days supply the days: who works which day, what's used on which day, how many people a day needs. Change either, and the Budget follows.

- **Price by typing a rate.** Every item the script and breakdowns need is listed under its section (Cast, Background / Extras, Props & Set Dressing, Vehicles, Locations and so on), with how it's counted in **Basis**, in a few words (**2 units · reusable**, **45 person-days**, **Not scheduled**; the full account is in the item's details). Type a **Rate** and press {{key:Enter}}; the **Total** follows. An item without a rate shows **Add rate** and a dash; **0** is a real price (it's free), not a missing one. A priced item that adds nothing yet (its scenes aren't on a shooting day, for example) shows a muted total, and its **Basis** says why.
- **The first amount asks for a currency**, suggested from your browser's region and never set without asking. **Cancel** saves nothing. Changing the currency later asks first and converts nothing: 150.50 stays 150.50. A currency that can't hold an amount exactly (yen has no cents) is refused, naming the costs in the way.
- **A rate that can't be read is never saved over a good one.** {{key:Enter}} shows what's wrong; leaving the field or {{key:Esc}} puts the saved amount back. Emptying the field changes nothing (**Clear rate** in the item's details takes a rate off).
- **Click an item's name** for its details: how it's costed (**Flat fee**, **Per unit**, **Per day**, **Per unit per day**, **Per week**, **Per unit per week** or **Per person-day**), its quantity (from the breakdowns, or entered; **Reusable** counts the most in one scene, **Used up** adds every scene's), its days (the days it's used, first to last day, all shooting days, or entered), weeks (5 or 7 days, prorated or rounded up), holds for cast, and a note.
- **+ Cost** (in the top bar, or under a section) adds a cost of your own, such as crew or equipment. Empty sections appear once they have something.
- **Filming locations.** A *scripted place* is where a scene happens in the story (HARBOR, from the slugline); a *filming location* is the real place you'll shoot (Port de Fécamp). One filming location can stand in for several scripted places, and its days are the days any of them is shot. Under Locations, **+ Filming location** adds one (**+ Cost** there is an ordinary cost, such as permits). **N scripted places without a filming location** opens the list of those places, each with its number of scenes: click one to choose or add its location. Filming locations are never made from sluglines on their own.
- **Contingency and fees.** Below the sections: the subtotal, a **Contingency** percentage, and any **Fee or tax** (a fixed amount, or a percentage of the subtotal or of the subtotal plus contingency).
- **Total, Estimated total or Partial total.** The summary line says which: **Partial** while rates, quantities or days are missing or scenes aren't scheduled (**N items without a rate** shows only those), **Estimated** when some days are planned rather than scheduled (without a schedule, enter **Planned shooting days**). A partial total is never shown as a full budget.
- **Review.** When an element with a cost is merged or deleted in Breakdowns, or a priced character renamed, its cost waits for review (not included in the total) until you choose: keep both, keep it as your own cost, relink it, or remove it.
- **From Breakdowns.** An element's details show its cost on one line, **Budget: $30.00 · Open**, which goes to its row.
- Every change is one step of undo. The budget is saved with the project, like the rest of Plan.
- **Export.** **File ▾ → Export Planning & Production → Budget** (see Budget report and spreadsheet, under Export & Deliverables). Exporting only reads the budget: nothing is saved or changed.
- **What it doesn't do.** One currency per budget, with no conversion; no per-scene choice of filming location (a scripted place shoots at one location); no expense tracking, invoices, payroll or actual-versus-budget comparison.

### Reports

**Reports** (**⋮ → Reports**, in Write or Plan; the status bar shows **Plan · Reports**) shows your script in numbers, worked out fresh each time:

- **Scenes**: every scene with its INT/EXT, time of day, page, length in eighths and who speaks in it.
- **Characters**: speeches, dialogue lines as printed, words, how many scenes, which pages, and their share of all the dialogue.
- **Locations**: each place with its scenes and total screen time. Click one to list its scenes.
- **Script**: pages, scenes, words, speaking characters, dialogue vs action, interiors and exteriors, day and night, the average and the longest scene.

Click a column heading to sort. Click a scene to open it in Write, or a character to see all their lines there (the Dialogue spotlight). **.csv** downloads the report you're looking at as a spreadsheet.

### Where planning is saved

Your lists and notes are saved with the script, inside the project, and kept by everything that keeps the project: the browser library, a linked folder, **Backup Project** (.draftline) and **Snapshots** (restoring a snapshot puts its breakdowns back too). They're kept per scene, so they stay with a scene when you rename its heading or move it. Scripts and backups from before Plan existed open as usual, with empty breakdowns. **Export Breakdown** downloads a spreadsheet (.csv, named "Title_Breakdown.csv") with one row per scene: number, slugline, INT/EXT, day or night, eighths, page, speaking cast, each list and the notes.

## Export & Deliverables

### Formats

- **.draftline**: DraftLine's own format, holding the complete project. Use **Backup Project**, or link a folder (above), to keep and move scripts with nothing lost.
- **.fountain**: plain-text screenplay format, readable by Highland, Slugline, WriteSolo, Fade In and many others.
- **.fdx**: Final Draft's format, for sending to Final Draft users and productions (see Final Draft (.fdx), below).
- **Scene outline**: a Fountain Outline, Markdown, or a Spreadsheet (.csv), from the Scene Board.
- **Breakdown**: **File ▾ → Export Planning & Production → Scene Breakdown**, in Write or Plan, a spreadsheet (.csv) of every scene's breakdown (see Production & Planning).
- **Budget (PDF and .csv)**: **File ▾ → Export Planning & Production → Budget** (see below).
- **Story Bible (PDF)**: **File → Story Bible** turns Story DNA, Story Notes and Character Bios (any or all of them) into a formatted dossier headed with the title, author and "Story Bible & Project Dossier", each section starting on a new page. Choose **Save as PDF** in the print dialog; the file is named "<Title> - Story Bible". Story Notes go in this order: Logline, Tone, Pitch, Timeline, Synopsis, then the Treatment by act. Of your own note cards, only those with "Note" in the title are included ("Note: Haiti 1986", "Note Revisions"); research questions and brainstorms stay in DraftLine, and the Scratchpad never goes. Only characters with something in their bio are included.

Each script export (.fountain, .fdx, .draftline, and the print dialog) is confirmed in a small note in the bottom-right corner that closes itself after 8 seconds; point at it to keep it open. At most once every two weeks it adds a line about supporting DraftLine on Ko-fi or Patreon. **Don't show again**, or closing the note while that line is showing, turns it off for good in this browser.

### Budget report and spreadsheet

Both come from **File ▾ → Export Planning & Production**, in Write or Plan, and show exactly what Plan → Budget shows, with the same figures and the same words. Exporting reads the budget and changes nothing. Both are greyed out when there's nothing to budget yet (no cast, breakdown items, filming locations or costs) or when the budget was made with a newer version of DraftLine. A budget without rates, or without a currency yet, can still be exported, as a costing worksheet to fill in.

- **Budget (.pdf)** opens **Export Budget (PDF)**: **Summary** (about a page: the total and what's still missing, each category's amount, contingency, fees and taxes) or **Detailed** (the summary, then every item with its method, basis, rate and amount, category by category, then the costs waiting for review, listed apart, and the **Calculation notes**). Choose **Save as PDF** in the print dialog, on A4 or Letter paper; the file is named "<Title> - Budget Summary" or "<Title> - Budget". The report says **Total**, **Estimated total** or **Partial total** as the Budget does, never shows an unpriced item as 0, and prints in black and white. On the detailed pages a small line at the top gives the title and the currency, and a category that runs onto the next page says "(continued)".
- **Budget (.csv)** downloads "Title_Budget.csv": one row per budget item, then a row for the contingency and each fee or tax, with their basis. Columns: Row Type, Category, Item, Source, Costing Method, Quantity, Quantity Rule, Days, Days Rule, Person-Days, Weeks, Week Rule, Rate, Rate Per, Amount, Excluded Amount, Currency, Budget Status (Total, Estimated total or Partial total), Status, Warnings, Basis and Note. There are no subtotal or total rows, so the spreadsheet's own sum of **Amount** is the Budget's total; a cost waiting for review has its amount in **Excluded Amount** only. An unknown amount is blank; a free one is 0. Amounts are plain numbers with a point for decimals and as many decimals as the currency has (1250.50; yen 1250). If Excel shows them as text in a region that uses a decimal comma, open the file with **Data → From Text/CSV** and choose a locale that uses a point (Google Sheets reads them as they are). Text that starts with =, +, - or @ is kept as text (with a leading ') so a spreadsheet never runs it as a formula.

### Final Draft (.fdx)

**File → Final Draft** opens **Export Final Draft** before the file downloads. **Include margin notes (as Final Draft Script Notes)** puts each margin note on its line as a Final Draft Script Note, so a Final Draft user sees it in their Notes. It's off by default, because margin notes are your private notes: leave it unchecked when the script goes to readers, contests or productions. Only open notes are exported; resolved notes always stay out (Backup Project and snapshots still keep them). The choice is saved with the script. Opening an .fdx brings its Script Notes in as margin notes.

**What doesn't carry over to Final Draft:**

- **Scene numbers** like 12A, 12B or numbers locked in Final Draft. DraftLine numbers scenes 1, 2, 3… in order, so an exported script is renumbered and an imported one comes in renumbered.
- **Shots, act breaks and other special elements.** Final Draft's Shot, New Act, End of Act, Lyrics and Cast List come in as Action, with their text kept.
- **Final Draft's own settings.** Its SmartType lists, page layout, element settings, revision colours and marks, and its All Caps display style aren't read when you open an .fdx, and an exported .fdx opens with Final Draft's standard settings.

### Opening and importing

- **File → Open…** ({{key:Ctrl+O}}) reads \`.fountain\`, \`.fdx\`, \`.docx\`, \`.txt\` and \`.draftline\` files. Fountain and Final Draft files open as a new script (your others stay in Projects); Word and text files go through the importer first, so you can check how each line was read.
- **File → Import…** takes a Word document (\`.docx\`), a Final Draft file, a Fountain or plain-text file, or a script pasted from Google Docs or a PDF. Drop the file on the dialog or choose it. DraftLine detects each element and shows the result line by line before anything changes. In Word, each paragraph is one line and empty paragraphs are blank lines; a Shift+Enter line break stays a line break. **Join wrapped lines** repairs lines broken by a PDF. You can add the import after your current script instead of starting a new one. Older \`.doc\` files need saving as \`.docx\` first.

### Printing and PDF

**File → Print Script…** ({{key:Ctrl+P}}) prints exactly what the editor shows: Courier Prime 12 pt, standard margins and the same page breaks, including \`(MORE)\` and \`(CONT'D)\` where a speech carries over to the next page. The title page prints first, unnumbered, and page numbers start on page 2. Choose **Save as PDF** in the print dialog for a PDF, or use **File → PDF** (.pdf, below) to download a ready-made one without the dialog. Margin notes, highlights and the Midnight page colour never print.

**File → PDF** makes the PDF inside DraftLine instead of through the print dialog, and downloads it straight away: Courier Prime embedded, US Letter, the same page breaks as the editor (including \`(MORE)\` and \`(CONT'D)\`), page numbers from page 2 and your title page first. It's the same file on every computer, and you can keep writing while it's made. Characters Courier Prime can't show print as "?", and DraftLine tells you how many; the title uses Courier Prime even if you picked another title font (Print Script… keeps that font).

**Scene numbers.** **File → PDF** first opens **Export PDF** with one choice: **Include Scene Numbers (Production Draft)**. Leave it unchecked for a spec script, contests and anyone you're sending it to read: the sluglines go out clean, with no number in either margin. Check it for a production draft, and each scene heading gets its number in both margins. Then **Download PDF**. The choice is saved with each script, and **Print Script…** ({{key:Ctrl+P}}) follows it without asking. The editor always shows scene numbers while you write.

## Editor Secrets

A few small surprises DraftLine keeps up its sleeve. None of them changes your script, and none of them ever prints.

### Spec Stamp

Tick **Spec stamp** in the Title Page dialog for a faded crimson stamp across the title page, tilted {{curiosities.stampAngle}}: {{curiosities.stampText}} It shows on screen only, and DraftLine remembers whether it's on.

### Chili Palmer

A brand-new script's title page starts blank, with **{{curiosities.defaultAuthor}}**, a 555 number and a Palmer Films address showing faintly as placeholders, in homage to *Get Shorty*. They're never saved or printed. Save the Title Page with your own name and contact once, and every new script starts with yours instead.

### Writing pace milestones

A small note pops up in the corner of the window, once per session, when your own typing gets you there:

- **{{curiosities.wordGoal}} words** written this session: {{milestones.words500}}
- **Late at night**, finishing a sentence between {{curiosities.lateNight}}: {{milestones.lateNight}}
- **Page {{curiosities.page90}}**: {{milestones.page90}}
- **Page {{curiosities.page120}}**: {{milestones.page120}}

### Film Noir mode

Press {{curiosities.noirCombo}} or select **{{curiosities.noirGenre}}** under Story DNA → Genre to transform the workspace into 1940s monochrome complete with blind shadows, vintage grading, and ambient rain audio. Press \`Esc\` to exit.
`,M=[`Esc`,`Enter`,`Tab`];function N(e,t={},{shortcuts:n=null}={}){let r=[];return{text:String(e||``).replace(/\{\{\s*([^{}]+?)\s*\}\}/g,(e,i)=>{if(i.startsWith(`key:`)){let e=i.slice(4).trim();return n&&!n[e]&&!M.includes(e)&&r.push(i),`\`${e}\``}return Object.prototype.hasOwnProperty.call(t,i)?t[i]:(r.push(i),e)}),missing:r}}var P=e=>String(e||``).normalize(`NFD`).replace(/\p{M}/gu,``).toLowerCase(),F=e=>P(e).replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``);function I(e){let t=[],n=/`([^`]+)`|\*\*([^*]+)\*\*|\*([^*\s][^*]*?)\*/g,r=0,i;for(;i=n.exec(e);)i.index>r&&t.push({t:`text`,v:e.slice(r,i.index)}),i[1]==null?i[2]==null?t.push({t:`i`,v:i[3]}):t.push({t:`b`,v:i[2]}):t.push({t:`code`,v:i[1]}),r=n.lastIndex;return r<e.length&&t.push({t:`text`,v:e.slice(r)}),t}var L=e=>I(e).map(e=>e.v).join(``);function R(e){let t=[],n=[],r=null,i=()=>{n.length&&t.push({type:`p`,text:n.join(` `)}),n=[],r&&t.push(r),r=null};for(let t of e){let e=t.trim(),a;e?(a=/^[-*]\s+(.*)$/.exec(e))?((n.length||r?.type!==`ul`)&&i(),r??={type:`ul`,items:[]},r.items.push(a[1])):(a=/^(\d+)[.)]\s+(.*)$/.exec(e))?((n.length||r?.type!==`ol`)&&i(),r??={type:`ol`,start:Number(a[1]),items:[]},r.items.push(a[2])):r?r.items[r.items.length-1]+=` ${e}`:n.push(e):i()}return i(),t}function z(e){let t=String(e||``).replace(/\r\n?/g,`
`).split(`
`),n=``,r=[],i=[],a=r,o=null,s=new Set,c=e=>{let t=F(e)||`section`;for(let n=2;s.has(t);n+=1)t=`${F(e)}-${n}`;return s.add(t),t},l=()=>{a.target&&(a.target.blocks=R(a))};for(let e of t){let t=/^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(e);if(!t){a.push(e);continue}let s=t[1].length,u=t[2].trim();if(l(),s===1)n=u,a=r;else if(s===2)o={id:c(u),title:u,blocks:[],topics:[]},i.push(o),a=[],a.target=o;else{let e={id:c(u),title:u,blocks:[]};o||(o={id:c(`General`),title:`General`,blocks:[],topics:[]},i.push(o)),o.topics.push(e),a=[],a.target=e}}return l(),{title:n,intro:R(r.target?[]:r),chapters:i}}var B=e=>e.type===`p`?L(e.text):e.items.map(L).join(` `);function V(e,t){let n=P(t).split(/\s+/).filter(Boolean);if(!n.length)return{chapters:e.chapters,count:null};let r=e=>n.every(t=>e.includes(t)),i=0,a=[];for(let t of e.chapters){let e=P(`${t.title} ${t.blocks.map(B).join(` `)}`),n=P(t.title),o=t.topics.filter(e=>r(P(`${n} ${e.title} ${e.blocks.map(B).join(` `)}`))),s=t.blocks.length>0&&r(e);(o.length||s)&&(i+=o.length+ +!!s,a.push({...t,blocks:s?t.blocks:[],topics:o}))}return{chapters:a,count:i}}function H(e,t){let n=P(t).split(/\s+/).filter(Boolean);if(!n.length||!e)return[{v:e,hit:!1}];let r=[...e],i=r.map(e=>P(e)),a=i.join(``),o=[];i.forEach((e,t)=>{for(let n=0;n<e.length;n+=1)o.push(t)});let s=Array(r.length).fill(!1);for(let e of n){let t=a.indexOf(e);for(;t>=0;){for(let n=t;n<t+e.length;n+=1)s[o[n]]=!0;t=a.indexOf(e,t+e.length)}}let c=[];return r.forEach((e,t)=>{let n=c[c.length-1];n&&n.hit===s[t]?n.v+=e:c.push({v:e,hit:s[t]})}),c}var U=e=>String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`),W=e=>I(e).map(({t:e,v:t})=>e===`b`?`<strong>${U(t)}</strong>`:e===`i`?`<em>${U(t)}</em>`:e===`code`?`<code>${U(t)}</code>`:U(t)).join(``),G=e=>e.map(e=>e.type===`p`?`<p>${W(e.text)}</p>`:`<${e.type}${e.type===`ol`&&e.start!==1?` start="${e.start}"`:``}>${e.items.map(e=>`<li>${W(e)}</li>`).join(``)}</${e.type}>`).join(`
`),K=`DraftLine - User Guide`;function le(e=[]){return e.filter(e=>!(e.type===`p`&&/`F1`/.test(e.text)))}function ue(e,{version:t=``,title:n=K}={}){let r=[`<h1>${U(e.title)}</h1>`,t?`<p class="ver">DraftLine ${U(t)}</p>`:``,G(e.intro),`<nav><ol>${e.chapters.map(e=>`<li>${U(e.title)}</li>`).join(``)}</ol></nav>`,...e.chapters.map(e=>[`<h2>${U(e.title)}</h2>`,G(e.blocks),...e.topics.map(e=>`<h3>${U(e.title)}</h3>\n${G(e.blocks)}`)].join(`
`))].join(`
`);return`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${U(n)}</title>
<style>
  @page { margin: 0.8in; }
  body { font: 11pt/1.5 -apple-system, "Segoe UI", Inter, Helvetica, Arial, sans-serif; color: #111; max-width: 7in; margin: 0 auto; }
  h1 { font-size: 22pt; margin: 0 0 4pt; }
  .ver { color: #666; margin-top: 0; }
  h2 { font-size: 15pt; margin: 22pt 0 6pt; padding-bottom: 3pt; border-bottom: 1px solid #ccc; break-after: avoid; }
  h3 { font-size: 12pt; margin: 14pt 0 4pt; break-after: avoid; }
  p, li { orphans: 3; widows: 3; }
  ul, ol { padding-left: 20pt; }
  code { font: 10pt "Courier Prime", "Courier New", monospace; background: #f1f1f1; padding: 0 3px; border-radius: 3px; }
  nav ol { columns: 2; }
</style></head><body>
${r}
</body></html>`}var de={acts:{structures:C,default:4,cards:[`Synopsis`,ee.label],labels:Object.fromEntries(C.map(e=>[e,w(`synopsis`,e,null).map(e=>e.label)])),treatmentHeadings:Object.fromEntries(C.map(e=>[e,w(`treatment`,e,null).map(ie)]))},notes:{sections:b,fixedCardsAfter:v},board:{structures:i,tags:n,pacingTargets:r,pacingTolerance:7},characters:{primaryRoles:ne,secondaryRoles:se.filter(e=>e.id!==`none`),fields:oe},dna:{questions:_,conflictTypes:T,plotDevices:f,defaultDevices:D},glossary:{sections:h},shortcuts:a,elements:k,canvasThemes:O,density:{lineLimit:4},lock:{combo:p},sync:{snapshotDir:te},colors:{accent:`#c8553d`,text:`#e9e7e2`,muted:`#9a9890`,"tag-plot":`#c8553d`,"tag-subplot":`#3d7cc8`,"tag-character":`#3f9a6b`,"tag-theme":`#8a5cc8`},curiosities:{stamp:{text:l,angle:-18},defaultAuthor:m,milestones:re,wordGoal:500,lateNight:y,pages:x,noir:{combo:S,genre:E.find(ae)}}},q=e=>`**${e}**`,J=(e,t=`and`)=>e.length<=1?e.join(``):`${e.slice(0,-1).join(`, `)} ${t} ${e[e.length-1]}`,fe=e=>[`I`,`II`,`III`,`IV`][e-1];function pe(e=de){let t={},n=e.acts;t[`acts.structures`]=J(n.structures.map(e=>`${e} acts`),`or`),t[`acts.cards`]=J(n.cards.map(q));for(let r of n.structures)t[`acts.labels.${r}`]=n.labels[r].join(`, `),t[`acts.short.${r}`]=n.labels[r].map(e=>e.split(`:`)[0]).join(`, `),t[`acts.headings.${r}`]=n.treatmentHeadings[r].map(e=>`\`### ${e}\``).join(`, `),t[`board.columns.${r}`]=e.board.structures[r].map(e=>e.label).join(` · `),t[`board.targets.${r}`]=`${e.board.pacingTargets[r].join(` / `)}%`;t[`acts.importExamples`]=`${n.structures.includes(3)?"`### ACT I: SETUP`, `### ACT II`":``}${n.structures.includes(4)?", `### ACT 1`, `### ACT 2A`, `### ACT 2B`, `### ACT 3`":``}`,t[`acts.default`]=`${n.default} acts`,t[`notes.sections`]=J(e.notes.sections.map(q)),t[`notes.fixedAfter`]=e.notes.fixedCardsAfter,t[`board.tags`]=J(e.board.tags.map(e=>q(e.label))),t[`board.tolerance`]=String(e.board.pacingTolerance),t[`roles.primary`]=J(e.characters.primaryRoles.map(e=>e.label),`or`),t[`roles.secondary`]=J(e.characters.secondaryRoles.map(e=>e.label),`or`),t[`bio.fields`]=e.characters.fields.map(e=>`- ${q(e.label)}`).join(`
`),t[`dna.count`]={8:`eight`}[e.dna.questions.length]||String(e.dna.questions.length),t[`dna.questions`]=e.dna.questions.map((e,t)=>`${t+1}. ${q(e.label)}: ${e.question.replace(/’/g,`'`)}`).join(`
`),t[`dna.conflictTypes`]=J(e.dna.conflictTypes.map(e=>e.replace(/^Individual vs\. /,``)),`or`),t[`dna.defaultDevices`]=J(e.dna.defaultDevices.map(t=>e.dna.plotDevices.find(e=>e.id===t)?.label)),t[`dna.optionalDevices`]=J(e.dna.plotDevices.filter(t=>!e.dna.defaultDevices.includes(t.id)).map(e=>e.label)),t[`glossary.sections`]=J(e.glossary.sections.map(e=>q(e.label))),t[`density.lines`]={4:`four`}[e.density.lineLimit]||String(e.density.lineLimit),t[`plan.pageLines`]=`54`,t[`lock.combo`]=`\`${e.lock.combo}\``,t[`sync.snapshotDir`]=e.sync.snapshotDir,t[`snapshots.autoMinutes`]=String(ce/6e4),t[`snapshots.autoKeep`]=`15`,t.themes=e.canvasThemes.map(e=>`${q(e.label)} (${e.hint.charAt(0).toLowerCase()}${e.hint.slice(1)})`).join(` or `);for(let n of e.elements)t[`element.${n.type}`]=`${q(n.label)} (\`${n.combo}\`)`;t[`element.dual`]=`${q(u.label)} (\`${u.combo}\`)`;let r=e.curiosities;t[`curiosities.stampText`]=`“${r.stamp.text}”`,t[`curiosities.stampAngle`]=`${r.stamp.angle}°`,t[`curiosities.defaultAuthor`]=r.defaultAuthor,t[`curiosities.wordGoal`]=String(r.wordGoal);let i=e=>e===0?`midnight`:`${e}:00 AM`;t[`curiosities.lateNight`]=`${i(r.lateNight[0])} and ${i(r.lateNight[1])}`;for(let[e,n]of r.pages)t[`curiosities.${e}`]=String(n);let a=e=>/^[“"]/.test(e)?e:`“${e}”`;for(let[e,n]of Object.entries(r.milestones))t[`milestones.${e}`]=a(n);return t[`curiosities.noirCombo`]=`\`${r.noir.combo}\``,t[`curiosities.noirGenre`]=r.noir.genre,t[`acts.roman`]=n.structures.includes(3)?[1,2,3].map(e=>`Act ${fe(e)}`).join(`, `):``,t}var Y=pe(),X=t(),Z=z(N(j,Y,{shortcuts:a}).text);function Q({text:e,query:t}){return I(e).map((e,n)=>{let r=H(e.v,t).map((e,t)=>e.hit?(0,X.jsx)(`mark`,{children:e.v},t):e.v);return e.t===`b`?(0,X.jsx)(`strong`,{children:r},n):e.t===`i`?(0,X.jsx)(`em`,{children:r},n):e.t===`code`?(0,X.jsx)(`kbd`,{children:r},n):(0,X.jsx)(`span`,{children:r},n)})}function $({blocks:e,query:t}){return e.map((e,n)=>{if(e.type===`p`)return(0,X.jsx)(`p`,{children:(0,X.jsx)(Q,{text:e.text,query:t})},n);let r=e.type;return(0,X.jsx)(r,{start:e.type===`ol`&&e.start!==1?e.start:void 0,children:e.items.map((e,n)=>(0,X.jsx)(`li`,{children:(0,X.jsx)(Q,{text:e,query:t})},n))},n)})}function me(e){let t=ue(Z,{version:s.version,title:K});d({openWindow:(...e)=>window.open(...e),html:t,title:`DraftLine - User Guide`})||he(t,e)}function he(e,t){let n=document.createElement(`iframe`);n.setAttribute(`aria-hidden`,`true`),n.style.cssText=`position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden`,n.srcdoc=e,n.onload=()=>{let e=g({topWindow:window,frameWindow:n.contentWindow,title:K,onDone:()=>{t?.focus(),setTimeout(()=>n.remove(),500)}});n.contentWindow.focus(),n.contentWindow.print(),e.armFallback()},document.body.appendChild(n)}function ge({onClose:e}){let t=(0,A.useRef)(null),n=(0,A.useRef)(null),r=(0,A.useRef)(null),[i,a]=(0,A.useState)(``),[s,l]=(0,A.useState)(!1),u=(0,A.useMemo)(()=>V(Z,i),[i]),d=u.count!=null;(0,A.useEffect)(()=>{let e=t.current;e&&!e.open&&e.showModal(),r.current?.focus()},[]);let f=e=>{n.current?.querySelector(`#ug-${CSS.escape(e)}`)?.scrollIntoView({block:`start`,behavior:`smooth`})};return(0,X.jsxs)(`dialog`,{ref:t,className:`hm-modal ug-modal${s?` is-expanded`:``}`,"aria-labelledby":`ug-title`,onCancel:t=>{t.preventDefault(),i?a(``):s?l(!1):e()},onMouseDown:n=>{n.target===t.current&&e()},children:[(0,X.jsxs)(`header`,{className:`hm-head ug-head`,children:[(0,X.jsx)(`h2`,{id:`ug-title`,children:`User Guide`}),(0,X.jsx)(`input`,{ref:r,className:`ug-search`,type:`search`,value:i,onChange:e=>{a(e.target.value),n.current?.scrollTo({top:0})},placeholder:`Search the guide…`,"aria-label":`Search the User Guide`}),(0,X.jsxs)(`div`,{className:`ug-actions`,children:[(0,X.jsx)(`button`,{type:`button`,className:`btn`,onClick:e=>me(e.currentTarget),title:`Print the whole guide, or choose Save as PDF`,children:`Print / Save PDF`}),(0,X.jsx)(o,{expanded:s,onToggle:()=>l(e=>!e)}),(0,X.jsx)(`button`,{type:`button`,className:`btn`,onClick:e,children:`Close`})]})]}),(0,X.jsxs)(`div`,{className:`ug-main`,children:[(0,X.jsxs)(`nav`,{className:`ug-toc`,"aria-label":`Contents`,children:[(0,X.jsx)(`div`,{className:`micro-label`,children:`Contents`}),(0,X.jsx)(`ol`,{children:Z.chapters.map(e=>{let t=u.chapters.some(t=>t.id===e.id);return(0,X.jsxs)(`li`,{children:[(0,X.jsx)(`button`,{type:`button`,className:`ug-toc-ch${d&&!t?` is-dim`:``}`,onClick:()=>f(e.id),disabled:d&&!t,children:e.title}),s&&!d&&(0,X.jsx)(`ol`,{children:e.topics.map(e=>(0,X.jsx)(`li`,{children:(0,X.jsx)(`button`,{type:`button`,className:`ug-toc-topic`,onClick:()=>f(e.id),children:e.title})},e.id))})]},e.id)})})]}),(0,X.jsxs)(`article`,{className:`ug-body`,ref:n,"aria-live":`polite`,children:[d?(0,X.jsx)(`p`,{className:`ug-count`,children:u.count?`${u.count} ${u.count===1?`topic matches`:`topics match`} “${i.trim()}”`:`Nothing in the guide matches “${i.trim()}”.`}):(0,X.jsxs)(X.Fragment,{children:[(0,X.jsx)(`h1`,{className:`ug-title`,children:Z.title}),(0,X.jsx)($,{blocks:c(`(hover: none)`)?le(Z.intro):Z.intro,query:``})]}),u.chapters.map(e=>(0,X.jsxs)(`section`,{className:`ug-chapter`,"aria-labelledby":`ug-${e.id}`,children:[(0,X.jsx)(`h2`,{id:`ug-${e.id}`,children:(0,X.jsx)(Q,{text:e.title,query:i})}),(0,X.jsx)($,{blocks:e.blocks,query:i}),e.topics.map(e=>(0,X.jsxs)(`section`,{className:`ug-topic`,"aria-labelledby":`ug-${e.id}`,children:[(0,X.jsx)(`h3`,{id:`ug-${e.id}`,children:(0,X.jsx)(Q,{text:e.title,query:i})}),(0,X.jsx)($,{blocks:e.blocks,query:i})]},e.id))]},e.id))]})]})]})}export{ge as default};