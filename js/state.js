import { loadSave, normalizeSave, writeSave } from './services/storage.js';

const loaded = loadSave();
// One shared gameState for the homepage, settings, studio and future systems.
let gameState = loaded.state;
let storageAvailable = loaded.available;
const subscribers = new Set();

export const getState = () => structuredClone(gameState);
export const isStorageAvailable = () => storageAvailable;
export function subscribe(listener) { subscribers.add(listener); return () => subscribers.delete(listener); }
export function saveState() { storageAvailable = writeSave(gameState); return storageAvailable; }

/** Later game systems should update state here to keep UI and saves in sync. */
export function updateState(updater) {
  const draft = getState();
  updater(draft);
  gameState = normalizeSave(draft);
  const saved = saveState();
  for (const listener of subscribers) listener(getState());
  return saved;
}
