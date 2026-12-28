import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE } from '../js/data/config.js';
import { normalizeSave } from '../js/services/storage.js';
import { CATEGORIES, PIECES, TIERS, arrivalPool } from '../js/decor/catalog.js';
import { createDecor, defaultRoom } from '../js/decor/model.js';
import { applyPiece, buyPiece, restoreLayout, upgradeShop } from '../js/decor/actions.js';
import { placeFurniture } from '../js/growth/actions.js';
import { syncOrdersInState, shouldSyncOrders } from '../js/orders/actions.js';

const fresh=()=>structuredClone(DEFAULT_STATE);
const reload=s=>normalizeSave(JSON.parse(JSON.stringify(s)));
const now=Date.now();
test('24 catalog items span eight categories, each with one starter and two alternatives',()=>{
  assert.equal(new Set(PIECES.map(p=>p.id)).size,24);
  assert.equal(Object.keys(CATEGORIES).length,8);
  for (const key of Object.keys(CATEGORIES)) {
    assert.equal(PIECES.filter(p=>p.category===key).length,3);
    assert.equal(PIECES.filter(p=>p.category===key && !p.price).length,1);
  }
});
test('legacy decor migrates with starting layout, old growth furniture, player and inventory intact',()=>{
  const s=fresh();delete s.shopDecor;placeFurniture(s,'fern');s.player.coins=700;s.inventory.items.milk=4;
  const migrated=reload(s);
  assert.deepEqual(migrated.shopDecor,createDecor());assert.equal(migrated.growth.furniture,'fern');
  assert.equal(migrated.player.coins,700);assert.equal(migrated.inventory.items.milk,4);
  assert.deepEqual(reload(migrated),migrated);
});
test('purchase changes only ownership and wallet, equipping and swapping cost nothing',()=>{
  const s=fresh();const before=s.player.coins;
  assert.ok(buyPiece(s,'mint-wall').ok);assert.deepEqual(s.shopDecor.rooms.hall,defaultRoom());
  assert.ok(applyPiece(s,'hall','mint-wall',5,10).ok);
  assert.deepEqual(s.shopDecor.rooms.hall.wall,{id:'mint-wall',x:0,y:0});
  assert.ok(applyPiece(s,'hall','cream-wall',0,0).ok);
  assert.equal(buyPiece(s,'mint-wall').ok,false);
  assert.ok(reload(s).shopDecor.owned.includes('mint-wall'));assert.equal(s.player.coins,before-90);
});
test('locked items, invalid areas, unknown IDs, and unaffordable purchases leave state intact',()=>{
  const s=fresh();s.player.coins=50;const before=structuredClone(s);
  for(const id of ['mint-wall','gold-sign','berry-plant','constructor']) assert.equal(buyPiece(s,id).ok,false);
  assert.equal(applyPiece(s,'garden','oak-floor',0,0).ok,false);
  assert.equal(applyPiece(s,'hall','mint-wall',0,0).ok,false);
  assert.equal(applyPiece(s,'hall','house-sign',Infinity,0).ok,false);
  assert.deepEqual(s,before);
});
test('special furniture requires the actual achievement receipt and becomes permanent',()=>{
  const s=fresh();assert.equal(buyPiece(s,'berry-plant').ok,false);
  s.growth.claims.push('first-cake');assert.ok(buyPiece(s,'berry-plant').ok);
  assert.ok(applyPiece(s,'hall','berry-plant',4,8).ok);assert.deepEqual(reload(s).shopDecor,s.shopDecor);
});
test('second area is independent and placement stays inside scene bounds',()=>{
  const s=fresh();assert.ok(upgradeShop(s,2).ok);assert.ok(buyPiece(s,'marble-counter').ok);
  assert.ok(applyPiece(s,'garden','marble-counter',600,-300).ok);
  assert.deepEqual(reload(s).shopDecor.rooms.garden.counter,{id:'marble-counter',x:82,y:-20});
  assert.equal(s.shopDecor.rooms.hall.counter.id,'wood-counter');
  assert.ok(applyPiece(s,'hall','marble-counter',2,3).ok);
  assert.equal(s.shopDecor.owned.filter(id=>id==='marble-counter').length,1);
});
test('upgrades validate cost and exact next tier; retries cannot buy another tier',()=>{
  const s=fresh();s.player.coins=1850;assert.equal(upgradeShop(s,3).ok,false);
  assert.ok(upgradeShop(s,2).ok);assert.equal(upgradeShop(s,2).ok,false);assert.equal(s.player.coins,1250);
  s.player.coins--;assert.equal(upgradeShop(s,3).ok,false);s.player.coins++;
  assert.ok(upgradeShop(s,3).ok);assert.equal(s.player.coins,0);assert.equal(upgradeShop(s,4).ok,false);
});
test('arrival pool and save validation respect each tier including fourth and fifth seat',()=>{
  for(const tier of TIERS) {
    const s=fresh();s.player.coins=3000;
    for(let level=2;level<=tier.level;level++) upgradeShop(s,level);
    syncOrdersInState(s,now,()=>.1);
    let time=now;
    while(s.orders.active.length<tier.capacity) {
      time=s.orders.nextArrivalAt;assert.ok(shouldSyncOrders(s,time));
      syncOrdersInState(s,time,()=>.87);
    }
    assert.equal(reload(s).orders.active.length,tier.capacity);
    assert.equal(new Set(s.orders.active.map(o=>o.customerId)).size,tier.capacity);
    assert.equal(shouldSyncOrders(s,time),false);
    const pool=arrivalPool(tier.level,true);
    assert.equal(pool.filter(t=>t==='special').length,tier.level);assert.equal(pool.at(-1),'festival');
  }
});
test('the same arrival draw is advanced at shop Lv1 and special at shop Lv2',()=>{
  for (const [level,expected] of [[1,'advanced'],[2,'special']]) {
    const s=fresh();if(level===2)upgradeShop(s,2);syncOrdersInState(s,now,()=>.2);
    s.orders.active.pop();syncOrdersInState(s,s.orders.nextArrivalAt,()=>.74);
    assert.equal(s.orders.active.at(-1).type,expected);
  }
});
test('restore clears all room layouts while retaining purchases, upgrades and original growth progress',()=>{
  const s=fresh();upgradeShop(s,2);buyPiece(s,'blue-window');applyPiece(s,'garden','blue-window',25,-4);placeFurniture(s,'fern');
  const before=structuredClone(s);restoreLayout(s);
  assert.deepEqual(s.shopDecor.rooms,{hall:defaultRoom(),garden:defaultRoom()});
  assert.deepEqual(s.shopDecor.owned,before.shopDecor.owned);assert.deepEqual(s.player,before.player);
  assert.equal(s.shopDecor.level,2);assert.equal(s.growth.furniture,'');assert.deepEqual(s.growth.daily,before.growth.daily);
});
test('malformed layouts cannot equip unknown, unowned, or wrong-category items',()=>{
  const s=fresh();s.shopDecor.owned.push('mint-wall','mint-wall','unknown');
  s.shopDecor.rooms.hall.plant={id:'mint-wall',x:8,y:6};s.shopDecor.rooms.hall.sign={id:'gold-sign'};
  s.shopDecor.rooms.hall.seating={id:'oak-seats',x:10000,y:'invalid'};s.shopDecor.rooms.garden=defaultRoom();
  const d=reload(s).shopDecor;
  assert.equal(d.rooms.hall.plant.id,'house-plant');assert.equal(d.rooms.hall.sign.id,'house-sign');
  assert.deepEqual(d.rooms.hall.seating,{id:'oak-seats',x:4,y:0});
  assert.equal(d.owned.length,9);assert.equal(d.rooms.garden,undefined);
});
