import { assessOrderCake } from '../scoring/assessment.js';
import { activeEvent } from '../business/model.js';
import { attachMenu } from '../menu/catalog.js';
import { tierFor, arrivalPool } from '../decor/catalog.js';
import { CUSTOMERS, customerById, ORDER_TYPES, HISTORY_LIMIT } from './catalog.js';
import { generateOrder, arrivalDelay, localDate } from './model.js';
import { gradeCake } from './grading.js';

import { consumeIngredients, deliveryCost } from '../market/recipe.js';

import { isUnlocked } from '../growth/rules.js';
import { awardXP, recordReview } from '../growth/actions.js';
import { markTask } from '../growth/model.js';
export { addExperience } from '../growth/rules.js';

const fail=(code,message)=>({ok:false,code,message});
const findOrder=(state,id)=>state.orders.active.find(order=>order.id===id);
const archive=(state,order)=>{state.orders.history.push(order);state.orders.history=state.orders.history.slice(-HISTORY_LIMIT);state.orders.active=state.orders.active.filter(item=>item.id!==order.id);};
export function rollRevenueDate(state,now) {
  const today=localDate(now);
  if(state.statistics.revenueDate&&state.statistics.revenueDate!==today)state.statistics.todayRevenue=0;
  state.statistics.revenueDate=today;
}
function addGuest(state,type,now,random) {
  const available=CUSTOMERS.filter(c=>isUnlocked(state,c.id) && !state.orders.active.some(o=>o.customerId===c.id));
  const event=activeEvent(state,now);
  const special=event?.kind==='guest'&&!event.guestArrived?available.find(c=>c.id==='myst'):null;
  const customer=special||available[Math.min(available.length-1,Math.floor(random()*available.length))];
  const order=attachMenu(generateOrder(customer.id,type,now,random),state,random);
  if(special)event.guestArrived=true;
  const extra=customer.extraDecoration || (event?.kind==='request'?'flower':null);
  if(extra){if(order.requirements.allowedTypes&&!order.requirements.allowedTypes.includes(extra))order.requirements.allowedTypes.push(extra);order.surprise={type:extra,text:customer.extraRequest||'今天想要多一朵食用花！'};order.menu.price=Math.min(1000,order.menu.price+40);}
  state.orders.active.push(order);state.customers[customer.id].visits++;
  return order;
}
export function shouldSyncOrders(state,now=Date.now()) {
  return !state.orders.initialized||state.statistics.revenueDate!==localDate(now)||state.orders.active.some(o=>o.status!=='reviewed'&&o.expiresAt<=now)||(state.orders.active.length<tierFor(state.shopDecor.level).capacity&&state.orders.nextArrivalAt<=now);
}
export function syncOrdersInState(state,now=Date.now(),random=Math.random) {
  rollRevenueDate(state,now);
  if(!state.orders.initialized){
    for(const type of ['normal','advanced','special'])addGuest(state,type,now,random);
    state.orders.initialized=true;state.orders.nextArrivalAt=now+arrivalDelay(random);
    return {ok:true,arrivals:3};
  }
  let expired=0;
  for(const order of [...state.orders.active])if(order.status!=='reviewed'&&order.expiresAt<=now){
    state.customers[order.customerId].satisfaction=Math.max(0,state.customers[order.customerId].satisfaction-(order.status==='accepted'?12:8));
    archive(state,{...order,status:'expired',closedAt:now});expired++;
  }
  let arrivals=0;
  if(state.orders.active.length<tierFor(state.shopDecor.level).capacity&&state.orders.nextArrivalAt<=now){
    const types=arrivalPool(state.shopDecor.level,isUnlocked(state,'festival'));
    addGuest(state,types[Math.min(types.length-1,Math.floor(random()*types.length))],now,random);arrivals++;
    state.orders.nextArrivalAt=now+arrivalDelay(random);
  }
  return {ok:true,arrivals,expired};
}
export function acceptOrderInState(state,id,now=Date.now()) {
  const order=findOrder(state,id);
  if(!order||order.status!=='waiting')return fail('status','這張訂單已被接受或不在等待清單中。');
  if(order.expiresAt<=now)return fail('expired','客人已等候太久，這張訂單到期了。');
  order.status='accepted';order.acceptedAt=now;order.expiresAt=now+ORDER_TYPES[order.type].duration;
  return {ok:true,orderId:id};
}
export function deliverOrderInState(state,id,workId,now=Date.now()) {
  const order=findOrder(state,id);
  if(!order||order.status!=='accepted')return fail('status','這張訂單目前無法交付，可能已交付或完成。');
  if(order.expiresAt<=now)return fail('expired','訂單已逾時，無法交付蛋糕。');
  if(state.orders.usedWorkIds.includes(workId))return fail('used','這份作品已交付給其他客人，請製作並儲存新的一份。');
  const work=state.studio.works.find(item=>item.id===workId);
  if(!work)return fail('missing-work','找不到這份成品，請先在 DIY 製作室完成並儲存作品。');
  const costs = deliveryCost(work);
  const consumed = consumeIngredients(state.inventory, costs);
  if (!consumed.ok) return consumed;
  const result = gradeCake(order, work.document, customerById(order.customerId));
  if(customerById(order.customerId).thankYou)result.reaction=result.stars>=4?customerById(order.customerId).thankYou:result.reaction;
  result.assessment=assessOrderCake(order,work.document,customerById(order.customerId));
  recordReview(state,work,result.stars);
  state.orders.usedWorkIds.push(workId);
  order.status='reviewed';order.result={...result,workId,workName:work.name,document:structuredClone(work.document),costs,deliveredAt:now};
  const progress=state.customers[order.customerId];
  progress.reviews=(progress.reviews||0)+1;
  progress.lastReview={stars:result.stars,text:result.reaction};
  progress.satisfaction=Math.round((progress.satisfaction*2+result.stars*20)/3);
  return {ok:true,orderId:id,stars:result.stars};
}
export function claimOrderInState(state,id,now=Date.now()) {
  if(Object.hasOwn(state.orders.receipts,id))return fail('claimed','這張訂單已領取獎勵，不會再次發放。');
  const order=findOrder(state,id);
  if(!order||order.status!=='reviewed'||!order.result)return fail('status','請先交付蛋糕並取得評分。');
  rollRevenueDate(state,now);
  const {coins,experience,workId}=order.result;
  state.player.coins=Math.min(999999999,state.player.coins+coins);
  awardXP(state,experience);
  markTask(state,'order',now);
  state.statistics.todayRevenue=Math.min(999999999,state.statistics.todayRevenue+coins);
  state.statistics.completedOrders++;
  state.orders.receipts[id]={workId,claimedAt:now,coins,experience};
  const {document,...recordedResult}=order.result;
  archive(state,{...order,status:'completed',result:recordedResult,closedAt:now});
  return {ok:true,coins,experience};
}
