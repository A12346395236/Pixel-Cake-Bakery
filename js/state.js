import { loadSave, normalizeSave, writeSave } from './services/storage.js';
import { STORAGE_KEY } from './data/config.js';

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
  // Merge a newer durable snapshot before ordinary synchronous UI edits.
  const latest = loadSave();
  if (storageAvailable && latest.available && latest.state.revision > gameState.revision) gameState = latest.state;
  const draft = getState();
  updater(draft);
  draft.revision = gameState.revision + 1;
  gameState = normalizeSave(draft);
  const saved = saveState();
  for (const listener of subscribers) listener(getState());
  return saved;
}

/** Orders require durable, exclusive transactions; failed writes never publish rewards. */
export async function transactState(updater) {
  if (!globalThis.navigator?.locks?.request) return { ok:false, code:'locks', message:'此瀏覽器不支援安全的訂單交易，請使用新版 Chrome 或 Edge，並透過本機伺服器開啟。' };
  try {
    return await navigator.locks.request('pixel-cake-bakery:state', () => {
      if (!storageAvailable) return {ok:false,code:'storage',message:'目前有未能儲存的進度，訂單操作已暫停。請先確認瀏覽器可儲存進度，再重試。'};
      const latest = loadSave();
      if (!latest.available) return {ok:false,code:'storage',message:'瀏覽器無法讀取存檔，訂單操作尚未執行。'};
      const draft = latest.state;
      const result = updater(draft);
      if (!result.ok) return result;
      draft.revision++;
      const candidate = normalizeSave(draft);
      if (!writeSave(candidate)) return {ok:false,code:'storage',message:'瀏覽器無法儲存，這次訂單操作已取消；庫存與獎勵都沒有變更。'};
      storageAvailable = true; gameState = candidate;
      for (const listener of subscribers) listener(getState());
      return result;
    });
  } catch {
    return {ok:false,code:'transaction',message:'訂單操作未完成，請稍後重試。'};
  }
}

if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  try {
    const incoming = normalizeSave(JSON.parse(event.newValue));
    if (incoming.revision <= gameState.revision) return;
    gameState = incoming; storageAvailable = true;
    for (const listener of subscribers) listener(getState());
  } catch { /* Ignore malformed external writes. */ }
});
