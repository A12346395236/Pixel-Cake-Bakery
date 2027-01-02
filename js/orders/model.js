import { normalizeAssessment } from '../scoring/assessment.js';
export { localDate } from '../business/calendar.js';
import { localDate } from '../business/calendar.js';
import { CUSTOMERS, customerById, ORDER_TYPES, CREAM_COLORS, FRUITS, SPECIAL_DECORATIONS, INGREDIENTS, HISTORY_LIMIT, ORDER_CAPACITY } from './catalog.js';
import { SHAPES, FLAVORS, MATERIALS } from '../studio/catalog.js';
import { normalizeDocument } from '../studio/model.js';

const integer=(value,fallback=0,min=0,max=999999999)=>Number.isSafeInteger(value)&&value>=min&&value<=max?value:fallback;
const idValid=value=>typeof value==='string'&&/^[a-z0-9-]{1,80}$/i.test(value);
const timestamp=value=>Number.isSafeInteger(value)&&value>=0&&value<=8640000000000000;
const choose=(items,random)=>items[Math.min(items.length-1,Math.max(0,Math.floor(random()*items.length)))];
export const createOrders = () => ({ initialized:false,active:[],history:[],receipts:{},usedWorkIds:[],nextArrivalAt:0 });
export const createInventory = () => ({items:Object.fromEntries(Object.entries(INGREDIENTS).map(([key,item])=>[key,item.initial]))});
export const createCustomers = () => Object.fromEntries(CUSTOMERS.map(c=>[c.id,{satisfaction:c.satisfaction,visits:0,reviews:0,lastReview:null}]));

export function generateOrder(customerId,type,now=Date.now(),random=Math.random,id=crypto.randomUUID()) {
  const customer=customerById(customerId),definition=ORDER_TYPES[type];
  if(!customer||!definition)throw Error('Invalid order configuration');
  const requirements={shape:choose(SHAPES,random).id,flavor:customer.favoriteFlavor,creamColor:choose(CREAM_COLORS,random).value};
  if(type!=='normal') {
    requirements.layers=type==='festival'?3:choose([2,3],random); requirements.fruitCount=type==='special'?choose([4,5,6],random):choose([2,3,4],random);
    requirements.decoration=SPECIAL_DECORATIONS.includes(customer.favoriteDecoration)?customer.favoriteDecoration:choose(SPECIAL_DECORATIONS,random);
  }
  if(type==='special') {
    const fruit=FRUITS.includes(customer.favoriteDecoration)?customer.favoriteDecoration:choose(FRUITS,random);
    requirements.allowedTypes=[...new Set([fruit,requirements.decoration,'cream','pinkCream',customer.favoriteDecoration])];
  }
  if(type==='festival') {
    requirements.fruitCount=5;
    requirements.decoration='rosette';
  }
  return {id,customerId,type,status:'waiting',requirements,createdAt:now,expiresAt:now+definition.waiting,acceptedAt:null,result:null};
}

