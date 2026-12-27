import test from 'node:test';
import assert from 'node:assert/strict';
import { createDocument, createStudio, createDecoration, normalizeStudio, normalizeDocument, commitDocument, undo, redo, clone, toStagePoint, hitDecoration, summarizeMaterials } from '../js/studio/model.js';
import { normalizeSave } from '../js/services/storage.js';
import { LIMITS, MATERIALS } from '../js/studio/catalog.js';

test('all original pixel sprites are 8 × 8 and reference valid colors', () => {
  for (const material of MATERIALS) {
    assert.equal(material.pixels.length, 8);
    for (const row of material.pixels) { assert.equal(row.length, 8); for (const pixel of row) if (pixel !== '.') assert.ok(material.palette[pixel]); }
  }
});
test('existing v1 save preserves player, settings and stats while adding a studio', () => {
  const save = normalizeSave({ version:1, player:{name:'原店長',coins:777,level:4,experience:50,nextLevelExperience:200}, statistics:{todayRevenue:123,completedOrders:9}, settings:{reduceMotion:true} });
  assert.equal(save.player.name,'原店長'); assert.equal(save.player.coins,777); assert.equal(save.player.level,4); assert.equal(save.settings.reduceMotion,true);
  assert.equal(save.statistics.todayRevenue,123); assert.equal(save.statistics.completedOrders,9); assert.deepEqual(save.studio,createStudio());
});
test('material instances have unique IDs and independent transforms', () => {
  const a=createDecoration('strawberry',{x:200,y:250}),b=createDecoration('strawberry',{x:210,y:270});
  assert.notEqual(a.id,b.id); a.rotation=45; assert.equal(b.rotation,0); assert.equal(a.width,44); assert.equal(a.height,44);
});
test('CSS to game coordinate mapping is independent of viewport and DPR', () => {
  assert.deepEqual(toStagePoint(160,220,{left:10,top:100,width:300,height:240}),{x:300,y:240});
  assert.deepEqual(toStagePoint(760,700,{left:10,top:100,width:1500,height:1200}),{x:300,y:240});
});
test('undo/redo restore full documents, transforms and cream strokes exactly', () => {
  const studio=createStudio(), initial=clone(studio.draft), next=clone(initial);
  next.shape='heart'; next.layers=3; next.creamColor='#f5b7c8';
  next.decorations.push({...createDecoration('bow',{x:260,y:280}),rotation:90,scale:1.8});
  next.strokes.push({id:crypto.randomUUID(),color:'#c6e5d2',size:22,points:[{x:200,y:280},{x:250,y:290}]});
  commitDocument(studio,next); const expected=clone(studio.draft);
  assert.ok(undo(studio)); assert.deepEqual(studio.draft,initial); assert.ok(redo(studio)); assert.deepEqual(studio.draft,expected);
});
test('a new edit after undo clears only redo branch', () => {
  const studio=createStudio(); commitDocument(studio,{...studio.draft,layers:2}); commitDocument(studio,{...studio.draft,layers:3}); undo(studio);
  commitDocument(studio,{...studio.draft,shape:'heart'}); assert.equal(studio.future.length,0); assert.equal(studio.draft.layers,2);
});
test('no-op edits do not consume history; history is bounded', () => {
  const studio=createStudio(); assert.equal(commitDocument(studio,studio.draft),false);
  for(let i=0;i<35;i++)commitDocument(studio,{...studio.draft,layers:i%2+1});
  assert.equal(studio.past.length,LIMITS.history); assert.equal(studio.future.length,0);
});
test('clear removes decorations and strokes and can be undone', () => {
  const studio=createStudio(); const doc=clone(studio.draft); doc.decorations.push(createDecoration('cream',{x:300,y:300}));
  doc.strokes.push({id:crypto.randomUUID(),color:'#f5b7c8',size:16,points:[{x:300,y:300}]}); commitDocument(studio,doc);
  commitDocument(studio,{...doc,decorations:[],strokes:[]}); assert.equal(studio.draft.decorations.length,0); undo(studio); assert.deepEqual(studio.draft,doc);
});
test('transformed hit test chooses topmost item and respects rotation and scale', () => {
  const doc=createDocument(),a=createDecoration('bow',{x:300,y:250}),b=createDecoration('star',{x:300,y:250});
  b.rotation=45; b.scale=2; doc.decorations=[a,b]; assert.equal(hitDecoration(doc,{x:300,y:250}).id,b.id); assert.equal(hitDecoration(doc,{x:0,y:0}),undefined);
});
test('malformed material data is rejected or clamped without executing it', () => {
  const doc=normalizeDocument({shape:'<script>',layers:999,creamColor:'url(x)',decorations:[{id:'bad',type:'strawberry',x:999,y:-5,scale:100,rotation:Infinity},{id:'bad',type:'star'},{id:'x',type:'evil'}]});
  assert.equal(doc.shape,'round'); assert.equal(doc.layers,1); assert.equal(doc.creamColor,'#fff1d4'); assert.equal(doc.decorations.length,1);
  assert.equal(doc.decorations[0].x,600); assert.equal(doc.decorations[0].y,0); assert.equal(doc.decorations[0].scale,2.5); assert.equal(doc.decorations[0].rotation,0);
});
test('non-finite cream points and malformed stroke entries are discarded', () => {
  const doc=normalizeDocument({strokes:[null,{id:'a',color:'#f5b7c8',size:100,points:[null,{x:Infinity,y:4},{x:200,y:230}]}]});
  assert.equal(doc.strokes.length,1); assert.equal(doc.strokes[0].size,48); assert.deepEqual(doc.strokes[0].points,[{x:200,y:230}]);
});
test('saved work and persisted undo stack survive JSON roundtrip with rebuilt materials', () => {
  const studio=createStudio(); commitDocument(studio,{...studio.draft,layers:3,flavor:'strawberry'});
  studio.works.push({id:crypto.randomUUID(),name:'草莓<script>',createdAt:new Date().toISOString(),document:clone(studio.draft),materials:['untrusted']});
  const loaded=normalizeStudio(JSON.parse(JSON.stringify(studio))); assert.deepEqual(loaded.draft,studio.draft); assert.deepEqual(loaded.past,studio.past);
  assert.equal(loaded.works[0].name,'草莓<script>'); assert.deepEqual(loaded.works[0].materials,summarizeMaterials(studio.draft));
});
test('saved work snapshots do not change when draft changes', () => {
  const studio=createStudio(); studio.works.push({document:clone(studio.draft)}); studio.draft.layers=3; assert.equal(studio.works[0].document.layers,1);
});
