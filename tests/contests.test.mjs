import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE } from '../js/data/config.js';
import { normalizeSave } from '../js/services/storage.js';
import { createDocument, createDecoration } from '../js/studio/model.js';
import { assessCake, assessOrderCake, scoreGrade, normalizeAssessment } from '../js/scoring/assessment.js';
import { contestWeek, currentContests, medalFor, MEDALS } from '../js/contests/catalog.js';
import { entryWorks, checkConditions, enterContest } from '../js/contests/actions.js';
import { isUnlocked } from '../js/growth/rules.js';
import { ingredientCost } from '../js/market/recipe.js';
import { bakeInState } from '../js/studio/store.js';
import { collectWork } from '../js/growth/actions.js';
import { generateOrder } from '../js/orders/model.js';
import { customerById } from '../js/orders/catalog.js';
import { prepareOrder, finishAndServe } from '../js/menu/actions.js';
import { transactState, getState } from '../js/state.js';

const now=new Date(2027,0,6,12).getTime();
const fresh=()=>structuredClone(DEFAULT_STATE);
const reload=s=>normalizeSave(JSON.parse(JSON.stringify(s)));
const contest=type=>currentContests(now).find(c=>c.type===type);
function rich(){
 const doc=createDocument();
 const types=['strawberry','flower','cream','chocolate','candy'];
 doc.decorations=types.map((t,i)=>createDecoration(t,{x:210+i*42,y:300+(i%2)*24}));
 return doc;
}
function work(s,doc=createDocument(),id='cake-1'){
 s.studio.works.push({id,name:'測試蛋糕',createdAt:new Date(now).toISOString(),document:doc,ingredientsPaid:true});
 return s;
}

test('rubric is deterministic, normalized and never changes a cake',()=>{
 const doc=rich(),before=structuredClone(doc);
 assert.deepEqual(assessCake(doc),assessCake(doc));assert.deepEqual(doc,before);
 const a=assessCake(doc);assert.equal(a.details.length,5);
 assert.equal(a.total,a.details.reduce((n,d)=>n+d.score,0));
 assert.ok(a.total>=90);assert.ok(assessCake(createDocument()).total<a.total);
});

