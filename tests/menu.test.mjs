import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE } from '../js/data/config.js';
import { PRODUCTS, productById, productDocument, productIngredients, attachMenu } from '../js/menu/catalog.js';
import { prepareOrder, applyProduct, finishAndServe } from '../js/menu/actions.js';
import { normalizeSave } from '../js/services/storage.js';
import { generateOrder } from '../js/orders/model.js';
import { syncOrdersInState, acceptOrderInState } from '../js/orders/actions.js';
import { ingredientCost } from '../js/market/recipe.js';
import { createDocument, createDecoration } from '../js/studio/model.js';

const now=Date.now();
const fresh=()=>structuredClone(DEFAULT_STATE);
const reload=s=>normalizeSave(JSON.parse(JSON.stringify(s)));
function fixture(type='normal',menu=true){
  const s=fresh(),o=generateOrder('mei',type,now,()=>.3);
  if(menu)attachMenu(o,s,()=>.2);
  s.orders.active=[o];s.orders.initialized=true;
  return {s,o};
}
test('all menu products have stable unique IDs and use the common ingredient calculator',()=>{
  assert.equal(PRODUCTS.length,8);assert.equal(new Set(PRODUCTS.map(p=>p.id)).size,8);
  for(const p of PRODUCTS){assert.equal(productById(p.id),p);assert.deepEqual(productIngredients(p),ingredientCost(productDocument(p)));assert.ok(p.price>0&&p.level>0);}
});
test('new customers order from unlocked shared products with preference and price snapshot',()=>{
  const s=fresh();syncOrdersInState(s,now,()=>.8);
  for(const o of s.orders.active){
    const p=productById(o.menu.id);assert.ok(p.level<=s.player.level);
    assert.equal(o.requirements.shape,p.shape);assert.equal(o.requirements.flavor,p.flavor);assert.ok(o.menu.price>=p.price);
  }
  assert.deepEqual(reload(s).orders.active,s.orders.active);
});
test('preparing waiting and accepted orders applies base only once and supports undo',()=>{
  const {s,o}=fixture();s.studio.draft.decorations.push(createDecoration('star',{x:300,y:300}));
  assert.ok(prepareOrder(s,o.id,now).ok);assert.equal(o.status,'accepted');assert.equal(s.studio.activeOrderId,o.id);assert.equal(s.studio.draft.flavor,o.requirements.flavor);
  assert.equal(s.studio.past.at(-1).decorations.length,1);
  s.studio.draft.decorations.push(createDecoration('cherry',{x:300,y:300}));
  assert.ok(prepareOrder(s,o.id,now+1).ok);assert.equal(s.studio.draft.decorations.length,1);
});
test('direct serve is one financial and inventory operation with zero cabinet occupancy',()=>{
  let {s,o}=fixture();prepareOrder(s,o.id,now);
  const cost=ingredientCost(s.studio.draft),before=structuredClone(s);
  const result=finishAndServe(s,o.id,true,now+10);
  assert.ok(result.ok);assert.equal(result.result.stars,5);
  for(const [key,n] of Object.entries(cost))assert.equal(s.inventory.items[key],before.inventory.items[key]-n);
  assert.equal(s.player.coins,before.player.coins+o.menu.price);
  assert.equal(s.player.level,2);assert.equal(s.player.experience,0);
  assert.equal(s.studio.works.length,0);assert.equal(s.growth.bakes.length,1);assert.equal(s.growth.album.length,1);
  assert.equal(s.statistics.completedOrders,1);assert.equal(s.studio.activeOrderId,null);
  s=reload(s);const paid=structuredClone(s);assert.equal(finishAndServe(s,o.id,true,now+11).ok,false);assert.deepEqual(s,paid);
});
test('a full twelve-slot cabinet cannot block direct service or receive temporary thirteenth work',()=>{
  const {s,o}=fixture();prepareOrder(s,o.id,now);
  for(let i=0;i<12;i++)s.studio.works.push({id:'old-'+i,name:'舊作品',createdAt:new Date(now).toISOString(),document:createDocument(),ingredientsPaid:true});
  assert.ok(finishAndServe(s,o.id,false,now+1).ok);
  assert.equal(reload(s).studio.works.length,12);assert.equal(s.growth.album.length,0);
});
test('shortage, expiry and different order binding cause no partial mutation',()=>{
  for(const mode of ['short','expired','binding']){
    const {s,o}=fixture();prepareOrder(s,o.id,now);
    if(mode==='short')s.inventory.items.flour=0;
    if(mode==='expired')o.expiresAt=now;
    if(mode==='binding')s.studio.activeOrderId='different';
    const before=structuredClone(s);assert.equal(finishAndServe(s,o.id,false,now+1).ok,false);assert.deepEqual(s,before);
  }
});
test('a changed confirmation draft is rejected before any ingredients or XP are consumed',()=>{
  const {s,o}=fixture();prepareOrder(s,o.id,now);const preview=structuredClone(s.studio.draft);
  s.studio.draft.layers=2;const before=structuredClone(s);
  assert.equal(finishAndServe(s,o.id,false,now+1,preview).ok,false);assert.deepEqual(s,before);
});
test('legacy active orders retain requirements, rewards and accept direct serving',()=>{
  const {s,o}=fixture('normal',false),r=structuredClone(o.requirements);
  acceptOrderInState(s,o.id,now);prepareOrder(s,o.id,now);
  assert.deepEqual(o.requirements,r);assert.ok(!o.menu);
  const result=finishAndServe(s,o.id,false,now+1);assert.ok(result.ok);assert.equal(result.coins,180);
});
test('free creation bases validate unlocks and leave the pending order alive',()=>{
  const {s,o}=fixture();prepareOrder(s,o.id,now);
  const before=structuredClone(s);assert.equal(applyProduct(s,'milk-round').ok,false);assert.deepEqual(s,before);
  assert.ok(applyProduct(s,'cocoa-square').ok);assert.equal(s.studio.activeOrderId,null);
  assert.equal(o.status,'accepted');assert.equal(s.studio.draft.flavor,'chocolate');
});
test('mismatched cakes still use existing grading and proportionate reward',()=>{
  const {s,o}=fixture();prepareOrder(s,o.id,now);s.studio.draft.shape='square';s.studio.draft.flavor='vanilla';s.studio.draft.creamColor='#123456';
  const result=finishAndServe(s,o.id,false,now+1);assert.ok(result.ok);assert.ok(result.result.stars<5);assert.ok(result.coins<o.menu.price);
});
