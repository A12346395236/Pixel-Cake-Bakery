import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE } from '../js/data/config.js';
import { normalizeSave } from '../js/services/storage.js';
import { createDocument, createDecoration } from '../js/studio/model.js';
import { bakeInState } from '../js/studio/store.js';
import { syncOrdersInState, acceptOrderInState, deliverOrderInState, claimOrderInState } from '../js/orders/actions.js';
import { localDate } from '../js/orders/model.js';
import { BADGES } from '../js/growth/badges.js';
import { UNLOCKS, isUnlocked } from '../js/growth/rules.js';
import { bakeRecord, dayFor, markTask, recipeCount } from '../js/growth/model.js';
import { awardXP, claimBadge, claimDaily, collectWork, placeFurniture } from '../js/growth/actions.js';

const fresh=()=>structuredClone(DEFAULT_STATE);
const day1=new Date(2026,5,8,12).getTime(), day2=new Date(2026,5,9,12).getTime();
const bake=(s,id='cake-1',doc=createDocument())=>bakeInState(s,id,'新鮮蛋糕',doc,new Date().toISOString());
const roundTrip=s=>normalizeSave(JSON.parse(JSON.stringify(s)));

test('baking and level unlocks use the existing XP curve and a permanent work receipt',()=>{
  const s=fresh(); s.player.experience=90;
  const doc=createDocument(); doc.flavor='milk';
  assert.equal(bake(s,'locked',doc).ok,false);
  assert.ok(bake(s).ok); assert.equal(s.player.level,2);assert.equal(s.player.experience,10);
  assert.ok(bake(s,'milk-cake',doc).ok);
  s.studio.works=[];const before=structuredClone(s);
  assert.equal(bake(s).ok,false);assert.deepEqual(s,before);
  assert.deepEqual(roundTrip(s).growth.unlocked,['fern','milk','rosette']);
});
test('bake shortage cannot award XP or trigger the strawberry daily',()=>{
  const s=fresh(),doc=createDocument();doc.flavor='strawberry';s.inventory.items.egg=0;
  const before=structuredClone(s);assert.equal(bake(s,'a',doc).ok,false);assert.deepEqual(s,before);
});
test('the shelf has independent named snapshots, completion ratings and repeat recipe counts',()=>{
  const s=fresh(),d=createDocument();d.layers=2;
  d.decorations=['strawberry','cherry'].map(type=>createDecoration(type,{x:300,y:300}));
  d.strokes=[{id:'line',points:[{x:300,y:300}],color:'#ffffff',size:8}];
  assert.ok(bake(s,'one',d).ok);assert.ok(collectWork(s,'one').ok);assert.equal(collectWork(s,'one').ok,false);
  assert.ok(bake(s,'two',d).ok);s.studio.works[0].document.layers=3;s.studio.works=[];
  const loaded=roundTrip(s);const entry=loaded.growth.album[0];
  assert.equal(entry.rating,5);assert.equal(entry.document.layers,2);assert.equal(recipeCount(loaded,entry.document),2);
});
test('a collection can reach 20 with the existing twelve-slot works cabinet',()=>{
  const s=fresh();
  for(let i=0;i<20;i++){
    assert.ok(bake(s,'bake-'+i).ok);assert.ok(collectWork(s,'bake-'+i).ok);s.studio.works=[];
  }
  assert.equal(roundTrip(s).growth.album.length,20);assert.ok(claimBadge(s,'collector').ok);
});
test('baking and order fulfillment advance their daily tasks only at the correct event',()=>{
  const s=fresh(),doc=createDocument();doc.flavor='strawberry';bake(s,'berry',doc);
  assert.ok(dayFor(s).done.includes('bake'));syncOrdersInState(s,day1,()=>.2);
  const id=s.orders.active[0].id;acceptOrderInState(s,id,day1);
  deliverOrderInState(s,id,'berry',day1);assert.ok(s.growth.bakes[0].review>0);assert.equal(dayFor(s,day1).done.includes('order'),false);
  claimOrderInState(s,id,day1);assert.ok(dayFor(s,day1).done.includes('order'));
});
test('daily resets on the local date; yesterday’s button and repeated claim cannot issue XP',()=>{
  const s=fresh();placeFurniture(s,'fern',day1);
  assert.ok(claimDaily(s,'decorate',localDate(day1),day1).ok);
  const xp=s.player.experience;assert.equal(claimDaily(s,'decorate',localDate(day1),day1).ok,false);
  assert.equal(s.player.experience,xp);assert.deepEqual(dayFor(s,day2).done,[]);
  markTask(s,'decorate',day2);assert.equal(claimDaily(s,'decorate',localDate(day1),day2).ok,false);
  assert.ok(claimDaily(s,'decorate',localDate(day2),day2).ok);assert.equal(roundTrip(s).growth.dailyClaims,2);
});
test('unlocked customer, festival and lamp become usable only at their levels',()=>{
  for(const level of [1,2,3,4]) {
    const s=fresh();s.player.level=level;
    assert.equal(placeFurniture(s,'lamp').ok,level>=3);
    syncOrdersInState(s,day1,()=>.999);
    assert.equal(s.orders.active.some(o=>o.customerId==='iris'),level>=3);
    s.orders.active=[];s.orders.nextArrivalAt=day1;
    syncOrdersInState(s,day1+1,()=>.999);
    assert.equal(s.orders.active[0].type==='festival',level>=4);
    if(level===4){
      const restored=roundTrip(s);assert.equal(restored.orders.active[0].requirements.layers,3);
      assert.equal(restored.orders.active[0].requirements.decoration,'rosette');
      assert.ok(acceptOrderInState(restored,restored.orders.active[0].id,day1+2).ok);
    }
  }
});
test('the crown unlocks on claim, stays unlocked after reload and uses real sugar',()=>{
  const s=fresh(),doc=createDocument();doc.decorations=[createDecoration('crown',{x:300,y:300})];
  assert.equal(bake(s,'early',doc).ok,false);bake(s);
  assert.equal(isUnlocked(s,'crown'),false);
  const coins=s.player.coins;assert.ok(claimBadge(s,'first-cake').ok);assert.equal(s.player.coins,coins+30);
  const loaded=roundTrip(s),stock=loaded.inventory.items.sugar;
  assert.equal(claimBadge(loaded,'first-cake').ok,false);assert.ok(bake(loaded,'royal',doc).ok);
  assert.equal(loaded.inventory.items.sugar,stock-2);
});
test('all twenty achievements can be claimed exactly once from qualified progress',()=>{
  const s=fresh();assert.equal(BADGES.length,20);
  assert.equal(claimBadge(s,'collector').ok,false);
  for(let i=0;i<25;i++){
    const doc=createDocument();doc.flavor=i<10?'strawberry':['vanilla','lemon','matcha'][i%3];
    doc.shape=['round','heart','square'][i%3];doc.layers=3;
    s.growth.bakes.push(bakeRecord('id-'+i,doc,5));
    s.growth.album.push({id:'id-'+i,name:'test',document:doc,createdAt:new Date().toISOString(),rating:2,recipeVersion:2});
  }
  s.growth.dailyClaims=3;s.statistics.completedOrders=5;s.business.opened=true;s.business.lifetimeIncome=1000;awardXP(s,800);
  for(const b of BADGES){assert.ok(claimBadge(s,b.id).ok,b.name);assert.equal(claimBadge(s,b.id).ok,false);}
  assert.deepEqual(roundTrip(s).growth.claims,s.growth.claims);
});
test('v0.4 migration recovers known records once and grants no retroactive XP',()=>{
  const s=fresh();bake(s,'old');delete s.growth;
  s.orders.usedWorkIds.push('old','archived');const xp=s.player.experience;
  const loaded=roundTrip(s);assert.equal(loaded.growth.bakes.length,2);assert.equal(loaded.player.experience,xp);
  assert.equal(loaded.growth.album.length,0);assert.ok(collectWork(loaded,'old').ok);
  assert.deepEqual(roundTrip(loaded).growth,loaded.growth);
});
test('malformed records and unknown unlock IDs are ignored during load',()=>{
  const s=fresh();s.growth.bakes=[null,bakeRecord('a',createDocument()),bakeRecord('a',createDocument())];
  s.growth.album=[{},null];s.growth.unlocked=UNLOCKS.map(u=>u.id);s.growth.claims=['<bad>'];
  const g=roundTrip(s).growth;assert.equal(g.bakes.length,1);assert.deepEqual(g.album,[]);assert.deepEqual(g.unlocked,['fern']);
});
