import { PRODUCTS } from './catalog.js';
import { FLAVORS } from '../studio/catalog.js';
import { getState, subscribe } from '../state.js';
import { customerById, ORDER_TYPES } from '../orders/catalog.js';
import { portrait, requirementsHTML, escapeHTML } from '../orders/view.js';
import { ingredientCost, shortages } from '../market/recipe.js';
import { INGREDIENTS } from '../market/catalog.js';
import { confirmPreparation } from './dialogs.js';
import { mountMenu } from './view.js';

export function mountWorkbench(root,beforeSwitch) {
  root.innerHTML='<section class="panel workshop-current"><span class="eyebrow">ON THE WORKBENCH</span><h2 data-current-cake></h2><p data-current-price></p><div data-current-requirements></div><div data-material-slot></div></section><section class="panel workshop-orders"><h2>顧客點餐</h2><div data-workshop-orders></div></section><details class="workshop-menu panel"><summary>店內蛋糕菜單</summary><p>顧客從供應中的菜單點餐；也可以選擇自由創作。</p><div data-workshop-menu></div></details>';
  const page=root.closest('.studio-page');
  root.querySelector('[data-material-slot]').append(page.querySelector('.workshop-materials'));
  const orders=root.querySelector('[data-workshop-orders]');
  function render(state) {
    orders.innerHTML=state.orders.active.filter(o=>o.status!=='reviewed').map(o=>{
      const c=customerById(o.customerId),selected=state.studio.activeOrderId===o.id;
      return `<article class="workshop-order ${selected?'selected':''}">${portrait(c)}<h3>${c.name}</h3><p>想要 ${escapeHTML(o.menu?.name||'訂製蛋糕')}</p>${o.surprise?`<p>加點：${escapeHTML(o.surprise.text)}</p>`:''}<small>${o.status==='waiting'?'等待接單':'製作中'} · 最高 ${o.menu?.price||ORDER_TYPES[o.type].coins} 金幣</small><time data-workshop-deadline="${o.expiresAt}"></time><details ${selected?'open':''}><summary>訂單需求</summary><ul class="order-requirements">${requirementsHTML(o.requirements)}</ul></details><button class="pixel-button secondary" data-workshop-order="${o.id}" ${selected?'disabled':''}>${selected?'正在製作':'選擇並製作'}</button></article>`;
    }).join('')||'<p>目前沒有待製作的訂單，可以先自由創作。</p>';
    const doc=state.studio.draft,cost=ingredientCost(doc),missing=shortages(state.inventory,cost);
    const target=state.orders.active.find(o=>o.id===state.studio.activeOrderId);
    root.closest('.studio-page').querySelector('[data-direct-finish]').disabled=!target||target.status!=='accepted';
    root.closest('.studio-page').querySelector('[data-action=finish]').disabled=!!target;
    const reference=PRODUCTS.find(p=>p.flavor===doc.flavor);
    root.querySelector('[data-current-cake]').textContent=target?.menu?.name || (target?'顧客訂製蛋糕':'自由創作 · '+FLAVORS.find(f=>f.id===doc.flavor).label);
    root.querySelector('[data-current-price]').textContent=target?'訂單最高報酬 '+(target.menu?.price||ORDER_TYPES[target.type].coins)+' 金幣':'菜單參考價 '+(reference?.price||180)+' 金幣';
    root.querySelector('[data-current-requirements]').innerHTML=target?'<h3>顧客需求</h3><ul class="order-requirements">'+requirementsHTML(target.requirements)+'</ul>'+(target.surprise?'<p>加點心願：'+escapeHTML(target.surprise.text)+'</p>':''):'<p>自由調整基底與裝飾，完成後可儲存及收藏。</p>';
    const summary=root.closest('.studio-page').querySelector('[data-workshop-materials]');
    summary.innerHTML='<table><caption>本次材料與庫存</caption><thead><tr><th>材料</th><th>需要</th><th>持有</th></tr></thead><tbody>'+Object.entries(cost).map(([key,n])=>`<tr data-missing="${state.inventory.items[key]<n}"><th>${INGREDIENTS[key].label}</th><td>${n}</td><td>${state.inventory.items[key]}</td></tr>`).join('')+'</tbody></table>';
    summary.dataset.short=String(!!missing.length);
    tick();
  }
  function tick() {
    for(const time of orders.querySelectorAll('time')){
      const seconds=Math.max(0,Math.ceil((Number(time.dataset.workshopDeadline)-Date.now())/1000));
      time.textContent=seconds?`剩 ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`:'已逾時';
    }
  }
  const stopMenu=mountMenu(root.querySelector('[data-workshop-menu]'),async id=>{await beforeSwitch();confirmPreparation(id,true);});
  root.addEventListener('click',async e=>{
    const b=e.target.closest('[data-workshop-order]');
    if(!b||b.disabled)return;
    await beforeSwitch();confirmPreparation(b.dataset.workshopOrder);
  });
  render(getState());
  const unsubscribe=subscribe(render),timer=setInterval(tick,1000);
  return ()=>{unsubscribe();stopMenu();clearInterval(timer);};
}
