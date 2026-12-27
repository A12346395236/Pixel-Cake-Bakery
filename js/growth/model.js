import { INGREDIENTS } from '../market/catalog.js';
import { ingredientCost } from '../market/recipe.js';
import { normalizeDocument } from '../studio/model.js';
import { FLAVORS, SHAPES } from '../studio/catalog.js';
import { isDecorationOnCake } from '../orders/grading.js';
import { localDate } from '../orders/model.js';
import { BADGES } from './badges.js';
import { UNLOCKS, isUnlocked } from './rules.js';

const ids = values => Array.isArray(values) ? [...new Set(values)] : [];
const validId = id => typeof id === 'string' && /^[a-z0-9-]{1,80}$/i.test(id);
const stars = n => Number.isInteger(n) && n >= 1 && n <= 5 ? n : 0;
const taskIds = ['bake','order','decorate'];
const emptyDay = date => ({ date, done:[], claimed:[] });
export function createGrowth() {
  return { bakes:[], album:[], claims:[], unlocked:['fern'], furniture:'', daily:emptyDay(''), dailyClaims:0 };
}
export function dayFor(state, now = Date.now()) {
  const date = localDate(now);
  return state.growth.daily.date === date ? state.growth.daily : emptyDay(date);
}
export function markTask(state, id, now = Date.now()) {
  const day = dayFor(state, now);
  if (!day.done.includes(id)) day.done.push(id);
  state.growth.daily = day;
}
export function finishStars(doc) {
  const placed = doc.decorations.filter(item => isDecorationOnCake(doc,item));
  return 1 + Number(doc.layers > 1) + Number(placed.length > 0)
    + Number(new Set(placed.map(item => item.type)).size >= 2) + Number(doc.strokes.length > 0);
}
export function bakeRecord(id, doc, review = 0) {
  return { id, flavor:doc?.flavor || '', shape:doc?.shape || '', layers:doc?.layers || 0, review };
}
export function recipeCount(state, doc) {
  return state.growth.bakes.filter(b => b.flavor === doc.flavor && b.shape === doc.shape && b.layers === doc.layers).length;
}

// Old saves have no growth ledger. Import only evidence still present in them.
function migrateBakes(state) {
  const records = new Map(state.orders.usedWorkIds.map(id => [id,bakeRecord(id)]));
  for (const work of state.studio.works) records.set(work.id,bakeRecord(work.id,work.document));
  for (const order of [...state.orders.history, ...state.orders.active]) {
    if (!order.result) continue;
    const {workId,document,stars} = order.result;
    const record = records.get(workId);
    records.set(workId, document || !record ? bakeRecord(workId,document,stars) : {...record,review:stars});
  }
  return [...records.values()];
}
export function normalizeGrowth(input, state) {
  const g = createGrowth();
  const seen = new Set();
  const records = Array.isArray(input?.bakes) ? input.bakes : migrateBakes(state);
  for (const r of records) {
    if (!validId(r?.id) || seen.has(r.id)) continue;
    seen.add(r.id);
    g.bakes.push({id:r.id, flavor:FLAVORS.some(f=>f.id===r.flavor)?r.flavor:'',
      shape:SHAPES.some(s=>s.id===r.shape)?r.shape:'', layers:[1,2,3].includes(r.layers)?r.layers:0, review:stars(r.review)});
  }
  const pages = new Set();
  for (const entry of Array.isArray(input?.album) ? input.album : []) {
    if (!validId(entry?.id) || pages.has(entry.id) || typeof entry.name !== 'string' || !entry.document || !Number.isFinite(Date.parse(entry.createdAt))) continue;
    pages.add(entry.id);
    const document = normalizeDocument(entry.document);
    const recipeVersion = entry.recipeVersion === 1 ? 1 : 2;
    const costs = Object.entries(entry.ingredients || {});
    const validCost = costs.length && costs.every(([key,n])=>Object.hasOwn(INGREDIENTS,key) && Number.isSafeInteger(n) && n>0);
    g.album.push({id:entry.id, name:entry.name.slice(0,30), createdAt:entry.createdAt,
      document, rating:stars(entry.rating) || finishStars(document), recipeVersion,
      ingredients:validCost ? Object.fromEntries(costs) : ingredientCost(document,recipeVersion)});
  }
  g.claims = ids(input?.claims).filter(id => BADGES.some(b=>b.id===id));
  g.unlocked = UNLOCKS.filter(u => isUnlocked({...state,growth:g},u.id)).map(u=>u.id);
  if (['fern','lamp'].includes(input?.furniture) && g.unlocked.includes(input.furniture)) g.furniture = input.furniture;
  const daily = input?.daily;
  if (/^\d{4}-\d{2}-\d{2}$/.test(daily?.date)) {
    const done = ids(daily.done).filter(id=>taskIds.includes(id));
    g.daily = {date:daily.date,done,claimed:ids(daily.claimed).filter(id=>done.includes(id))};
  }
  g.dailyClaims = Number.isSafeInteger(input?.dailyClaims) && input.dailyClaims >= 0 ? input.dailyClaims : 0;
  return g;
}
