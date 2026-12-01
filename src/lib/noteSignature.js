// "Sign my notes as": an optional name stamped on margin notes you write (block.noteBy). It lives on this
// device only: not in the project, not in Settings, never sent anywhere. Blank means notes are unsigned.
// A name you typed travels with a note if you share notes (Share a Copy says so); nothing else does.

import { cleanSignature } from './editorialNotes.js';

const KEY = 'draftline.noteSignature';

export function readSignature() {
  try {
    return cleanSignature(localStorage.getItem(KEY) || '');
  } catch {
    return ''; // private window or blocked storage: notes simply stay unsigned
  }
}

/** Remember `name` on this device ('' forgets it). Returns the cleaned name that is now in force. */
export function saveSignature(name) {
  const clean = cleanSignature(name);
  try {
    if (clean) localStorage.setItem(KEY, clean);
    else localStorage.removeItem(KEY);
  } catch { /* this session only */ }
  return clean;
}
