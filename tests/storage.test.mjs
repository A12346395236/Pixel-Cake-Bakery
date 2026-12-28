import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSave, writeSave } from '../js/services/storage.js';
import { DEFAULT_STATE } from '../js/data/config.js';

test('corrupt or unknown-version saves stay unavailable and retain original bytes',()=>{
  for(const original of ['{broken','null','{"version":999,"player":{"coins":555}}']) {
    let raw=original;
    globalThis.localStorage={getItem:()=>raw,setItem:(_key,value)=>{raw=value;}};
    assert.equal(loadSave().available,false);
    assert.equal(raw,original);
  }
});
test('temporarily blocked reads and writes report failure and can recover',()=>{
  globalThis.localStorage={getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('quota');}};
  assert.equal(loadSave().available,false);
  assert.equal(writeSave(DEFAULT_STATE),false);
  let raw=null;
  globalThis.localStorage={getItem:()=>raw,setItem:(_key,value)=>{raw=value;}};
  assert.equal(writeSave(DEFAULT_STATE),true);
  assert.deepEqual(loadSave().state,DEFAULT_STATE);
});
