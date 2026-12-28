import { getState, subscribe } from '../state.js';
import { PRODUCTS, productIngredients, productDocument } from './catalog.js';
import { FLAVORS, SHAPES } from '../studio/catalog.js';
import { INGREDIENTS } from '../market/catalog.js';
import { drawCake } from '../studio/renderer.js';

export function mountMenu(root,onSelect) {
  function render(state) {
    root.innerHTML=PRODUCTS.map(p=>{
      const locked=state.player.level<p.level;
      return `<article class="bakery-menu-card"><canvas width="180" height="144" role="img" aria-label="${p.name}"></canvas><div><h3>${p.name}</h3><strong>${p.price} 金幣</strong><p>${FLAVORS.find(f=>f.id===p.flavor).label} · ${SHAPES.find(s=>s.id===p.shape).label}</p><small>Lv. ${p.level} · ${locked?'尚未解鎖':'供應中'}</small><details><summary>基本材料</summary><p>${Object.entries(productIngredients(p)).map(([id,n])=>`${INGREDIENTS[id].label} × ${n}`).join('、')}</p></details>${onSelect?`<button type="button" class="pixel-button secondary" data-product-base="${p.id}" ${locked?'disabled':''}>自由製作</button>`:''}</div></article>`;
    }).join('');
    [...root.querySelectorAll('canvas')].forEach((canvas,i)=>{
      const ctx=canvas.getContext('2d');ctx.scale(.3,.3);drawCake(ctx,productDocument(PRODUCTS[i]));
    });
  }
  root.addEventListener('click',e=>{
    const button=e.target.closest('[data-product-base]');
    if (button && !button.disabled) onSelect?.(button.dataset.productBase);
  });
  render(getState());
  return subscribe(render);
}
