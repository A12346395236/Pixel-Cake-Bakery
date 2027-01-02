import { syncBusinessDay } from './business/model.js';
import { trackBusiness } from './business/tracking.js';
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
export async function saveState() { return (await transactState(() => ({ok:true}))).ok; }

/** Later game systems should update state here to keep UI and saves in sync. */
export async function updateState(updater) {
  const result = await transactState(draft => { updater(draft); return {ok:true}; });
  return result.ok;
}

/** Orders require durable, exclusive transactions; failed writes never publish rewards. */
export async function transactState(updater) {
  if (!globalThis.navigator?.locks?.request) return { ok:false, code:'locks', message:'此瀏覽器不支援安全的遊戲交易，請使用新版 Chrome 或 Edge，並透過本機伺服器開啟。' };
  try {
    return await navigator.locks.request('pixel-cake-bakery:state', () => {
      const latest = loadSave();
      if (!latest.available) { storageAvailable=false; return {ok:false,code:'storage',message:'瀏覽器無法讀取存檔，遊戲交易尚未執行。'}; }
      const draft = latest.state;
      syncBusinessDay(draft);
      const before=structuredClone(draft);
      const result = updater(draft);
      if (!result.ok) return result;
      trackBusiness(before,draft);
      draft.revision++;
      const candidate = normalizeSave(draft);
      if (!writeSave(candidate)) { storageAvailable=false; return {ok:false,code:'storage',message:'瀏覽器無法儲存，這次遊戲交易已取消；請確認儲存空間後重試。'}; }
      storageAvailable = true; gameState = candidate;
      for (const listener of subscribers) {
        try { listener(getState()); } catch (error) { console.error('畫面更新失敗',error); }
      }
      return result;
    });
  } catch {
    return {ok:false,code:'transaction',message:'遊戲交易未完成，請稍後重試。'};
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
