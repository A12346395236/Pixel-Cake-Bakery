import { FRUITS, INGREDIENTS, DECOR_INGREDIENT, ORDER_TYPES, CREAM_COLORS } from './catalog.js';
import { MATERIALS, SHAPES, FLAVORS, materialByType } from '../studio/catalog.js';

export function ingredientCost(doc) {
  const cost={flour:2*doc.layers,egg:doc.layers,butter:doc.layers,cream:2*doc.layers+doc.strokes.length};
  const flavorKey={vanilla:'vanilla',strawberry:'strawberry',chocolate:'cocoa',matcha:'matcha',lemon:'lemon'}[doc.flavor];
  cost[flavorKey]=(cost[flavorKey]||0)+doc.layers;
  doc.decorations.forEach(item=>{const key=DECOR_INGREDIENT[item.type];if(key)cost[key]=(cost[key]||0)+1;});
  return cost;
}
export const shortages = (inventory,cost) => Object.entries(cost).filter(([key,count])=>(inventory.items[key]||0)<count).map(([key,count])=>({key,label:INGREDIENTS[key].label,needed:count,available:inventory.items[key]||0}));
export function isDecorationOnCake(doc,item) {
  if(item.x-item.width*item.scale/2<0||item.x+item.width*item.scale/2>600||item.y-item.height*item.scale/2<0||item.y+item.height*item.scale/2>480)return false;
  for(let i=0;i<doc.layers;i++) {
    const x=(item.x-300)/((306-i*62)/2),y=item.y-(300-i*70),half=(112-i*18)/2;
    if(Math.abs(x)>1)continue;
    if(doc.shape==='square'&&y>=-half&&y<=62+half)return true;
    if(doc.shape==='round'){const edge=Math.sqrt(1-x*x)*half;if(y>=-edge&&y<=62+edge)return true;}
    if(doc.shape==='heart'){
      const polygon=[[-.96,-.15],[-.96,-.32],[-.60,-.48],[-.24,-.48],[0,-.29],[.24,-.48],[.60,-.48],[.96,-.32],[.96,-.15],[.68,.12],[0,.5],[-.68,.12]];
      for(let z=0;z<=62;z+=2){const py=(y-z)/(half*2);let inside=false;for(let a=0,b=polygon.length-1;a<polygon.length;b=a++){const [ax,ay]=polygon[a],[bx,by]=polygon[b];if((ay>py)!==(by>py)&&x<(bx-ax)*(py-ay)/(by-ay)+ax)inside=!inside;}if(inside)return true;}
    }
  }
  return false;
}
export function gradeCake(order,doc,customer) {
  const r=order.requirements,checks=[];
  const add=(label,expected,actual,passed,weight)=>checks.push({label,expected:String(expected),actual:String(actual),passed,weight});
  add('蛋糕形狀',SHAPES.find(s=>s.id===r.shape).label,SHAPES.find(s=>s.id===doc.shape).label,doc.shape===r.shape,15);
  add('蛋糕口味',FLAVORS.find(f=>f.id===r.flavor).label,FLAVORS.find(f=>f.id===doc.flavor).label,doc.flavor===r.flavor,20);
  add('奶油顏色',CREAM_COLORS.find(c=>c.value===r.creamColor).label,CREAM_COLORS.find(c=>c.value===doc.creamColor)?.label||doc.creamColor,doc.creamColor.toLowerCase()===r.creamColor.toLowerCase(),15);
  if(r.layers)add('蛋糕層數',`${r.layers} 層`,`${doc.layers} 層`,doc.layers===r.layers,15);
  if(r.fruitCount){const count=doc.decorations.filter(d=>FRUITS.includes(d.type)).length;add('水果裝飾',`至少 ${r.fruitCount} 個`,`${count} 個`,count>=r.fruitCount,15);}
  if(r.decoration)add('指定裝飾',materialByType(r.decoration).label,doc.decorations.some(d=>d.type===r.decoration)?'已放置':'未放置',doc.decorations.some(d=>d.type===r.decoration),15);
  if(r.allowedTypes){const forbidden=[...new Set(doc.decorations.filter(d=>!r.allowedTypes.includes(d.type)).map(d=>materialByType(d.type).label))];add('限定裝飾材料',r.allowedTypes.map(t=>materialByType(t).label).join('、'),forbidden.length?`超出限制：${forbidden.join('、')}`:'全部符合',!forbidden.length,20);}
  const match=Math.round(checks.reduce((sum,c)=>sum+(c.passed?c.weight:0),0)/checks.reduce((sum,c)=>sum+c.weight,0)*100);
  const positioned=doc.decorations.filter(d=>isDecorationOnCake(doc,d));
  const distinct=positioned.filter((d,index)=>!positioned.slice(0,index).some(other=>Math.hypot(d.x-other.x,d.y-other.y)<8));
  const integrity=doc.decorations.length?Math.round(distinct.length/doc.decorations.length*100):100;
  const categories=new Set(positioned.map(d=>MATERIALS.find(m=>m.type===d.type).category));
  const preference=positioned.some(d=>d.type===customer.favoriteDecoration);
  const creativity=Math.min(5,Math.max(0,categories.size-1)+(doc.strokes.length?2:0)+(preference?1:0));
  const score=Math.min(100,Math.round(match*.8+integrity*.15+creativity));
  let stars=score>=90?5:score>=75?4:score>=55?3:score>=30?2:1;
  if(checks.some(c=>c.label==='限定裝飾材料'&&!c.passed))stars=Math.min(stars,3);
  const factor=.2+stars*.16,definition=ORDER_TYPES[order.type];
  return {score,stars,match,integrity,creativity,checks:checks.map(({weight,...check})=>check),coins:Math.round(definition.coins*factor),experience:Math.round(definition.experience*factor),reaction:stars>=5?'太喜歡了！這正是我想像中的甜蜜，謝謝你！':stars===4?'好可愛的蛋糕！下次再幫我留意一下小細節吧。':stars===3?'謝謝你的心意，有幾個地方和我的期待不太一樣。':'我收到了，不過希望下次能更接近訂單的要求。'};
}
