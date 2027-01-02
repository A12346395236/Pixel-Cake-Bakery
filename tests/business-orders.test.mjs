import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE } from '../js/data/config.js';
import { syncBusinessDay } from '../js/business/model.js';
import { trackBusiness } from '../js/business/tracking.js';
import { prepareOrder, finishAndServe } from '../js/menu/actions.js';
import { syncOrdersInState } from '../js/orders/actions.js';
import { claimBusinessTask } from '../js/business/actions.js';
import { normalizeSave } from '../js/services/storage.js';

test('three real orders complete the daily order goal and income goal without duplicating receipts',()=>{
  const now=Date.now(),s=structuredClone(DEFAULT_STATE);
  syncBusinessDay(s,now,()=>.01);syncOrdersInState(s,now,()=>.01);
  const ids=s.orders.active.map(o=>o.id);
  let total=0;
  for(const id of ids){
    prepareOrder(s,id,now);
    const before=structuredClone(s);
    const result=finishAndServe(s,id,false,now+1);
    assert.ok(result.ok);total+=result.coins;
    trackBusiness(before,s,now+1);
  }
  assert.equal(s.business.today.orders,3);
  assert.equal(s.business.today.income,total);
  assert.equal(s.statistics.todayRevenue,total);
  assert.equal(Object.keys(s.orders.receipts).length,3);
  assert.ok(claimBusinessTask(s,'orders-3',s.business.date,now+2).ok);
  assert.ok(claimBusinessTask(s,'income-100',s.business.date,now+2).ok);
  assert.equal(claimBusinessTask(s,'orders-3',s.business.date,now+3).ok,false);
  assert.deepEqual(normalizeSave(s).business.today.claims,['orders-3','income-100']);
});
