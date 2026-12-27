import { getState, subscribe, transactState } from '../state.js';
import { toast } from '../components/ui.js';
import { UNLOCKS, isUnlocked } from '../growth/rules.js';
import { placeFurniture } from '../growth/actions.js';

export function renderFurniture(container) {
  container.innerHTML = `<section class="page folio"><header class="page-heading"><div><span class="eyebrow">THE WINDOW CORNER</span><h1>店鋪裝潢</h1><p>挑一件成長家具，擺在店裡的展示角。</p></div><a class="pixel-button secondary" href="#shop">回店裡看看</a></header><div class="unlock-list" id="furniture-list"></div></section>`;
  const list = container.querySelector('#furniture-list');
  function render(state) {
    list.innerHTML = UNLOCKS.filter(u=>u.kind==='店鋪家具').map(u=>{
      const placed=state.growth.furniture===u.id, open=isUnlocked(state,u.id);
      return `<article><div class="furniture-swatch" data-piece="${u.id}" aria-hidden="true"><i></i></div><div><small>Lv. ${u.level}</small><h2>${u.name}</h2><p>${placed?'目前展示中':open?'已解鎖':'升級後可擺放'}</p></div><button class="pixel-button secondary" data-place="${placed?'':u.id}" ${open?'':'disabled'}>${placed?'收起':open?'擺放':'未解鎖'}</button></article>`;
    }).join('');
  }
  list.addEventListener('click',async e=>{
    const button=e.target.closest('[data-place]');
    if (!button || button.disabled) return;
    button.disabled=true;
    const result=await transactState(s=>placeFurniture(s,button.dataset.place));
    toast(result.message);
    if (!result.ok) render(getState());
  });
  render(getState());
  return subscribe(render);
}
