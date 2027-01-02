import { assessCake } from '../scoring/assessment.js';
import { getState, updateState, transactState } from '../state.js';
import { clone, commitDocument, undo, redo, normalizeDocument, summarizeMaterials } from './model.js';
import { ingredientCost, consumeIngredients } from '../market/recipe.js';
import { LIMITS } from './catalog.js';

import { isUnlocked, BAKE_XP } from '../growth/rules.js';
import { recordBake } from '../growth/actions.js';

export const getStudio = () => getState().studio;
export const editCake = next => updateState(gameState => commitDocument(gameState.studio, next));
export const undoCake = () => updateState(gameState => undo(gameState.studio));
export const redoCake = () => updateState(gameState => redo(gameState.studio));
export function loadWork(id) {
  const work = getStudio().works.find(item => item.id === id);
  return work ? editCake(clone(work.document)) : false;
}
export function bakeInState(state, id, name, document, createdAt) {
  if (typeof id !== 'string' || !/^[a-z0-9-]{1,80}$/i.test(id) || !name?.trim() || !Number.isFinite(Date.parse(createdAt)))
    return { ok: false, message: '作品資訊不完整。' };
  if (state.growth.bakes.some(record => record.id === id) || state.studio.works.some(work => work.id === id) || state.orders.usedWorkIds.includes(id))
    return { ok: false, code: 'duplicate', message: '這份作品已經完成。' };
  if (state.studio.works.length >= LIMITS.works)
    return { ok: false, code: 'full', message: `作品櫃最多 ${LIMITS.works} 件，請先移除不需要的作品。` };
  const recipe = normalizeDocument(document);
  if (!isUnlocked(state,recipe.flavor) || recipe.decorations.some(d=>!isUnlocked(state,d.type)))
    return {ok:false,message:'配方含有尚未解鎖的口味或裝飾。'};
  const consumed = consumeIngredients(state.inventory, ingredientCost(recipe));
  if (!consumed.ok) return consumed;
  state.studio.works.push({
    id, name: name.trim().slice(0, 30), document: recipe, createdAt,
    materials: summarizeMaterials(recipe), ingredientsPaid: true,
  });
  recordBake(state,id,recipe);
  return { ok: true, xp: BAKE_XP, assessment:assessCake(recipe) };
}

export async function saveWork(id, name, document, createdAt) {
  const result = await transactState(state => bakeInState(state, id, name, document, createdAt));
  return { ...result, saved: result.ok, full: result.code === 'full' };
}
export const removeWork = id => updateState(gameState => { gameState.studio.works = gameState.studio.works.filter(work => work.id !== id); });

// Public API for later order / collection systems; caller receives a safe copy.
export const getFinishedCakes = () => getStudio().works;
export const getFinishedCake = id => getFinishedCakes().find(work => work.id === id) || null;
