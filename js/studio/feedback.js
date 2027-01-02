import { drawSprite } from './renderer.js';
import { STAGE } from './catalog.js';

export const allowsMotion = () => document.documentElement.dataset.reduceMotion!=='true'
  && !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Temporary overlays never change the saved document or the main canvas.
export function placementFeedback(canvas,item) {
  if(!allowsMotion() || !canvas.isConnected)return;
  const host=canvas.parentElement;
  for(const old of host.querySelectorAll('.placement-feedback'))old.remove();
  const overlay=document.createElement('canvas');
  overlay.width=64;overlay.height=64;overlay.className='placement-feedback';overlay.setAttribute('aria-hidden','true');
  const ctx=overlay.getContext('2d');ctx.translate(32,32);ctx.rotate(item.rotation*Math.PI/180);drawSprite(ctx,item.type,44,44);
  overlay.style.left=(item.x/STAGE.width*100)+'%';overlay.style.top=(item.y/STAGE.height*100)+'%';
  overlay.style.width=(64/STAGE.width*100)+'%';
  host.append(overlay);
  const animation=overlay.animate([
    {transform:'translate(-50%,-70%) scale(.7)',opacity:.9},
    {transform:'translate(-50%,-54%) scale(1.14)',opacity:.8,offset:.6},
    {transform:'translate(-50%,-50%) scale(1)',opacity:0},
  ],{duration:280,easing:'ease-out'});
  animation.finished.catch(()=>{}).finally(()=>overlay.remove());
}

export function successFeedback(element) {
  if(!element?.isConnected || !allowsMotion())return;
  element.animate([
    {transform:'translateY(0)',opacity:.7},
    {transform:'translateY(-5px)',opacity:1,offset:.45},
    {transform:'translateY(0)',opacity:1},
  ],{duration:360,easing:'ease-out'});
}