test('all past contest snapshots survive more than sixty challenges with permanent receipts',()=>{
 const s=work(fresh(),rich());
 for(let i=0;i<65;i++){
  const time=new Date(2025,0,6+i*7,12).getTime(),id=currentContests(time).find(c=>c.type==='free').id;
  assert.ok(enterContest(s,id,'cake-1',time).ok);
 }
 const loaded=reload(s);assert.equal(loaded.competitions.history.length,65);
 assert.equal(Object.keys(loaded.competitions.receipts).length,65);
 assert.equal(loaded.competitions.history[0].assessment.total,100);
});
test('off-cake fruit cannot satisfy customer requirements in the new assessment',()=>{
 const order=generateOrder('mei','advanced',now,()=>0,'off-cake-order');
 const doc={...createDocument(),...order.requirements};
 doc.decorations=Array.from({length:order.requirements.fruitCount},()=>createDecoration('strawberry',{x:20,y:20}));
 doc.decorations.push(createDecoration(order.requirements.decoration,{x:300,y:300}));
 const off=assessOrderCake(order,doc,customerById('mei'));
 doc.decorations.filter(d=>d.type==='strawberry').forEach((d,i)=>{d.x=280+i*16;d.y=300;});
 assert.ok(assessOrderCake(order,doc,customerById('mei')).details[4].score>off.details[4].score);
});
test('all five grade boundaries and challenge medal thresholds are exact',()=>{
 for(const [n,name]of [[100,'完美蛋糕'],[90,'完美蛋糕'],[89,'優秀蛋糕'],[80,'優秀蛋糕'],[79,'美味蛋糕'],[70,'美味蛋糕'],[69,'普通蛋糕'],[60,'普通蛋糕'],[59,'需要再加強'],[0,'需要再加強']])assert.equal(scoreGrade(n),name);
 for(const [n,m]of [[100,'gold'],[90,'gold'],[89,'silver'],[80,'silver'],[79,'bronze'],[70,'bronze'],[69,'participation'],[0,'participation']])assert.equal(medalFor(n),m);
});
test('off-cake and stacked decorations lower actual completeness and finesse',()=>{
 const doc=rich(),base=assessCake(doc);
 const stacked=structuredClone(doc);stacked.decorations.forEach(d=>{d.x=300;d.y=300;});
 assert.ok(assessCake(stacked).details[3].score<base.details[3].score);
 const off=structuredClone(doc);off.decorations.forEach(d=>{d.x=20;d.y=20;});
 assert.equal(assessCake(off).details[0].score,0);assert.ok(assessCake(off).total<base.total);
});
test('paint contributes only when visible on cake; color and scale affect real scores',()=>{
 const doc=createDocument();
 doc.strokes=[{id:'paint',color:'#f5b7c8',size:12,points:[{x:260,y:300},{x:280,y:300},{x:300,y:300}]}];
 assert.ok(assessCake(doc).details[1].score>0);
 doc.strokes[0].points=[{x:10,y:10},{x:20,y:20}];
 assert.equal(assessCake(doc).details[1].score,0);assert.equal(assessCake(doc).details[0].score,0);
 const a=rich(),b=structuredClone(a);b.creamColor=b.spongeColor;
 assert.ok(assessCake(a).details[2].score>assessCake(b).details[2].score);
 const upper=structuredClone(a);upper.spongeColor=upper.spongeColor.toUpperCase();upper.creamColor=upper.creamColor.toUpperCase();
 assert.equal(assessCake(upper).total,assessCake(a).total);
 b.decorations.forEach(d=>d.scale=2.5);assert.ok(assessCake(b).details[3].score<assessCake(a).details[3].score);
});
test('customer match is calculated from actual order requirements, not randomness',()=>{
 const order=generateOrder('mei','normal',now,()=>0,'test-order');
 const doc={...createDocument(),...order.requirements};
 const customer=customerById(order.customerId),match=assessOrderCake(order,doc,customer);
 assert.equal(match.details[4].score,20);
 doc.shape=doc.shape==='round'?'square':'round';doc.flavor='lemon';doc.creamColor='#123456';
 assert.equal(assessOrderCake(order,doc,customer).details[4].score,0);
});
test('five themes are available and local Monday deadline advances by calendar week',()=>{
 const week=contestWeek(now);assert.equal(new Date(week.startsAt).getDay(),1);
 assert.equal(new Date(week.startsAt).getHours(),0);assert.equal(new Date(week.endsAt).getDay(),1);
 assert.equal(currentContests(now).length,5);
 assert.notEqual(contestWeek(week.endsAt).key,week.key);
 assert.equal(contestWeek(week.endsAt-1).key,week.key);
});
test('each theme checks actual flavor, cream color, shape and placed decorations',()=>{
 const doc=rich();
 assert.ok(!checkConditions(contest('weekly'),doc).ok);doc.flavor='strawberry';
 assert.ok(checkConditions(contest('weekly'),doc).ok);
 doc.decorations.find(d=>d.type==='flower').x=20;
 assert.ok(!checkConditions(contest('weekly'),doc).ok);
 doc.flavor='chocolate';assert.ok(checkConditions(contest('flavor'),doc).ok);
 doc.creamColor='#F5B7C8';assert.ok(checkConditions(contest('color'),doc).ok);
 doc.shape='heart';assert.ok(checkConditions(contest('shape'),doc).ok);
 assert.ok(checkConditions(contest('free'),createDocument()).ok);
});
test('entry awards gold atomically without changing ingredients or adding a bake',()=>{
 const s=work(fresh(),rich()),before=structuredClone(s);
 const r=enterContest(s,contest('free').id,'cake-1',now);
 assert.ok(r.ok);assert.equal(r.record.medal,'gold');
 assert.equal(s.player.coins,before.player.coins+MEDALS.gold.coins);
 assert.deepEqual(s.inventory,before.inventory);assert.deepEqual(s.growth.bakes,before.growth.bakes);
 assert.ok(isUnlocked(s,'medalTopper'));assert.ok(s.growth.unlocked.includes('medalTopper'));
 assert.equal(s.competitions.history.length,1);
});
test('silver awards actual special materials, bronze and participation also grant XP',()=>{
 const doc=createDocument();doc.decorations=[createDecoration('cream',{x:270,y:300}),createDecoration('strawberry',{x:330,y:300})];
 const s=work(fresh(),doc),r=enterContest(s,contest('free').id,'cake-1',now);
 assert.ok(r.ok);assert.equal(r.record.medal,'silver');
 assert.equal(s.inventory.items.macaron,5);assert.equal(s.inventory.items.flower,25);
 assert.equal(r.record.reward.xp,MEDALS.silver.xp);
 const bronze=work(fresh(),{...createDocument(),decorations:[createDecoration('cream',{x:300,y:300})]});
 const br=enterContest(bronze,contest('free').id,'cake-1',now);assert.equal(br.record.medal,'bronze');assert.equal(br.record.reward.xp,90);
 const low=rich();low.decorations.forEach(d=>{d.x=10;d.y=10;});
 const p=work(fresh(),low),rp=enterContest(p,contest('free').id,'cake-1',now);
 assert.equal(rp.record.medal,'participation');assert.equal(rp.record.reward.coins,90);
});
test('same event cannot reward twice, including after JSON reload and history trimming',()=>{
 let s=work(fresh(),rich());const id=contest('free').id;
 assert.ok(enterContest(s,id,'cake-1',now).ok);s=reload(s);
 const before=structuredClone(s);assert.equal(enterContest(s,id,'cake-1',now).ok,false);assert.deepEqual(s,before);
 s.competitions.history=[];s=reload(s);assert.equal(enterContest(s,id,'cake-1',now).ok,false);assert.ok(isUnlocked(s,'medalTopper'));
});
test('new weeks are new contests; one work can join different themes but not duplicate an event',()=>{
 const s=work(fresh(),rich());const a=enterContest(s,contest('free').id,'cake-1',now);assert.ok(a.ok);
 s.studio.works[0].document.flavor='chocolate';
 assert.ok(enterContest(s,contest('flavor').id,'cake-1',now).ok);
 const next=contestWeek(now).endsAt;
 assert.ok(enterContest(s,currentContests(next).find(c=>c.type==='free').id,'cake-1',next).ok);
 assert.equal(s.competitions.history.length,3);
});
test('expired, unmet, missing, stale and locked entries cause no partial mutation',()=>{
 for(const mode of ['expired','unmet','missing','stale','locked']){
  const s=work(fresh(),rich());let id=contest('free').id,time=now,w='cake-1',expected=null;
  if(mode==='expired')time=contestWeek(now).endsAt;
  if(mode==='unmet')id=contest('weekly').id;
  if(mode==='missing')w='missing';
  if(mode==='stale')expected=createDocument();
  if(mode==='locked')s.studio.works[0].document.decorations.push(createDecoration('medalTopper',{x:300,y:300}));
  const before=structuredClone(s);assert.equal(enterContest(s,id,w,time,expected).ok,false,mode);assert.deepEqual(s,before,mode);
 }
});
test('works and collection share cake source IDs; history survives deleting both',()=>{
 const s=work(fresh(),rich());assert.ok(collectWork(s,'cake-1').ok);assert.equal(entryWorks(s).length,1);
 s.studio.works=[];assert.equal(entryWorks(s).length,1);
 const r=enterContest(s,contest('free').id,'cake-1',now);assert.ok(r.ok);
 s.growth.album=[];s.studio.draft.shape='square';
 const loaded=reload(s);assert.deepEqual(loaded.competitions.history[0].document,r.record.document);
 assert.equal(loaded.competitions.history[0].assessment.total,r.record.assessment.total);
 assert.equal(loaded.competitions.history[0].reward.coins,900);
});
test('old saves migrate with empty contests and retain all existing gameplay fields',()=>{
 const old=work(fresh());delete old.competitions;
 const next=reload(old);assert.deepEqual(next.competitions,{history:[],receipts:{},unlocked:[]});
 assert.deepEqual(next.player,old.player);assert.deepEqual(next.studio.works[0].document,old.studio.works[0].document);
 assert.deepEqual(next.inventory,old.inventory);assert.deepEqual(next.orders,old.orders);
});
test('limited topper remains unlocked and uses the same sugar inventory recipe',()=>{
 let s=work(fresh(),rich());assert.ok(!isUnlocked(s,'medalTopper'));
 assert.ok(enterContest(s,contest('free').id,'cake-1',now).ok);s=reload(s);
 const doc=createDocument();doc.decorations=[createDecoration('medalTopper',{x:300,y:300})];
 assert.equal(ingredientCost(doc).sugar,2);
 const before=s.inventory.items.sugar;
 assert.ok(bakeInState(s,'limited-work','獎章蛋糕',doc,new Date(now).toISOString()).ok);
 assert.equal(s.inventory.items.sugar,before-2);assert.ok(isUnlocked(reload(s),'medalTopper'));
});
test('direct delivery returns full assessment and preserves customer reward receipt',()=>{
 const s=fresh(),o=generateOrder('mei','normal',now,()=>0,'order-score');
 s.orders.active=[o];prepareOrder(s,o.id,now);
 const result=finishAndServe(s,o.id,true,now+1);
 assert.ok(result.ok);assert.equal(result.result.assessment.details.length,5);
 const loaded=reload(s);assert.equal(loaded.orders.history[0].result.assessment.total,result.result.assessment.total);
 assert.equal(loaded.orders.receipts[o.id].coins,result.coins);
 assert.equal(finishAndServe(loaded,o.id,true,now+2).ok,false);
});
test('malformed score records are rejected and missing receipts repaired from valid history',()=>{
 let s=work(fresh(),rich());enterContest(s,contest('free').id,'cake-1',now);
 s.competitions.receipts={};s=reload(s);assert.ok(s.competitions.receipts[contest('free').id]);
 const score=structuredClone(s.competitions.history[0].assessment);score.total=0;
 assert.equal(normalizeAssessment(score),null);
 s.competitions.history[0].assessment=score;assert.equal(reload(s).competitions.history.length,0);
});
test('capacity checks do not silently lose material or coin rewards',()=>{
 const s=work(fresh(),rich());s.player.coins=999999999;const before=structuredClone(s);
 assert.equal(enterContest(s,contest('free').id,'cake-1',now).ok,false);assert.deepEqual(s,before);
});

test('durable transaction cancels a failed contest save, retries once, and serializes duplicate submissions',async()=>{
 let raw=JSON.stringify(work(fresh(),rich())),blocked=true,tail=Promise.resolve();
 globalThis.localStorage={getItem:()=>raw,setItem:(_k,v)=>{if(blocked)throw Error('quota');raw=v;}};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:(_name,callback)=>{
   const next=tail.then(callback);tail=next.catch(()=>{});return next;
 }}}});
 const id=contest('free').id;
 const before=raw;
 const failed=await transactState(s=>enterContest(s,id,'cake-1',now));
 assert.equal(failed.code,'storage');assert.equal(raw,before);
 blocked=false;
 const results=await Promise.all([transactState(s=>enterContest(s,id,'cake-1',now)),transactState(s=>enterContest(s,id,'cake-1',now))]);
 assert.equal(results.filter(r=>r.ok).length,1);
 const saved=JSON.parse(raw);assert.equal(saved.competitions.history.length,1);assert.equal(saved.player.coins,DEFAULT_STATE.player.coins+900);
 assert.equal(getState().competitions.history.length,1);
});
