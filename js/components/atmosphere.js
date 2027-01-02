import { getState, subscribe } from '../state.js';
import { renderPreview } from '../studio/renderer.js';

export const kitchenDetails = () => `<div class="kitchen-ambience">
  <div class="pixel-oven" aria-hidden="true"><i class="oven-window"></i><i class="oven-dial"></i><i class="oven-steam one"></i><i class="oven-steam two"></i><i class="oven-steam three"></i></div>
  <div class="pantry-rail" aria-hidden="true"><i class="pantry-jar flour"></i><i class="pantry-jar cream"></i><i class="pantry-jar berry"></i><i class="pantry-whisk"></i><i class="pantry-spatula"></i></div>
  <figure class="finished-display" hidden><canvas width="180" height="144" role="img"></canvas><figcaption></figcaption></figure>
</div>`;

export function mountKitchen(root) {
  const holder=document.createElement('div');
  holder.innerHTML=kitchenDetails();
  const strip=holder.firstElementChild;
  root.querySelector('.page-heading').after(strip);
  let rendered='';
  function render(state) {
    const candidates=[state.studio.works.at(-1),state.growth.album.at(-1)].filter(Boolean);
    candidates.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
    const work=candidates[0],figure=strip.querySelector('figure');
    figure.hidden=!work;
    if(!work){rendered='';return;}
    if(rendered===work.id)return;
    rendered=work.id;
    const canvas=figure.querySelector('canvas');
    renderPreview(canvas,work.document);
    canvas.setAttribute('aria-label',work.name+'的完成作品');
    figure.querySelector('figcaption').textContent=work.name;
  }
  render(getState());
  return subscribe(render);
}
