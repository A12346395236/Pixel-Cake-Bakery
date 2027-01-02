import { tierFor } from '../decor/catalog.js';
import { customerById, ORDER_TYPES, CREAM_COLORS, INGREDIENTS } from './catalog.js';
import { SHAPES, FLAVORS, materialByType } from '../studio/catalog.js';
import { icon, number } from '../components/ui.js';

export const escapeHTML = value => String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const portrait = (customer,className='customer-portrait') => `<img class="${className}" src="${customer.image}" alt="${customer.name}的像素角色" width="72" height="96">`;
export function requirementRows(requirements) {
  const rows=[['形狀',SHAPES.find(s=>s.id===requirements.shape).label],['口味',FLAVORS.find(f=>f.id===requirements.flavor).label],['奶油',CREAM_COLORS.find(c=>c.value===requirements.creamColor).label]];
  if(requirements.layers)rows.push(['層數',`${requirements.layers} 層`]);
  if(requirements.fruitCount)rows.push(['水果',`至少 ${requirements.fruitCount} 個水果裝飾`]);
  if(requirements.decoration)rows.push(['裝飾',materialByType(requirements.decoration).label]);
  if(requirements.allowedTypes)rows.push(['限定',requirements.allowedTypes.map(t=>materialByType(t).label).join('、')+'（奶油塗抹不限）']);
  return rows;
}
export const requirementsHTML = r => requirementRows(r).map(([label,value])=>`<li><span>${label}</span><strong>${value}</strong></li>`).join('');
export function orderCard(order,state) {
  const customer=customerById(order.customerId),type=ORDER_TYPES[order.type],satisfaction=state.customers[customer.id].satisfaction;
  const labels={waiting:'等待接單',accepted:'製作中',reviewed:'等待領獎'};
  return `<article class="order-card panel" data-order-id="${order.id}"><div class="order-card-ribbon ${order.type}"><span>${type.label}</span><span>${type.english}</span></div><div class="order-customer">${portrait(customer)}<div><h2>${customer.name}<span>${labels[order.status]}</span></h2><p>${customer.personality}</p><small>滿意度 ${satisfaction}%</small></div></div><p class="order-dialogue">「${customer.greeting}」${order.surprise?`<small>加點心願：${escapeHTML(order.surprise.text)}</small>`:""}${order.menu?`<strong class="order-product-name">想購買 ${escapeHTML(order.menu.name)}</strong>`:""}</p><ul class="order-requirements">${requirementsHTML(order.requirements)}</ul><div class="order-reward"><span class="pixel-coin" aria-hidden="true">C</span><strong>最高 ${number(order.menu?.price||type.coins)}</strong><span>最高 ${type.experience} EXP</span></div><div class="order-deadline">${icon('sun')}<span>${order.status==='waiting'?'接單剩餘':order.status==='accepted'?'交付剩餘':'已交付，獎勵保留'}</span><time data-deadline="${order.expiresAt}" data-status="${order.status}">--:--</time></div><div class="order-card-actions">${order.status==='waiting'?`<button type="button" class="pixel-button" data-prepare="${order.id}">接單並開始製作 ${icon('arrow')}</button>`:order.status==='accepted'?`<button class="pixel-button" data-prepare="${order.id}">前往工坊製作交付</button><button type="button" class="pixel-button" data-deliver="${order.id}">選擇蛋糕交付</button>`:`<button type="button" class="pixel-button" data-result="${order.id}">查看 ${order.result.stars} 星評分・領獎</button>`}</div></article>`;
}
export function ordersView(state,filter) {
  const active=state.orders.active.filter(o=>filter==='all'||o.status===filter);
  const complete=state.orders.history.filter(o=>o.status==='completed');
  return `<section class="page orders-page" aria-labelledby="page-title"><div class="page-heading"><div><div class="eyebrow orders-eyebrow">ORDERS & HAPPY FACES</div><h1 id="page-title">每一份甜蜜，都有人期待 <span class="welcome-spark" aria-hidden="true">✦</span></h1><p>聽聽客人的心願，送上一份專屬的手作蛋糕。</p></div><button type="button" class="pixel-button secondary" data-orders-action="guests">${icon('book')} 熟客手帳</button></div><div class="orders-summary"><div><span class="orders-summary-icon">${icon('shop')}</span><span>店內客人<strong>${state.orders.active.length}<small> / ${tierFor(state.shopDecor.level).capacity} 位</small></strong></span></div><div><span class="orders-summary-icon pink">${icon('orders')}</span><span>今日營業收入<strong>${number(state.statistics.todayRevenue)}<small> 金幣</small></strong></span></div><div><span class="orders-summary-icon green">${icon('heart')}</span><span>已完成訂單<strong>${state.statistics.completedOrders}<small> 筆</small></strong></span></div></div>
    <div class="orders-section-heading"><div><h2>小店的甜蜜委託</h2><p>空出座位後，每 20–40 秒會有一位隨機客人來訪。</p></div><button type="button" class="text-button" data-orders-action="inventory">${icon('basket')} 查看材料庫存</button></div><div class="orders-filters" role="group" aria-label="訂單狀態篩選">${[['all','所有委託'],['waiting','等待接單'],['accepted','製作中'],['reviewed','等待領獎']].map(([key,label])=>`<button type="button" data-filter="${key}" aria-pressed="${filter===key}">${label}<span>${state.orders.active.filter(o=>key==='all'||o.status===key).length}</span></button>`).join('')}</div><div class="order-grid">${active.length?active.map(order=>orderCard(order,state)).join(''):'<div class="orders-empty"><span aria-hidden="true">✿</span><h2>留一張桌子，等下一份心願。</h2><p>這個分類目前沒有訂單。完成領獎後，新的客人會陸續來訪。</p></div>'}</div><p class="orders-rule-note">接單後才開始製作倒數；交付成品後即可查看評分並領取獎勵。每份作品只能交付一次。</p><section class="orders-history"><div class="orders-section-heading"><div><span class="eyebrow">SWEET MEMORIES</span><h2>已完成的心意</h2></div><span class="muted">最近 ${state.orders.history.length} 筆紀錄</span></div>${state.orders.history.length?`<div class="order-history-list">${[...state.orders.history].reverse().map(order=>{const c=customerById(order.customerId);return `<article>${portrait(c,'history-portrait')}<div><h3>${c.name} <span>${ORDER_TYPES[order.type].label}</span></h3><p>${order.status==='completed'?escapeHTML(order.result.workName):'等待時間已結束，客人先離開了。'}</p></div><div class="order-history-score">${order.status==='completed'?`<span aria-label="${order.result.stars} 星">${'★'.repeat(order.result.stars)}${'☆'.repeat(5-order.result.stars)}</span><small>＋${order.result.coins} 金幣 · ＋${order.result.experience} EXP</small>`:'<span class="expired-label">已到期</span>'}</div>${order.status==='completed'?`<button type="button" class="text-button" data-history="${order.id}">查看紀錄 ${icon('arrow')}</button>`:''}</article>`;}).join('')}</div>`:'<div class="orders-history-empty">第一份完成的訂單，會成為這裡第一則甜蜜回憶。</div>'}<small class="orders-history-footnote">最近完成 ${complete.length} 筆；顯示最近 60 筆歷史紀錄。</small></section></section>`;
}
export function updateCountdowns(root,now=Date.now()) {
  root.querySelectorAll('[data-deadline]').forEach(time=>{
    if(time.dataset.status==='reviewed'){time.textContent='待領取';return;}
    const seconds=Math.max(0,Math.ceil((Number(time.dataset.deadline)-now)/1000));
    time.textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
    time.closest('.order-deadline').dataset.urgent=String(seconds<=60);
  });
}
export const inventoryHTML = state => `<div class="orders-inventory-grid">${Object.entries(INGREDIENTS).map(([key,item])=>`<div><span>${item.label}</span><strong>${state.inventory.items[key]}</strong></div>`).join('')}</div>`;
