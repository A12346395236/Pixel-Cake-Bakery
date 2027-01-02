import { getState, subscribe } from '../state.js';
import { allowsMotion } from '../studio/feedback.js';

// Visual effects consume state notifications and never change game data.
export function initEconomyEffects() {
  let previous=getState();
  const effects=new Set();
  const clear=()=>{for(const node of effects)node.remove();effects.clear();};
  function show(node) {
    node.setAttribute('aria-hidden','true');
    document.body.append(node);effects.add(node);
    const timer=setTimeout(()=>{node.remove();effects.delete(node);},1500);
    node.addEventListener('animationend',e=>{
      if(e.target!==node)return;
      clearTimeout(timer);node.remove();effects.delete(node);
    });
  }
  return subscribe(state=>{
    const gain=state.player.coins-previous.player.coins,level=state.player.level>previous.player.level;
    previous=state;
    if(!allowsMotion()){clear();return;}
    if(gain>0) {
      document.querySelector('.coin-gain-fx')?.remove();
      const badge=document.createElement('span'),rect=document.querySelector('.coin-balance').getBoundingClientRect();
      badge.className='coin-gain-fx';
      badge.textContent='＋'+gain.toLocaleString('zh-TW');
      badge.style.left=Math.max(8,Math.min(innerWidth-135,rect.left))+'px';
      badge.style.top=Math.max(8,Math.min(innerHeight-50,rect.bottom+4))+'px';
      show(badge);
    }
    if(level) {
      document.querySelector('.level-up-fx')?.remove();
      const banner=document.createElement('div');
      banner.className='level-up-fx';
      const text=document.createElement('strong');text.textContent='LEVEL UP · '+state.player.level;
      banner.append(text);
      for(let i=0;i<8;i++){
        const pixel=document.createElement('i');
        pixel.style.setProperty('--particle',i);
        pixel.style.setProperty('--drift',((i-3.5)*22)+'px');
        banner.append(pixel);
      }
      show(banner);
    }
  });
}
