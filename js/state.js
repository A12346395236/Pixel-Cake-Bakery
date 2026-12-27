import { loadSave, normalizeSave, writeSave } from './services/storage.js';

const loaded = loadSave();
let state = loaded.state;
let storageAvailable = loaded.available;
const subscribers = new Set();

export const getState = () => structuredClone(state);
export const isStorageAvailable = () => storageAvailable;
export function subscribe(listener) { subscribers.add(listener); return () => subscribers.delete(listener); }
export function saveState() { storageAvailable = writeSave(state); return storageAvailable; }

/** Later game systems should update state here to keep UI and saves in sync. */
export function updateState(updater) {
  const draft = getState();
  updater(draft);
  state = normalizeSave(draft);
  const saved = saveState();
  for (const listener of subscribers) listener(getState());
  return saved;
}
