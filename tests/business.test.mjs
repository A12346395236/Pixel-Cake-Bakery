import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE } from '../js/data/config.js';
import { normalizeSave } from '../js/services/storage.js';
import { syncBusinessDay, activeEvent, unitPrice } from '../js/business/model.js';
import { trackBusiness } from '../js/business/tracking.js';
import { claimBusinessTask } from '../js/business/actions.js';
import { syncOrdersInState } from '../js/orders/actions.js';
import { prepareOrder,finishAndServe } from '../js/menu/actions.js';
import { bakeInState } from '../js/studio/store.js';
import { createDocument,createDecoration } from '../js/studio/model.js';
import { buyInState } from '../js/market/actions.js';
import { localDate } from '../js/business/calendar.js';
import { BADGES } from '../js/growth/badges.js';
import { claimBadge } from '../js/growth/actions.js';

const now=new Date(2026,5,8,12).getTime(),tomorrow=new Date(2026,5,9,12).getTime();
const fresh=()=>structuredClone(DEFAULT_STATE);
function transaction(state,action,time=now) {
  const draft=structuredClone(state);syncBusinessDay(draft,time,()=>.01);
  const before=structuredClone(draft),result=action(draft);
  if(!result.ok)return result;
  trackBusiness(before,draft,time);Object.assign(state,normalizeSave(draft));return result;
}
test('report totals come from successful production and order ledgers once',()=>{
  const s=fresh();syncBusinessDay(s,now,()=>.01);syncOrdersInState(s,now,()=>.01);
  const o=s.orders.active[0];prepareOrder(s,o.id,now);const coins=s.player.coins;
  const result=transaction(s,d=>finishAndServe(d,o.id,false,now+1));
  assert.ok(result.ok);assert.equal(s.business.today.orders,1);assert.equal(s.business.today.income,result.coins);
  assert.equal(s.business.today.experience,65);assert.equal(s.business.today.materials.flour,2);
  assert.equal(s.business.today.ratingCount,1);assert.equal(s.business.today.best.stars,5);
  const before=structuredClone(s);assert.equal(transaction(s,d=>finishAndServe(d,o.id,false,now+2)).ok,false);assert.deepEqual(s,before);
  assert.equal(s.player.coins,coins+result.coins);
});
test('production progress, daily reward coins and XP share the existing state and cannot claim twice',()=>{
  const s=fresh(),doc=createDocument();doc.flavor='strawberry';
  for(let i=0;i<2;i++)assert.ok(transaction(s,d=>bakeInState(d,'berry-'+i,'草莓',doc,new Date(now).toISOString())).ok);
  assert.equal(s.business.today.strawberry,2);const coins=s.player.coins;
  assert.ok(transaction(s,d=>claimBusinessTask(d,'berries-2',localDate(now),now)).ok);
  assert.equal(s.player.coins,coins+35);assert.equal(s.business.today.experience,60);
  const before=structuredClone(s);assert.equal(transaction(s,d=>claimBusinessTask(d,'berries-2',localDate(now),now)).ok,false);assert.deepEqual(s,before);
});
test('discounts expire at exact time and stale displayed price cannot spend extra gold',()=>{
  const s=fresh();syncBusinessDay(s,now,()=>.01);
  assert.equal(unitPrice(s,'strawberry',now),8);assert.equal(buyInState(s,'strawberry',2,now,8).ok,true);
  assert.equal(unitPrice(s,'strawberry',tomorrow),10);
  const before=structuredClone(s);assert.equal(buyInState(s,'strawberry',1,tomorrow,8).ok,false);assert.deepEqual(s,before);
  s.business.event={kind:'sale',start:now,end:now+7200000,flavor:'vanilla',guestArrived:false};
  assert.equal(unitPrice(s,'chocolate',now),10);assert.equal(unitPrice(s,'chocolate',now+7200000),11);
});
test('rollover archives once, keeps claimed history and prevents backwards-date reward replay',()=>{
  const s=fresh();syncBusinessDay(s,now,()=>.01);s.business.today.orders=3;
  claimBusinessTask(s,'orders-3',localDate(now),now);
  syncBusinessDay(s,tomorrow,()=>.9);assert.equal(s.business.reports.length,1);assert.equal(s.business.reports[0].orders,3);
  assert.equal(s.business.today.orders,0);syncBusinessDay(s,tomorrow,()=>.1);assert.equal(s.business.reports.length,1);
  syncBusinessDay(s,now,()=>.1);assert.equal(s.business.date,localDate(tomorrow));
  assert.equal(claimBusinessTask(s,'orders-3',localDate(now),now).ok,false);
});
test('all five daily events persist and guest event chooses the special traveler once',()=>{
  for(const r of [.01,.21,.41,.61,.81]) {
    const s=fresh();syncBusinessDay(s,now,()=>r);
    assert.equal(normalizeSave(s).business.event.kind,s.business.event.kind);
  }
  const s=fresh();syncBusinessDay(s,now,()=>.41);syncOrdersInState(s,now,()=>.1);
  assert.ok(s.orders.active.some(o=>o.customerId==='myst'));assert.ok(s.business.event.guestArrived);
});
test('surprise requirements are satisfiable by allowed materials and survive roundtrip',()=>{
  const s=fresh();syncBusinessDay(s,now,()=>.81);syncOrdersInState(s,now,()=>.99);
  for(const o of s.orders.active){assert.ok(o.surprise);if(o.requirements.allowedTypes)assert.ok(o.requirements.allowedTypes.includes(o.surprise.type));}
  assert.deepEqual(normalizeSave(s).orders.active,s.orders.active);
});
test('designated cake challenge uses real baking and expires without granting a reward',()=>{
  const s=fresh();syncBusinessDay(s,now,()=>.61);const d=createDocument();d.flavor=s.business.event.flavor;
  assert.ok(transaction(s,state=>bakeInState(state,'challenge','指定蛋糕',d,new Date(now).toISOString())).ok);
  assert.ok(s.business.today.challengeDone);
  assert.ok(transaction(s,state=>claimBusinessTask(state,'challenge',localDate(now),now)).ok);
  assert.equal(claimBusinessTask(s,'challenge',localDate(now),tomorrow).ok,false);
});
test('failed recipe and insufficient task progress produce no partial report or reward',()=>{
  const s=fresh();s.inventory.items.egg=0;const before=structuredClone(s);
  assert.equal(transaction(s,d=>bakeInState(d,'no-eggs','蛋糕',createDocument(),new Date(now).toISOString())).ok,false);
  assert.deepEqual(s,before);assert.equal(transaction(s,d=>claimBusinessTask(d,'income-100',localDate(now),now)).ok,false);
});
test('new achievements reuse old first order and claims remain once-only',()=>{
  const s=fresh();syncBusinessDay(s,now,()=>.01);assert.equal(BADGES.filter(b=>b.id==='first-order').length,1);
  assert.ok(claimBadge(s,'opening').ok);assert.equal(claimBadge(s,'opening').ok,false);
  s.business.lifetimeIncome=1000;assert.ok(claimBadge(s,'thousand').ok);assert.equal(normalizeSave(s).growth.claims.includes('thousand'),true);
});
test('old saves seed lifetime income from receipts without awarding historical XP',()=>{
  const s=fresh();delete s.business;s.orders.receipts.old={workId:'legacy',claimedAt:now,coins:250,experience:45};
  const loaded=normalizeSave(s);assert.equal(loaded.business.lifetimeIncome,250);assert.equal(loaded.player.experience,s.player.experience);
  assert.deepEqual(normalizeSave(loaded).business,loaded.business);
});
