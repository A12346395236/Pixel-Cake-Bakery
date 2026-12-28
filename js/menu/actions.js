import { createDocument, normalizeDocument, commitDocument } from '../studio/model.js';
import { FLAVORS } from '../studio/catalog.js';
import { consumeIngredients, ingredientCost } from '../market/recipe.js';
import { isUnlocked, BAKE_XP } from '../growth/rules.js';
import { recordBake, collectWork } from '../growth/actions.js';
import { acceptOrderInState, deliverOrderInState, claimOrderInState } from '../orders/actions.js';
import { productById, productDocument } from './catalog.js';

export function prepareOrder(state,id,now=Date.now()) {
  const order=state.orders.active.find(o=>o.id===id);
  if (!order || !['waiting','accepted'].includes(order.status) || order.expiresAt<=now)
    return {ok:false,message:'這張訂單目前無法製作。'};
  if (state.studio.activeOrderId===id) return {ok:true};
  if (order.status==='waiting') {
    const result=acceptOrderInState(state,id,now);
    if (!result.ok) return result;
  }
  const r=order.requirements;
  commitDocument(state.studio,{...createDocument(),shape:r.shape,flavor:r.flavor,layers:r.layers||1,
    creamColor:r.creamColor,spongeColor:FLAVORS.find(f=>f.id===r.flavor).color});
  state.studio.activeOrderId=id;
  return {ok:true};
}
export function applyProduct(state,id) {
  const p=productById(id);
  if (!p || state.player.level<p.level) return {ok:false,message:'商品尚未解鎖。'};
  commitDocument(state.studio,productDocument(p));
  state.studio.activeOrderId=null;
  return {ok:true};
}
export function finishAndServe(state,id,collect=false,now=Date.now(),expectedDraft=null) {
  if (state.orders.receipts[id]) return {ok:false,message:'這張訂單已結算，獎勵不會重複發放。'};
  const order=state.orders.active.find(o=>o.id===id);
  if (state.studio.activeOrderId!==id || !order || order.status!=='accepted' || order.expiresAt<=now)
    return {ok:false,message:'訂單已更新或逾時，請重新選擇。'};
  if (expectedDraft && JSON.stringify(state.studio.draft)!==JSON.stringify(expectedDraft)) return {ok:false,message:'草稿已在其他操作中更新，請關閉視窗後重新確認成品。'};
  const doc=normalizeDocument(state.studio.draft);
  if (!isUnlocked(state,doc.flavor) || doc.decorations.some(d=>!isUnlocked(state,d.type)))
    return {ok:false,message:'成品含有尚未解鎖的素材。'};
  const consumed=consumeIngredients(state.inventory,ingredientCost(doc));
  if (!consumed.ok) return consumed;
  const workId=crypto.randomUUID();
  const work={id:workId,name:order.menu?.name||'顧客手作蛋糕',createdAt:new Date(now).toISOString(),document:doc,ingredientsPaid:true};
  // A transient work reuses grading and order ledgers without occupying the cabinet.
  state.studio.works.push(work);
  recordBake(state,workId,doc,now);
  const delivered=deliverOrderInState(state,id,workId,now);
  if (!delivered.ok) return delivered;
  const rating=structuredClone(order.result);
  if (collect) collectWork(state,workId);
  const claimed=claimOrderInState(state,id,now);
  if (!claimed.ok) return claimed;
  state.studio.works=state.studio.works.filter(w=>w.id!==workId);
  state.studio.activeOrderId=null;
  return {...claimed,result:rating,bakeXP:BAKE_XP};
}
