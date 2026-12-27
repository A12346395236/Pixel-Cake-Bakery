import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE } from '../js/data/config.js';
import { INGREDIENTS } from '../js/market/catalog.js';
import { buyInState } from '../js/market/actions.js';
import { ingredientCost, deliveryCost } from '../js/market/recipe.js';
import { normalizeSave } from '../js/services/storage.js';
import { createDocument, createDecoration } from '../js/studio/model.js';
import { FLAVORS, MATERIALS, LIMITS } from '../js/studio/catalog.js';
import { bakeInState } from '../js/studio/store.js';
import { generateOrder } from '../js/orders/model.js';
import { acceptOrderInState, deliverOrderInState } from '../js/orders/actions.js';

const fresh = () => structuredClone(DEFAULT_STATE);
const reload = state => normalizeSave(JSON.parse(JSON.stringify(state)));
const date = '2026-01-01T00:00:00Z';
const bake = (state, doc = createDocument(), id = 'test-cake') => bakeInState(state,id,'手作蛋糕',doc,date);

test('every stocked product has a use in a real DIY recipe', () => {
  const used = new Set();
  for (const { id } of FLAVORS) {
    const doc = createDocument();
    doc.flavor = id;
    doc.decorations = MATERIALS.map(m => createDecoration(m.type, {x:300,y:280}));
    Object.keys(ingredientCost(doc)).forEach(key => used.add(key));
  }
  assert.deepEqual(used,new Set(Object.keys(INGREDIENTS)));
});

test('purchases reject invalid quantity, unavailable stock space, level or funds without spending', () => {
  for (const [key, quantity, coins, stock] of [
    ['milk',0,120,0],['milk',1.5,120,0],['milk',100,1000,0],['milk',NaN,100,0],
    ['kiwi',1,100,0],['milk',2,9,0],['milk',1,100,999999999],['constructor',1,100,0],
  ]) {
    const state = fresh(); state.player.coins = coins; state.inventory.items.milk = stock;
    const before = structuredClone(state);
    assert.equal(buyInState(state,key,quantity).ok,false);
    assert.deepEqual(state,before);
  }
});

test('exact funds and unlock level allow purchase of multiple units', () => {
  const state = fresh();
  state.player.level = 2; state.player.coins = 24;
  assert.ok(buyInState(state,'kiwi',2).ok);
  assert.equal(state.player.coins,0);
  assert.equal(reload(state).inventory.items.kiwi,2);
});

test('shop, baking, storage migration and delivery share one ingredient ledger', () => {
  let state = fresh();
  state.inventory.items.milk = 0;
  assert.ok(buyInState(state,'milk',3).ok);
  const before = structuredClone(state.inventory.items);
  const doc = createDocument(); doc.layers = 2;
  doc.decorations.push(createDecoration('candy',{x:300,y:290}));
  assert.ok(bake(state,doc).ok);
  state = reload(state);
  assert.equal(state.player.coins,1265);
  for (const [key,amount] of Object.entries(ingredientCost(doc)))
    assert.equal(state.inventory.items[key],before[key]-amount);
  assert.equal(state.inventory.items.sugar,before.sugar-3);
  assert.deepEqual(deliveryCost(state.studio.works[0]),{});
  const now = Date.now(), order = generateOrder('mei','normal',now);
  state.orders.active.push(order);
  acceptOrderInState(state,order.id,now);
  const paidStock = structuredClone(state.inventory);
  assert.ok(deliverOrderInState(state,order.id,'test-cake',now).ok);
  assert.deepEqual(reload(state).inventory,paidStock);
});

test('short recipe, duplicate finish and full display case do not consume anything', () => {
  const state = fresh();
  state.inventory.items.vanilla = 0;
  const before = structuredClone(state);
  assert.equal(bake(state).code,'inventory');
  assert.deepEqual(state,before);
  state.inventory.items.vanilla = 30;
  assert.ok(bake(state).ok);
  const paid = structuredClone(state.inventory);
  assert.equal(bake(state).code,'duplicate');
  while (state.studio.works.length < LIMITS.works) state.studio.works.push({...state.studio.works[0], id:crypto.randomUUID()});
  assert.equal(bake(state,createDocument(),'overflow').code,'full');
  assert.deepEqual(state.inventory,paid);
});

test('new recipes use milk and sugar per layer and charge decorations, strokes and flavor', () => {
  const doc = createDocument();
  doc.flavor = 'chocolate'; doc.layers = 2; doc.strokes = [{},{}];
  doc.decorations = ['macaron','cookie','sprinkles','chocolate','chocolate'].map(type=>({type}));
  assert.deepEqual(ingredientCost(doc),{flour:4,egg:2,butter:2,cream:6,milk:2,sugar:2,chocolate:4,cocoa:2,macaron:1,cookie:1,sprinkles:1});
});

test('old works use their original unpaid recipe and zero stock survives subsequent loads', () => {
  const old = fresh();
  delete old.inventory.items.milk;
  old.studio.works.push({id:'old',name:'舊作品',createdAt:date,document:createDocument()});
  const state = reload(old);
  assert.equal(state.inventory.items.milk,30);
  state.inventory.items.milk = 0;
  assert.equal(reload(state).inventory.items.milk,0);
  assert.deepEqual(deliveryCost(state.studio.works[0]),{flour:2,egg:1,butter:1,cream:2,vanilla:1});
});