function normalizeRequirements(input,type) {
  if(!input||!SHAPES.some(s=>s.id===input.shape)||!FLAVORS.some(f=>f.id===input.flavor)||!CREAM_COLORS.some(c=>c.value===input.creamColor))return null;
  const r={shape:input.shape,flavor:input.flavor,creamColor:input.creamColor};
  if(type!=='normal'){
    if(![2,3].includes(input.layers)||!Number.isInteger(input.fruitCount)||input.fruitCount<1||input.fruitCount>6||!(type==='festival' ? input.decoration==='rosette' : SPECIAL_DECORATIONS.includes(input.decoration)))return null;
    Object.assign(r,{layers:input.layers,fruitCount:input.fruitCount,decoration:input.decoration});
  }
  if(type==='special') {
    if(!Array.isArray(input.allowedTypes))return null;
    r.allowedTypes=[...new Set(input.allowedTypes.filter(t=>MATERIALS.some(m=>m.type===t)))];
    if(!r.allowedTypes.includes(r.decoration)||!r.allowedTypes.some(t=>FRUITS.includes(t)))return null;
  }
  return r;
}
function normalizeResult(input,history=false) {
  if(!input||!idValid(input.workId)||typeof input.workName!=='string'||!timestamp(input.deliveredAt)||!Number.isInteger(input.stars)||input.stars<1||input.stars>5)return null;
  const result={workId:input.workId,workName:input.workName.slice(0,30),deliveredAt:input.deliveredAt,stars:input.stars,score:integer(input.score,0,0,100),match:integer(input.match,0,0,100),integrity:integer(input.integrity,0,0,100),creativity:integer(input.creativity,0,0,5),coins:integer(input.coins,0,0,1000),experience:integer(input.experience,0,0,1000),reaction:typeof input.reaction==='string'?input.reaction.slice(0,180):'',costs:{},checks:[]};
  for(const key of Object.keys(INGREDIENTS))if(integer(input.costs?.[key])>0)result.costs[key]=integer(input.costs[key]);
  if(Array.isArray(input.checks))result.checks=input.checks.slice(0,8).filter(c=>c&&typeof c.label==='string'&&typeof c.expected==='string'&&typeof c.actual==='string').map(c=>({label:c.label.slice(0,60),expected:c.expected.slice(0,160),actual:c.actual.slice(0,160),passed:c.passed===true}));
  const assessment=normalizeAssessment(input.assessment);
  if(assessment)result.assessment=assessment;
  if(!history)result.document=normalizeDocument(input.document);
  return result;
}
export function normalizeOrders(input,capacity=ORDER_CAPACITY) {
  const orders=createOrders();if(!input||typeof input!=='object')return orders;
  orders.initialized=input.initialized===true;orders.nextArrivalAt=timestamp(input.nextArrivalAt)?input.nextArrivalAt:0;
  const ids=new Set();
  const normalizeOrder=(order,history)=>{
    if(!order||!idValid(order.id)||ids.has(order.id)||!customerById(order.customerId)||!Object.hasOwn(ORDER_TYPES,order.type)||!timestamp(order.createdAt)||!timestamp(order.expiresAt))return null;
    if(!(history?['completed','expired']:['waiting','accepted','reviewed']).includes(order.status))return null;
    const requirements=normalizeRequirements(order.requirements,order.type);if(!requirements)return null;
    const result=order.result?normalizeResult(order.result,history):null;
    if(['reviewed','completed'].includes(order.status)&&!result)return null;
    ids.add(order.id);
    const menu=order.menu && idValid(order.menu.id) && typeof order.menu.name==='string' && Number.isSafeInteger(order.menu.price) && order.menu.price>0 && order.menu.price<=1000 ? {id:order.menu.id,name:order.menu.name.slice(0,60),price:order.menu.price} : null;
    const surprise=order.surprise && MATERIALS.some(m=>m.type===order.surprise.type) && typeof order.surprise.text==='string' ? {type:order.surprise.type,text:order.surprise.text.slice(0,120)} : null;
    return {...(surprise?{surprise}:{}),...(menu?{menu}:{}),id:order.id,customerId:order.customerId,type:order.type,status:order.status,requirements,createdAt:order.createdAt,expiresAt:order.expiresAt,acceptedAt:timestamp(order.acceptedAt)?order.acceptedAt:null,result,...(history?{closedAt:timestamp(order.closedAt)?order.closedAt:order.expiresAt}:{})};
  };
  if(Array.isArray(input.active))orders.active=input.active.slice(0,capacity).map(o=>normalizeOrder(o,false)).filter(Boolean);
  if(Array.isArray(input.history))orders.history=input.history.slice(-HISTORY_LIMIT).map(o=>normalizeOrder(o,true)).filter(Boolean);
  if(Array.isArray(input.usedWorkIds))orders.usedWorkIds=[...new Set(input.usedWorkIds.filter(idValid))];
  if(input.receipts&&typeof input.receipts==='object')for(const [id,receipt]of Object.entries(input.receipts)){
    if(!idValid(id)||!receipt||!idValid(receipt.workId)||!timestamp(receipt.claimedAt))continue;
    Object.defineProperty(orders.receipts,id,{value:{workId:receipt.workId,claimedAt:receipt.claimedAt,coins:integer(receipt.coins),experience:integer(receipt.experience)},enumerable:true,writable:true,configurable:true});
  }
  // Rebuild delivery tombstones from every durable record as well.
  orders.usedWorkIds=[...new Set([...orders.usedWorkIds,...orders.active.flatMap(o=>o.result?[o.result.workId]:[]),...Object.values(orders.receipts).map(r=>r.workId)])];
  return orders;
}
export function normalizeInventory(input) {
  if(!input||typeof input!=='object'||!input.items)return createInventory();
  return {items:Object.fromEntries(Object.keys(INGREDIENTS).map(key=>[key,Object.hasOwn(input.items,key) ? integer(input.items[key]) : (key === 'milk' ? INGREDIENTS.milk.initial : 0)]))};
}
export function normalizeCustomers(input) {
  return Object.fromEntries(CUSTOMERS.map(c=>[c.id,{satisfaction:integer(input?.[c.id]?.satisfaction,c.satisfaction,0,100),visits:integer(input?.[c.id]?.visits),reviews:integer(input?.[c.id]?.reviews),lastReview:input?.[c.id]?.lastReview&&typeof input[c.id].lastReview.text==='string'?{stars:integer(input[c.id].lastReview.stars,1,1,5),text:input[c.id].lastReview.text.slice(0,180)}:null}]));
}
export const arrivalDelay = random => 20000+Math.floor(random()*20001);
