import { localDate, endOfDay } from './calendar.js';
import { EVENTS } from './catalog.js';
import { INGREDIENTS } from '../market/catalog.js';

export const emptyBusinessDay=()=>({orders:0,income:0,experience:0,strawberry:0,unlocks:0,materials:{},ratingTotal:0,ratingCount:0,best:null,challengeDone:false,claims:[]});
export const createBusiness=()=>({date:'',today:emptyBusinessDay(),reports:[],event:null,lifetimeIncome:0,opened:false,seenReport:''});
const number=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,999999999):0;
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
function normalizeDay(raw) {
  const d=emptyBusinessDay();
  for(const k of ['orders','income','experience','strawberry','unlocks','ratingTotal','ratingCount'])d[k]=number(raw?.[k]);
  for(const k of Object.keys(INGREDIENTS))if(number(raw?.materials?.[k]))d.materials[k]=number(raw.materials[k]);
  if(raw?.best&&typeof raw.best.name==='string')d.best={name:raw.best.name.slice(0,60),score:number(raw.best.score),stars:Math.min(5,number(raw.best.stars))};
  d.claims=Array.isArray(raw?.claims)?[...new Set(raw.claims.filter(v=>['orders-3','berries-2','income-100','unlock-1','challenge'].includes(v)))]:[];
  d.challengeDone=raw?.challengeDone===true;
  return d;
}
export function normalizeBusiness(input,state) {
  const b=createBusiness();
  if(!input) {
    b.lifetimeIncome=Object.values(state.orders.receipts).reduce((sum,r)=>sum+r.coins,0);
    if(date(state.statistics.revenueDate)){b.date=state.statistics.revenueDate;b.today.income=state.statistics.todayRevenue;}
    return b;
  }
  b.date=date(input.date)?input.date:'';
  b.today=normalizeDay(input.today);
  b.reports=Array.isArray(input.reports)?input.reports.filter(r=>date(r?.date)).slice(-30).map(r=>({date:r.date,...normalizeDay(r)})):[];
  b.opened=input.opened===true;b.lifetimeIncome=number(input.lifetimeIncome);
  b.seenReport=date(input.seenReport)?input.seenReport:'';
  const e=input.event;
  if(e&&Object.hasOwn(EVENTS,e.kind)&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.end>e.start){
    b.event={kind:e.kind,start:e.start,end:e.end,flavor:['vanilla','strawberry','chocolate','matcha','lemon'].includes(e.flavor)?e.flavor:'strawberry',guestArrived:e.guestArrived===true};
  }
  return b;
}
export function syncBusinessDay(state,now=Date.now(),random=Math.random) {
  const b=state.business,today=localDate(now);
  // A backwards device clock cannot reopen a rewarded calendar day.
  if(b.date && today<b.date)return;
  if(b.date!==today) {
    if(b.date)b.reports=[...b.reports,{date:b.date,...structuredClone(b.today)}].slice(-30);
    b.date=today;b.today=emptyBusinessDay();b.event=null;
  }
  if(!b.event) {
    const kinds=Object.keys(EVENTS),kind=kinds[Math.min(kinds.length-1,Math.max(0,Math.floor(random()*kinds.length)))];
    const flavors=['vanilla','strawberry','chocolate','matcha','lemon'];
    b.event={kind,start:now,end:kind==='sale'?Math.min(endOfDay(now),now+7200000):endOfDay(now),flavor:flavors[Math.min(4,Math.floor(random()*5))],guestArrived:false};
  }
  b.opened=true;
}
export function activeEvent(state,now=Date.now()) {
  const e=state.business?.event;
  return e&&localDate(now)===state.business.date&&now>=e.start&&now<e.end?e:null;
}
export function unitPrice(state,key,now=Date.now()) {
  const p=INGREDIENTS[key],e=activeEvent(state,now);
  const factor=e?.kind==='sale'?.9:e?.kind==='berry'&&key==='strawberry'?.8:1;
  return Math.max(1,Math.ceil(p.price*factor));
}
