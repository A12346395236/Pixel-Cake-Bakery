import { areasFor, pieceById } from './catalog.js';
import { subscribe, getState } from '../state.js';

export function paintRoom(world,state,area,preview=null) {
  const room=state.shopDecor.rooms[area];
  if (!room) return;
  world.dataset.area=area;
  world.dataset.furniture=area==='hall'?state.growth.furniture:'';
  for (const [category,saved] of Object.entries(room)) {
    const slot=preview && pieceById(preview.id)?.category===category ? preview : saved;
    world.dataset[category]=slot.id;
    world.style.setProperty(`--${category}-offset`,`${slot.x}px ${slot.y}px`);
  }
  const name=areasFor(state.shopDecor.level).find(t=>t.area===area).label;
  const signs={'house-sign':{hall:'PIXEL CAKE',garden:'TEA GARDEN',terrace:'STAR TERRACE'}[area],'berry-sign':'BERRY BAKERY','gold-sign':'GOLDEN CAKE'};
  world.querySelector('.shop-sign span').textContent=signs[world.dataset.sign];
  world.parentElement.setAttribute('aria-label',name+'的像素店景，'+Object.keys(room).map(k=>pieceById(world.dataset[k]).name).join('、'));
}

export function mountHomeRooms(container) {
  let area='hall';
  const world=container.querySelector('.scene-world'),tabs=container.querySelector('.home-rooms');
  function render(state) {
    const areas=areasFor(state.shopDecor.level);
    if (!state.shopDecor.rooms[area]) area='hall';
    tabs.hidden=areas.length===1;
    if (tabs.childElementCount!==areas.length) tabs.innerHTML=areas.map(t=>`<button type="button" data-area="${t.area}">${t.label}</button>`).join('');
    tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.area===area)));
    container.querySelector('.scene-header h2').textContent='⌂ '+areas.find(t=>t.area===area).label;
    paintRoom(world,state,area);
  }
  tabs.addEventListener('click',e=>{
    const button=e.target.closest('[data-area]');
    if (button) {area=button.dataset.area;render(getState());}
  });
  render(getState());
  return subscribe(render);
}
