import { INGREDIENTS } from '../market/catalog.js';
import { activeEvent } from './model.js';

function earnedXP(before,after) {
  let thresholds=0;
  // Level thresholds increase by 50 up to the existing 999999 cap.
  const levels=after.level-before.level;
  const rising=Math.min(levels,Math.max(0,Math.ceil((999999-before.nextLevelExperience)/50)));
  thresholds=rising*before.nextLevelExperience+25*rising*(rising-1)+(levels-rising)*999999;
  return Math.max(0,thresholds+after.experience-before.experience);
}
export function trackBusiness(before,after,now=Date.now()) {
  const b=after.business,d=b.today;
  const newReceipts=Object.entries(after.orders.receipts).filter(([id])=>!Object.hasOwn(before.orders.receipts,id));
  for(const [id,r] of newReceipts) {
    d.orders++;d.income+=r.coins;b.lifetimeIncome+=r.coins;
    const order=after.orders.history.find(o=>o.id===id);
    if(order?.result && (!d.best || order.result.score>d.best.score))d.best={name:order.result.workName,score:order.result.score,stars:order.result.stars};
  }
  const prior=new Map(before.growth.bakes.map(c=>[c.id,c])),event=activeEvent(after,now);
  const ratings=new Map([...after.orders.active,...after.orders.history].filter(o=>o.result).map(o=>[o.result.workId,o]));
  for(const cake of after.growth.bakes) {
    if(!prior.has(cake.id)) {
      if(cake.flavor==='strawberry')d.strawberry++;
      if(event?.kind==='challenge'&&cake.flavor===event.flavor)d.challengeDone=true;
    }
    const old=prior.get(cake.id);
    if(cake.review && !old?.review){const order=ratings.get(cake.id);d.ratingTotal+=order?after.customers[order.customerId].satisfaction:cake.review*20;d.ratingCount++;}
  }
  for(const key of Object.keys(INGREDIENTS)) {
    const used=before.inventory.items[key]-after.inventory.items[key];
    if(used>0)d.materials[key]=(d.materials[key]||0)+used;
  }
  d.experience+=earnedXP(before.player,after.player);
  const oldUnlocks=new Set([...before.growth.unlocked,...Object.entries(INGREDIENTS).filter(([,p])=>p.level<=before.player.level).map(([k])=>'material-'+k)]);
  const newUnlocks=new Set([...after.growth.unlocked,...Object.entries(INGREDIENTS).filter(([,p])=>p.level<=after.player.level).map(([k])=>'material-'+k)]);
  d.unlocks+=[...newUnlocks].filter(k=>!oldUnlocks.has(k)).length;
}
