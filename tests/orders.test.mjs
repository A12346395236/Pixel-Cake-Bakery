import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE } from '../js/data/config.js';
import { normalizeSave } from '../js/services/storage.js';
import { CUSTOMERS, ORDER_TYPES, INGREDIENTS, customerById } from '../js/orders/catalog.js';
import { generateOrder, createOrders, createInventory, normalizeOrders, localDate } from '../js/orders/model.js';
import { gradeCake, ingredientCost, isDecorationOnCake } from '../js/orders/grading.js';
import { syncOrdersInState, shouldSyncOrders, acceptOrderInState, deliverOrderInState, claimOrderInState, addExperience } from '../js/orders/actions.js';
import { createDocument, createDecoration } from '../js/studio/model.js';

const NOW=1800000000000;
const fresh=()=>structuredClone(DEFAULT_STATE);
function fixture(type='normal',customer='mei') {
  const state=fresh(),order=generateOrder(customer,type,NOW,()=>.3);
  state.orders.initialized=true;state.orders.active=[order];state.orders.nextArrivalAt=NOW+999999;
  return {state,order};
}
function perfectDocument(order) {
  const r=order.requirements,doc={...createDocument(),shape:r.shape,flavor:r.flavor,creamColor:r.creamColor,layers:r.layers||1};
  const fruit=r.allowedTypes?.find(type=>['strawberry','cherry','blueberry'].includes(type))||'strawberry';
  for(let i=0;i<(r.fruitCount||1);i++)doc.decorations.push(createDecoration(fruit,{x:210+i*28,y:310}));
  if(r.decoration)doc.decorations.push(createDecoration(r.decoration,{x:300,y:260}));
  return doc;
}
function addWork(state,doc,id=crypto.randomUUID()) {
  state.studio.works.push({id,name:'測試蛋糕',document:doc,createdAt:new Date(NOW).toISOString(),materials:[]});return id;
}
test('original and unlockable profiles have unique IDs, images and distinct preferences',()=>{
  assert.equal(CUSTOMERS.length,13);assert.equal(new Set(CUSTOMERS.map(c=>c.id)).size,CUSTOMERS.length);assert.equal(new Set(CUSTOMERS.map(c=>c.image)).size,CUSTOMERS.length);
  for(const c of CUSTOMERS){assert.ok(c.name&&c.personality&&c.favoriteFlavor&&c.favoriteDecoration);assert.equal(c.satisfaction,80);}
});
test('initial visitors are random distinct guests covering three order tiers',()=>{
  const a=fresh(),b=fresh();syncOrdersInState(a,NOW,()=>.1);syncOrdersInState(b,NOW,()=>.8);
  assert.equal(a.orders.active.length,3);assert.equal(new Set(a.orders.active.map(o=>o.customerId)).size,3);
  assert.deepEqual(a.orders.active.map(o=>o.type),['normal','advanced','special']);assert.notEqual(a.orders.active[0].customerId,b.orders.active[0].customerId);
  assert.equal(Object.values(a.customers).reduce((sum,c)=>sum+c.visits,0),3);
});
test('arrival engine does not overfill or generate customers before next time',()=>{
  const s=fresh();syncOrdersInState(s,NOW,()=>.3);assert.equal(shouldSyncOrders(s,NOW+1000),false);
  syncOrdersInState(s,NOW+50000,()=>.3);assert.equal(s.orders.active.length,3);
  s.orders.active.pop();s.orders.nextArrivalAt=NOW+100000;syncOrdersInState(s,NOW+50001,()=>.3);assert.equal(s.orders.active.length,2);
  syncOrdersInState(s,NOW+100001,()=>.3);assert.equal(s.orders.active.length,3);
});
test('ordinary, advanced, special requirements are usable and special restrictions satisfiable',()=>{
  for(const c of CUSTOMERS)for(const type of Object.keys(ORDER_TYPES))for(const rng of [()=>.01,()=>.5,()=>.99]){
    const order=generateOrder(c.id,type,NOW,rng),doc=perfectDocument(order),rating=gradeCake(order,doc,c);
    assert.ok(rating.checks.every(check=>check.passed));assert.equal(rating.stars,5);
    if(type==='special')assert.ok(order.requirements.allowedTypes.includes(order.requirements.decoration));
  }
});
test('accept extends countdown once; repeated accept is rejected',()=>{
  const {state,order}=fixture();const before=order.expiresAt;assert.ok(acceptOrderInState(state,order.id,NOW+1000).ok);assert.ok(order.expiresAt>before);
  const deadline=order.expiresAt;assert.equal(acceptOrderInState(state,order.id,NOW+2000).ok,false);assert.equal(order.expiresAt,deadline);
});
test('expired waiting orders cannot be accepted and accepted orders cannot deliver',()=>{
  const {state,order}=fixture();assert.equal(acceptOrderInState(state,order.id,order.expiresAt).code,'expired');
  acceptOrderInState(state,order.id,NOW);const id=addWork(state,perfectDocument(order));const stock=structuredClone(state.inventory);
  assert.equal(deliverOrderInState(state,order.id,id,order.expiresAt).code,'expired');assert.deepEqual(state.inventory,stock);
});
test('expiration persists history, lowers satisfaction, and gives no reward',()=>{
  const {state,order}=fixture();const coins=state.player.coins;state.orders.nextArrivalAt=NOW+9999999;
  syncOrdersInState(state,order.expiresAt,()=>.3);assert.equal(state.orders.active.length,0);assert.equal(state.orders.history[0].status,'expired');
  assert.equal(state.customers.mei.satisfaction,72);assert.equal(state.player.coins,coins);assert.equal(state.statistics.completedOrders,0);
});
test('a reviewed order never expires while its reward is unclaimed',()=>{
  const {state,order}=fixture();acceptOrderInState(state,order.id,NOW);const id=addWork(state,perfectDocument(order));deliverOrderInState(state,order.id,id,NOW+1);
  syncOrdersInState(state,NOW+99999999,()=>.3);assert.ok(state.orders.active.some(o=>o.id===order.id&&o.status==='reviewed'));
});
test('ingredient cost combines flavor, layers, decorations and brush strokes',()=>{
  const doc=createDocument();doc.layers=2;doc.flavor='strawberry';doc.decorations=[createDecoration('strawberry',{x:300,y:300}),createDecoration('cream',{x:330,y:310}),createDecoration('bow',{x:280,y:310})];
  doc.strokes=[{id:crypto.randomUUID(),color:'#fff1d4',size:10,points:[{x:300,y:300}]}];
  assert.deepEqual(ingredientCost(doc),{flour:4,egg:2,butter:2,cream:6,strawberry:3,ribbon:1});
});
test('insufficient inventory rejects delivery without any partial mutation',()=>{
  const {state,order}=fixture();acceptOrderInState(state,order.id,NOW);const id=addWork(state,perfectDocument(order));state.inventory.items.egg=0;
  const before=structuredClone(state);const result=deliverOrderInState(state,order.id,id,NOW+1);assert.equal(result.code,'inventory');assert.deepEqual(state,before);
});
test('full flow consumes stock on delivery, awards on claim and updates level and records',()=>{
  const {state,order}=fixture('special');const id=addWork(state,perfectDocument(order));const before=structuredClone(state),cost=ingredientCost(state.studio.works[0].document);
  assert.ok(acceptOrderInState(state,order.id,NOW).ok);assert.ok(deliverOrderInState(state,order.id,id,NOW+1).ok);assert.equal(order.result.stars,5);
  for(const [key,count]of Object.entries(cost))assert.equal(state.inventory.items[key],before.inventory.items[key]-count);
  assert.equal(state.player.coins,before.player.coins);assert.ok(state.orders.usedWorkIds.includes(id));assert.ok(state.customers.mei.satisfaction>80);
  const outcome=claimOrderInState(state,order.id,NOW+2);assert.ok(outcome.ok);assert.equal(state.player.coins,before.player.coins+580);assert.equal(state.player.level,2);assert.equal(state.player.experience,80);assert.equal(state.player.nextLevelExperience,150);
  assert.equal(state.statistics.completedOrders,1);assert.equal(state.statistics.todayRevenue,580);assert.equal(state.orders.active.length,0);assert.equal(state.orders.history[0].status,'completed');assert.ok(state.orders.receipts[order.id]);
});
test('repeat delivery and repeat claim cannot spend or award twice',()=>{
  const {state,order}=fixture();const id=addWork(state,perfectDocument(order));acceptOrderInState(state,order.id,NOW);deliverOrderInState(state,order.id,id,NOW+1);
  const afterDelivery=structuredClone(state);assert.equal(deliverOrderInState(state,order.id,id,NOW+2).ok,false);assert.deepEqual(state,afterDelivery);
  claimOrderInState(state,order.id,NOW+3);const afterClaim=structuredClone(state);assert.equal(claimOrderInState(state,order.id,NOW+4).code,'claimed');assert.deepEqual(state,afterClaim);
});
test('one saved cake cannot be reused for a different order',()=>{
  const {state,order}=fixture();const id=addWork(state,perfectDocument(order));acceptOrderInState(state,order.id,NOW);deliverOrderInState(state,order.id,id,NOW+1);claimOrderInState(state,order.id,NOW+2);
  const second=generateOrder('sen','normal',NOW+3,()=>.3);state.orders.active.push(second);acceptOrderInState(state,second.id,NOW+4);
  assert.equal(deliverOrderInState(state,second.id,id,NOW+5).code,'used');
});
test('mismatched shape flavor layers cream and required decoration lower rating',()=>{
  const {order}=fixture('advanced');const good=perfectDocument(order),bad=structuredClone(good);bad.shape=good.shape==='round'?'square':'round';bad.flavor='lemon';bad.layers=1;bad.creamColor='#97705b';bad.decorations=[];
  const grade=gradeCake(order,bad,customerById('mei'));assert.ok(grade.checks.every(c=>!c.passed));assert.equal(grade.stars,1);assert.ok(grade.coins<ORDER_TYPES.advanced.coins);
});
test('special order forbidden material caps score at three stars',()=>{
  const {order}=fixture('special');const doc=perfectDocument(order);doc.decorations.push(createDecoration('candy',{x:310,y:320}));
  const grade=gradeCake(order,doc,customerById('mei'));assert.ok(grade.stars<=3);assert.ok(grade.checks.some(c=>c.label==='限定裝飾材料'&&!c.passed));
});
test('off-cake and stacked decorations lower completeness; intentional variety earns creativity',()=>{
  const {order}=fixture(),doc=perfectDocument(order);doc.decorations.push(createDecoration('bow',{x:0,y:0}),createDecoration('star',{x:210,y:310}));
  const grade=gradeCake(order,doc,customerById('mei'));assert.ok(grade.integrity<100);assert.equal(isDecorationOnCake(doc,doc.decorations[1]),false);
  const creative=perfectDocument(order);creative.decorations.push(createDecoration('bow',{x:300,y:300}));creative.strokes.push({id:crypto.randomUUID(),color:'#fff1d4',size:16,points:[{x:300,y:300}]});
  assert.ok(gradeCake(order,creative,customerById('mei')).creativity>0);
});
test('JSON roundtrip preserves reviewed orders and anti-repeat receipts',()=>{
  const {state,order}=fixture();const id=addWork(state,perfectDocument(order));acceptOrderInState(state,order.id,NOW);deliverOrderInState(state,order.id,id,NOW+1);
  const loaded=normalizeSave(JSON.parse(JSON.stringify(state)));assert.deepEqual(loaded.orders.active[0].result,order.result);assert.ok(loaded.orders.usedWorkIds.includes(id));
  assert.ok(claimOrderInState(loaded,order.id,NOW+2).ok);const reloaded=normalizeSave(JSON.parse(JSON.stringify(loaded)));assert.equal(claimOrderInState(reloaded,order.id,NOW+3).code,'claimed');
});
test('old saves preserve DIY and gain supplies exactly once; zero stock stays zero',()=>{
  const old={version:1,player:{name:'舊店長',coins:777},studio:{draft:createDocument(),past:[],future:[],works:[]}};
  const loaded=normalizeSave(old);assert.equal(loaded.player.coins,777);assert.deepEqual(loaded.studio.draft,old.studio.draft);assert.equal(loaded.inventory.items.flour,INGREDIENTS.flour.initial);
  loaded.inventory.items.flour=0;const reloaded=normalizeSave(JSON.parse(JSON.stringify(loaded)));assert.equal(reloaded.inventory.items.flour,0);
});
test('daily income rolls over by local date without resetting lifetime order total',()=>{
  const {state,order}=fixture();state.statistics.revenueDate=localDate(NOW-86400000);state.statistics.todayRevenue=700;state.statistics.completedOrders=10;
  acceptOrderInState(state,order.id,NOW);const id=addWork(state,perfectDocument(order));deliverOrderInState(state,order.id,id,NOW+1);claimOrderInState(state,order.id,NOW+2);
  assert.equal(state.statistics.todayRevenue,180);assert.equal(state.statistics.completedOrders,11);assert.equal(state.statistics.revenueDate,localDate(NOW));
});
test('receipts are retained when display history reaches 60 entries',()=>{
  const s=fresh();s.orders.initialized=true;
  for(let i=0;i<65;i++){
    const order=generateOrder('mei','normal',NOW+i,()=>.3);s.orders.active=[order];s.inventory=createInventory();const id=addWork(s,perfectDocument(order));acceptOrderInState(s,order.id,NOW+i);deliverOrderInState(s,order.id,id,NOW+i);claimOrderInState(s,order.id,NOW+i);
  }
  assert.equal(s.orders.history.length,60);assert.equal(Object.keys(s.orders.receipts).length,65);assert.equal(s.orders.usedWorkIds.length,65);
});
test('invalid orders, customer data and inventory values normalize safely',()=>{
  const s=normalizeSave({version:1,orders:{initialized:true,active:[{id:'evil',type:'__proto__',customerId:'mei',status:'waiting',createdAt:1,expiresAt:2}],usedWorkIds:['ok','bad<script>']},inventory:{items:{flour:-10,egg:Infinity}},customers:{mei:{satisfaction:999,visits:-1}}});
  assert.equal(s.orders.active.length,0);assert.deepEqual(s.orders.usedWorkIds,['ok']);assert.equal(s.inventory.items.flour,0);assert.equal(s.customers.mei.satisfaction,80);
});
test('experience handles multiple levels and retains remainder',()=>{
  const player={level:1,experience:90,nextLevelExperience:100};addExperience(player,400);assert.deepEqual(player,{level:4,experience:40,nextLevelExperience:250});
});
