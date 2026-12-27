import { DEFAULT_STATE, SAVE_VERSION, STORAGE_KEY } from '../data/config.js';
import { normalizeStudio } from '../studio/model.js';

const freshState = () => structuredClone(DEFAULT_STATE);
const isNumberInRange = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;

/** Read only known fields; malformed or incompatible data falls back safely. */
export function normalizeSave(data) {
  const state = freshState();
  if (!data || typeof data !== 'object' || data.version !== SAVE_VERSION) return state;
  if (typeof data.player?.name === 'string' && data.player.name.trim()) state.player.name = data.player.name.trim().slice(0, 16);
  for (const field of ['level', 'nextLevelExperience']) {
    if (isNumberInRange(data.player?.[field], 1, 999999)) state.player[field] = data.player[field];
  }
  for (const field of ['experience', 'coins']) {
    if (isNumberInRange(data.player?.[field], 0, 999999999)) state.player[field] = data.player[field];
  }
  state.player.experience = Math.min(state.player.experience, state.player.nextLevelExperience);
  for (const field of ['todayRevenue', 'completedOrders']) {
    if (isNumberInRange(data.statistics?.[field], 0, 999999999)) state.statistics[field] = data.statistics[field];
  }
  if (typeof data.settings?.reduceMotion === 'boolean') state.settings.reduceMotion = data.settings.reduceMotion;
  state.studio = normalizeStudio(data.studio);
  return state;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return { state: raw ? normalizeSave(JSON.parse(raw)) : freshState(), available: true };
  } catch {
    return { state: freshState(), available: false };
  }
}

export function writeSave(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
