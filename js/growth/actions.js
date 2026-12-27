import { ingredientCost } from '../market/recipe.js';
import { BADGES } from './badges.js';
import { BAKE_XP, DAILY_XP, UNLOCKS, addExperience, isUnlocked } from './rules.js';
import { bakeRecord, dayFor, markTask, finishStars } from './model.js';

export function awardXP(state, xp) {
  addExperience(state.player,xp);
  state.growth.unlocked = UNLOCKS.filter(item=>isUnlocked(state,item.id)).map(item=>item.id);
}
export function recordBake(state, id, doc, now = Date.now()) {
  state.growth.bakes.push(bakeRecord(id,doc));
  if (doc.flavor === 'strawberry') markTask(state,'bake',now);
  awardXP(state,BAKE_XP);
}
export function recordReview(state, work, stars) {
  const record = state.growth.bakes.find(item=>item.id===work.id);
  if (record) record.review = stars;
  else state.growth.bakes.push(bakeRecord(work.id,work.document,stars));
}

export function collectWork(state,id) {
  if (state.growth.album.some(entry=>entry.id===id)) return {ok:false,message:'這份成品已收入圖鑑。'};
  const work = state.studio.works.find(entry=>entry.id===id);
  if (!work) return {ok:false,message:'作品櫃中找不到這份成品。'};
  const recipeVersion = work.ingredientsPaid ? 2 : 1;
  state.growth.album.push({id,name:work.name,createdAt:work.createdAt,
    document:structuredClone(work.document),rating:finishStars(work.document),recipeVersion, ingredients:ingredientCost(work.document,recipeVersion)});
  return {ok:true,message:'已將成品收入蛋糕圖鑑。'};
}
export function claimBadge(state,id) {
  const badge = BADGES.find(item=>item.id===id);
  if (!badge || state.growth.claims.includes(id) || badge.count(state)<badge.target)
    return {ok:false,message:'這個成就目前沒有可領取的獎勵。'};
  state.growth.claims.push(id);
  state.player.coins = Math.min(999999999,state.player.coins+badge.coins);
  awardXP(state,badge.xp);
  return {ok:true,message:`已領取「${badge.name}」獎勵。`};
}
export function claimDaily(state,id,displayDate,now = Date.now()) {
  const day = dayFor(state,now);
  if (day.date!==displayDate || !day.done.includes(id) || day.claimed.includes(id))
    return {ok:false,message:'這項任務目前沒有可領取的獎勵。'};
  day.claimed.push(id);
  state.growth.daily = day;
  state.growth.dailyClaims++;
  awardXP(state,DAILY_XP);
  return {ok:true,message:`每日任務完成，獲得 ${DAILY_XP} EXP。`};
}
export function placeFurniture(state,id,now = Date.now()) {
  if (!['','fern','lamp'].includes(id) || !isUnlocked(state,id) || state.growth.furniture===id)
    return {ok:false,message:'目前無法擺放這件家具。'};
  state.growth.furniture = id;
  if (id==='fern') markTask(state,'decorate',now);
  return {ok:true,message:id?'家具已擺在首頁店內。':'已收起展示家具。'};
}
