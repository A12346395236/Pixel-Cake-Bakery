import { getState, updateState } from '../state.js';
import { clone, commitDocument, undo, redo, summarizeMaterials } from './model.js';
import { LIMITS } from './catalog.js';

export const getStudio = () => getState().studio;
export const editCake = next => updateState(gameState => commitDocument(gameState.studio, next));
export const undoCake = () => updateState(gameState => undo(gameState.studio));
export const redoCake = () => updateState(gameState => redo(gameState.studio));
export function loadWork(id) {
  const work = getStudio().works.find(item => item.id === id);
  return work ? editCake(clone(work.document)) : false;
}
export function saveWork(id, name, document, createdAt) {
  const current = getStudio();
  if (current.works.length >= LIMITS.works && !current.works.some(item => item.id === id)) return { full: true, saved: false };
  const saved = updateState(gameState => {
    const record = { id, name: name.trim().slice(0, 30), createdAt, document: clone(document), materials: summarizeMaterials(document) };
    const index = gameState.studio.works.findIndex(item => item.id === id);
    if (index < 0) gameState.studio.works.push(record);
    else gameState.studio.works[index] = record;
  });
  return { full: false, saved };
}
export const removeWork = id => updateState(gameState => { gameState.studio.works = gameState.studio.works.filter(work => work.id !== id); });

// Public API for later order / collection systems; caller receives a safe copy.
export const getFinishedCakes = () => getStudio().works;
export const getFinishedCake = id => getFinishedCakes().find(work => work.id === id) || null;
