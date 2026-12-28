import { getState, subscribe } from '../state.js';
import { customerById, ORDER_TYPES } from '../orders/catalog.js';
import { portrait, requirementsHTML, escapeHTML } from '../orders/view.js';
import { ingredientCost, shortages } from '../market/recipe.js';
import { INGREDIENTS } from '../market/catalog.js';
import { confirmPreparation } from './dialogs.js';
import { mountMenu } from './view.js';

export function mountWorkbench(root,beforeSwitch) {
  root.innerHTML='<section class="panel workshop-orders"><h2>顧客點餐</h2><div data-workshop-orders></div></section><details class="workshop-menu panel"><summary>店內蛋糕菜單</summary><p>顧客從供應中的菜單點餐；也可以選擇自由創作。</p><div data-workshop-menu></div></details>';
  const orders=root.querySelector('[data-workshop-orders]');
  function render(state) {
    orders.innerHTML=state.orders.active.filter(o=>o.status!=='reviewed').map(o=>{
      const c=customerById(o.customerId),selected=state.studio.activeOrderId===o.id;
      return `<article class="workshop-order ${selected?'selected':''}">${portrait(c)}<h3>${c.name}</h3><p>想要 ${escapeHTML(o.menu?.name||'訂製蛋糕')}</p><small>${o.status==='waiting'?'等待接單':'製作中'} · 最高 ${o.menu?.price||ORDER_TYPES[o.type].coins} 金幣</small><time data-workshop-deadline="${o.expiresAt}"></time><details ${selected?'open':''}><summary>訂單需求</summary><ul class="order-requirements">${requirementsHTML(o.requirements)}</ul></details><button class="pixel-button secondary" data-workshop-order="${o.id}" ${selected?'disabled':''}>${selected?'正在製作':'選擇並製作'}</button></article>`;
    }).join('')||'<p>目前沒有待製作的訂單，可以先自由創作。</p>';
    const doc=state.studio.draft,cost=ingredientCost(doc),missing=shortages(state.inventory,cost);
    const target=state.orders.active.find(o=>o.id===state.studio.activeOrderId);
    root.closest('.studio-page').querySelector('[data-direct-finish]').disabled=!target||target.status!=='accepted';
    root.closest('.studio-page').querySelector('[data-action=finish]').disabled=!!target;
    const summary=root.closest('.studio-page').querySelector('[data-workshop-materials]');
    summary.textContent=Object.entries(cost).map(([key,n])=>`${INGREDIENTS[key].label} ${state.inventory.items[key]} / ${n}`).join(' · ');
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
