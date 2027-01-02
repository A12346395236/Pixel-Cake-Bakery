import { unitPrice } from '../business/model.js';
import { getState, subscribe, transactState } from '../state.js';
import { CATEGORIES, INGREDIENTS } from '../market/catalog.js';
import { buyInState, quotePurchase, MAX_QUANTITY } from '../market/actions.js';
import { icon, toast } from '../components/ui.js';

const goods = Object.entries(INGREDIENTS);
const image = key => `<img src="assets/ingredients/${key}.png" width="32" height="32" alt="">`;

function productCard([key, product]) {
  return `<article class="market-card" data-product="${key}">
    <div class="market-illustration">${image(key)}<small data-level></small><span class="market-sale-ticket" hidden></span></div>
    <div class="market-card-body"><header><h2>${product.label}</h2><span class="market-price"><i aria-hidden="true">C</i> ${product.price} <small>／份</small></span></header>
    <p>${product.description}</p><div class="market-stock">現有庫存 <strong data-stock></strong> 份</div>
    <div class="market-buy"><label>數量<input type="number" min="1" max="${MAX_QUANTITY}" step="1" value="1" inputmode="numeric" aria-label="${product.label}購買數量"></label>
    <button type="button" class="pixel-button" data-buy aria-label="購買${product.label}"></button></div></div></article>`;
}

export function renderMarket(container) {
  let state = getState();
  let category = 'base';
  let pending = false;
  const quantities = new Map();
  container.innerHTML = `<section class="page market-page" aria-labelledby="page-title">
    <header class="market-sign"><div class="market-canopy" aria-hidden="true"></div><div class="market-intro">
      <div><span class="eyebrow">THE LITTLE PANTRY</span><h1 id="page-title">材料商店</h1><p>挑好食材，回製作室烤一份蛋糕。</p></div>
      <div class="market-shelf" aria-hidden="true">${['flour','milk','strawberry','butter','egg'].map(image).join('')}</div>
    </div></header>
    <div class="market-bar"><nav aria-label="材料分類">${Object.entries(CATEGORIES).map(([id,label]) => `<button type="button" data-category="${id}">${label}</button>`).join('')}</nav>
    <a class="text-button" href="#studio">返回製作室 ${icon('arrow')}</a></div>
    <div class="market-grid"></div></section>`;
  const root = container.querySelector('.market-page');
  const grid = root.querySelector('.market-grid');

  function refreshCard(card) {
    const key = card.dataset.product;
    const input = card.querySelector('input');
    const product = INGREDIENTS[key];
    const sale=card.querySelector('.market-sale-ticket'),price=unitPrice(state,key);
    sale.hidden=price>=product.price;
    sale.textContent='特價 '+price+' C';
    const locked = product.level > state.player.level;
    const quote = quotePurchase(state, key, input.valueAsNumber);
    card.classList.toggle('is-locked', locked);
    card.querySelector('[data-level]').textContent = locked ? `鎖定 · Lv. ${product.level}` : `Lv. ${product.level} 開放`;
    card.querySelector('.market-price').innerHTML='<i aria-hidden="true">C</i> '+unitPrice(state,key)+' <small>／份</small>';
    card.querySelector('[data-stock]').textContent = state.inventory.items[key];
    input.disabled = locked || pending;
    const button = card.querySelector('[data-buy]');
    button.disabled = pending || !quote.ok;
    button.dataset.unitPrice=String(unitPrice(state,key));
    button.textContent = quote.ok ? `購買 · ${quote.total} 金幣` : quote.message;
    button.setAttribute('aria-label', `${product.label}，${button.textContent}`);
  }

  function showCategory(next) {
    category = next;
    for (const button of root.querySelectorAll('[data-category]'))
      button.setAttribute('aria-pressed', String(button.dataset.category === category));
    grid.dataset.category = category;
    grid.innerHTML = goods.filter(([, item]) => item.category === category).map(productCard).join('');
    for (const card of grid.children) {
      card.querySelector('input').value = quantities.get(card.dataset.product) ?? '1';
      refreshCard(card);
    }
  }
  root.addEventListener('input', event => {
    if (!event.target.matches('input')) return;
    const card = event.target.closest('[data-product]');
    quantities.set(card.dataset.product, event.target.value);
    refreshCard(card);
  });
  root.addEventListener('click', async event => {
    const tab = event.target.closest('[data-category]');
    if (tab?.tagName === 'BUTTON') { showCategory(tab.dataset.category); return; }
    if (!event.target.closest('[data-buy]') || pending) return;
    const card = event.target.closest('[data-product]');
    const key = card.dataset.product;
    const quantity = card.querySelector('input').valueAsNumber;
    const expectedPrice=Number(card.querySelector('[data-buy]').dataset.unitPrice);
    pending = true;
    for (const entry of grid.children) refreshCard(entry);
    const result = await transactState(draft => buyInState(draft, key, quantity,Date.now(),expectedPrice));
    pending = false;
    if (!result.ok) toast(result.message);
    else {
      toast(`${INGREDIENTS[key].label} × ${quantity} 已入庫，花費 ${result.total} 金幣。`);
      if (!state.settings.reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        card.querySelector('img').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px) rotate(-8deg)' }, { transform: 'translateY(0)' }], { duration: 480 });
    }
    for (const entry of grid.children) refreshCard(entry);
  });
  showCategory(category);
  const timer=setInterval(()=>{for(const card of grid.children)refreshCard(card);},1000);
  const stop=subscribe(next => {
    state = next;
    for (const card of grid.children) refreshCard(card);
  });
  return ()=>{stop();clearInterval(timer);};
}
