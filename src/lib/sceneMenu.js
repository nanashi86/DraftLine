// The Scenes list ⋯ menu: which commands a scene row offers, what each says, and when it is off.
// Pure (no React), so the menu, the row shortcuts and the tests all read the same table.
//
//   clipboard  — what Copy / Cut left: { kind: 'copy' | 'cut', projectId, sceneId, heading } or null
//   projectId  — the script that is open
//   editable   — false while Viewing (or a newer-format project): Copy still works, nothing else does
//   scene      — the row's scene { id, heading }, or null for the Title Page row (paste at the start only)

export const SCENE_COMMANDS = ['cut', 'copy', 'paste', 'duplicate', 'delete'];

const clip = (s, n = 30) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim() || 'Untitled scene';
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

const hint = (letter, mac) => (mac ? `⌘${letter}` : `Ctrl+${letter}`);

/** Why Paste is off, or what it will do: { disabled, title, sub } for the clipboard as it stands. */
export function pasteState({ clipboard, projectId, editable, atStart = false }) {
  if (!clipboard) return { disabled: true, title: 'Copy or cut a scene first', sub: null };
  const name = `“${clip(clipboard.heading)}”`;
  if (clipboard.kind === 'cut' && clipboard.projectId !== projectId) {
    return { disabled: true, title: 'A cut scene moves within its own script. Copy it to use it in another.', sub: `Cut from another script · ${name}` };
  }
  // Where it goes is always said: after the scene whose menu this is, or before the first scene (Title Page row).
  const where = atStart ? 'before the first scene' : 'after this scene';
  const sub = clipboard.kind === 'cut' ? `Move ${name} ${where}`
    : clipboard.projectId === projectId ? `Copy ${name} ${where} · with its Plan breakdown`
      : `Copy ${name} ${where} · script only`;
  if (!editable) return { disabled: true, title: 'Viewing — switch to Editing to change the script', sub };
  return { disabled: false, title: undefined, sub };
}

/** The ⋯ menu items of a scene row (or, with scene null, of the Title Page row). `run(cmd)` does the command. */
export function sceneMenuItems({ scene, clipboard, projectId, editable, mac = false, run }) {
  const off = editable ? undefined : 'Viewing — switch to Editing to change the script';
  const paste = pasteState({ clipboard, projectId, editable, atStart: !scene });
  const pasteItem = {
    cmd: 'paste', label: 'Paste Scene', sub: paste.sub || undefined, hint: hint('V', mac),
    disabled: paste.disabled, title: paste.title, onSelect: () => run('paste'),
  };
  if (!scene) return [pasteItem];
  const cutting = clipboard?.kind === 'cut' && clipboard.sceneId === scene.id;
  return [
    {
      cmd: 'cut', label: cutting ? 'Cut Scene · marked' : 'Cut Scene', hint: hint('X', mac), disabled: !editable, title: off,
      sub: cutting ? 'Paste where it should go' : undefined, onSelect: () => run('cut'),
    },
    { cmd: 'copy', label: 'Copy Scene', hint: hint('C', mac), onSelect: () => run('copy') },
    pasteItem,
    { divider: true },
    { cmd: 'duplicate', label: 'Duplicate Scene', hint: hint('D', mac), disabled: !editable, title: off, onSelect: () => run('duplicate') },
    { cmd: 'delete', label: 'Delete Scene', hint: mac ? '⌘⌫' : 'Del', danger: true, disabled: !editable, title: off, onSelect: () => run('delete') },
  ];
}

/**
 * The command a keystroke on a focused Scenes row means, or null (leave the key alone). Only plain
 * letters with Ctrl / ⌘, and Delete: never while a selection exists (ordinary copy), never mid-IME.
 */
export function sceneKeyCommand(e, { selection = '' } = {}) {
  if (e.isComposing || e.keyCode === 229 || e.altKey) return null;
  const mod = e.ctrlKey || e.metaKey;
  const k = String(e.key || '').toLowerCase();
  if (mod && !e.shiftKey) {
    if (k === 'c') return selection ? null : 'copy';
    if (k === 'x') return selection ? null : 'cut';
    if (k === 'v') return 'paste';
    if (k === 'd') return 'duplicate';
    if (k === 'backspace' && e.metaKey) return 'delete';
  }
  if (!mod && !e.shiftKey && k === 'delete') return 'delete';
  return null;
}
