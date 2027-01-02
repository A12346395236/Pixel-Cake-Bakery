import { getState, subscribe } from '../state.js';
import { customerById } from './catalog.js';
import { portrait, requirementsHTML } from './view.js';

export function mountShopCustomers(container) {
  const render=()=>{
    const orders=getState().orders.active;
    container.innerHTML=`<div class="shop-guests-heading"><h2>今天，小店有新朋友。</h2><a href="#orders">查看委託 →</a></div><div class="shop-guests-list">${orders.length?orders.map(o=>{const c=customerById(o.customerId);return `<a href="#orders" class="shop-guest" data-status="${o.status}">${portrait(c,'shop-guest-portrait')}<span><strong>${c.name}</strong><small>${{waiting:'等待接單',accepted:'期待蛋糕中',reviewed:'等待你領獎'}[o.status]}</small></span><i></i></a>`;}).join(''):'<p>桌椅已準備好，下一位客人正走在路上。</p>'}</div>`;
  };
  render();return subscribe(render);
}
export function mountStudioOrderBrief(container) {
  const render=()=>{
    const wasOpen=container.querySelector('details')?.open;
    const accepted=getState().orders.active.filter(o=>o.status==='accepted');
    container.hidden=!accepted.length;
    container.innerHTML=accepted.length?`<details class="studio-order-details"><summary>正在準備 ${accepted.length} 份客人的心願 <span>展開查看訂單需求</span></summary>${accepted.map(o=>`<div><h2>${customerById(o.customerId).name}的蛋糕</h2><ul class="order-requirements">${requirementsHTML(o.requirements)}</ul></div>`).join('')}<a href="#orders">完成並儲存作品後，回訂單中心交付 →</a></details>`:'';
    if(wasOpen&&container.querySelector('details'))container.querySelector('details').open=true;
  };
  render();return subscribe(render);
}
