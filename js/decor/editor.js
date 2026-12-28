import { getState, subscribe, transactState } from '../state.js';
import { toast } from '../components/ui.js';
import { openDialog, closeDialog } from '../components/dialog.js';
import { bakeryScene, mountBakeryScene } from '../components/bakery-scene.js';
import { isUnlocked } from '../growth/rules.js';
import { CATEGORIES, PIECES, TIERS, arrivalPool, areasFor, pieceById, tierFor, lockReason } from './catalog.js';
import { boundPosition } from './model.js';
import { buyPiece, applyPiece, restoreLayout, upgradeShop } from './actions.js';
import { paintRoom } from './scene.js';

const moveTargets = {
  counter:'.counter,.baker',seating:'.cafe-table,.chair',light:'.decor-pendant',
  plant:'.floor-plant:not(.right)',window:'.shop-window',sign:'.shop-sign',
};
function card(p,selected,state) {
  const owned=state.shopDecor.owned.includes(p.id);
  return `<button type="button" class="decor-card" data-preview="${p.id}" aria-pressed="${selected===p.id}">
    <span class="decor-sample" data-kind="${p.category}" style="--sample:${p.swatch}"><i></i></span>
    <span><strong>${p.name}</strong><small>${owned?'已擁有':lockReason(state,p)||p.price+' 金幣'}</small></span>
  </button>`;
}
function rate(t,state) {
  const total=arrivalPool(t.level,isUnlocked(state,'festival')).length;
  return Math.round(t.specialWeight/total*100)+'%';
}
function positionField(axis,label) {
  return `<label>${label}<input type="range" data-axis="${axis}" step="1"><output data-value="${axis}"></output></label>`;
}
export function mountDecorEditor(root) {
  let state=getState(), area='hall', category='wall', preview=null, dragging=null, busy=false;
  root.innerHTML=`<div class="decor-desk"><div class="decor-stage"><div class="decor-scene-bar"><h2>店景預覽</h2><label>區域 <select data-room></select></label></div>
    ${bakeryScene()}<div class="decor-stage-foot"><span data-stage-status></span><button class="text-button" type="button" data-action="cancel">取消預覽</button></div></div>
    <section class="decor-upgrade"><span class="eyebrow">BAKERY EXPANSION</span><h2>店鋪升級</h2><div data-upgrade-info></div><button type="button" class="pixel-button" data-action="upgrade"></button></section></div>
    <section class="decor-catalog"><header><h2>裝潢目錄</h2><button class="text-button" type="button" data-action="reset">還原預設配置</button></header>
    <nav class="decor-tabs" aria-label="裝潢分類">${Object.entries(CATEGORIES).map(([id,c])=>`<button data-category="${id}" type="button">${c.label}</button>`).join('')}</nav>
    <div class="decor-cards"></div><div class="decor-inspector"><div><h3 data-piece-name></h3><p data-message></p></div>
    <div class="decor-position" hidden>${positionField('x','水平')}${positionField('y','垂直')}</div><div class="decor-buttons"><button type="button" class="pixel-button secondary" data-action="buy">購買</button><button type="button" class="pixel-button" data-action="apply">套用配置</button></div></div></section>`;
  const q=selector=>root.querySelector(selector), world=q('.scene-world'), scene=q('.bakery-scene');
  const saved=()=>state.shopDecor.rooms[area][category];
  const current=()=>preview || saved();
  const changed=()=>{const a=saved(),b=current();return a.id!==b.id || a.x!==b.x || a.y!==b.y;};
  const stopScene=mountBakeryScene(root);

  function refreshPreview() {
    const slot=current(),p=pieceById(slot.id),owned=state.shopDecor.owned.includes(p.id);
    world.dataset.moving=category;
    paintRoom(world,state,area,slot);
    q('[data-stage-status]').textContent=(changed()?'預覽中 · ':'使用中 · ')+p.name;
    q('[data-action=cancel]').disabled=!preview || busy;
    q('[data-action=apply]').disabled=busy || !owned || !changed();
    for (const axis of ['x','y']) {
      q(`[data-axis="${axis}"]`).value=slot[axis];
      q(`[data-value="${axis}"]`).textContent=slot[axis]+' px';
    }
  }
  function render(next=state) {
    state=next;
    const level=state.shopDecor.level,t=tierFor(level),nextTier=TIERS.find(v=>v.level===level+1);
    const areas=areasFor(level),roomSelect=q('[data-room]');
    if (roomSelect.options.length!==areas.length) roomSelect.innerHTML=areas.map(v=>`<option value="${v.area}">${v.label}</option>`).join('');
    roomSelect.value=area;
    roomSelect.disabled=busy;
    const slot=current(),p=pieceById(slot.id),owned=state.shopDecor.owned.includes(p.id),locked=lockReason(state,p);
    for (const tab of root.querySelectorAll('[data-category]')) tab.setAttribute('aria-pressed',String(tab.dataset.category===category));
    q('.decor-cards').innerHTML=PIECES.filter(v=>v.category===category).map(v=>card(v,p.id,state)).join('');
    q('[data-piece-name]').textContent=p.name;
    const movable=!!CATEGORIES[category].x && p.id!=='daylight';
    q('[data-message]').textContent=(!owned && locked ? locked+'。' : '')+(movable?'拖動預覽中的家具，或用滑桿微調位置。':'選取款式後，可在上方查看店景。');
    q('.decor-position').hidden=!movable;
    if (movable) for (const axis of ['x','y']) {
      const input=q(`[data-axis="${axis}"]`);
      [input.min,input.max]=CATEGORIES[category][axis];
    }
    const buy=q('[data-action=buy]');
    buy.textContent=owned?'已擁有':state.player.coins<p.price?'金幣不足 · '+p.price:'購買 · '+p.price+' 金幣';
    buy.disabled=busy || owned || !!locked || state.player.coins<p.price;
    const upgrade=q('[data-action=upgrade]');
    q('[data-upgrade-info]').innerHTML=`<strong>Lv. ${level}</strong><dl><div><dt>接待上限</dt><dd>${t.capacity} 位</dd></div><div><dt>特殊訂單機率</dt><dd>${rate(t,state)}</dd></div></dl>${nextTier?`<p>下級開放<strong>${nextTier.label}</strong>與新家具，可接待 ${nextTier.capacity} 位客人，特殊訂單機率約 ${rate(nextTier,state)}。</p>`:'<p>三個區域皆已開放，可在店景上方切換。</p>'}`;
    upgrade.textContent=nextTier?(state.player.coins<nextTier.price?'金幣不足 · ':'升級 · ')+nextTier.price+' 金幣':'已達最高店鋪等級';
    upgrade.disabled=busy || !nextTier || state.player.coins<nextTier.price;
    upgrade.dataset.target=nextTier?.level || '';
    refreshPreview();
  }
  function setPosition(x,y) {
    const p=pieceById(current().id);
    preview={id:p.id,...boundPosition(p,x,y)};
    refreshPreview();
  }
  async function transact(action,onSuccess) {
    if (busy) return;
    busy=true;
    render();
    const result=await transactState(action);
    busy=false;
    if (result.ok) onSuccess?.();
    if (root.isConnected) render(getState());
    toast(result.message);
  }
  root.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if (!b || b.disabled || busy) return;
    if (b.dataset.category) {category=b.dataset.category;preview=null;render();return;}
    if (b.dataset.preview) {preview={...saved(),id:b.dataset.preview,...boundPosition(pieceById(b.dataset.preview),saved().x,saved().y)};render();return;}
    const {id,x,y}=current(),room=area;
    switch (b.dataset.action) {
      case 'cancel': preview=null;render();break;
      case 'buy': transact(s=>buyPiece(s,id));break;
      case 'apply': transact(s=>applyPiece(s,room,id,x,y),()=>{preview=null;});break;
      case 'upgrade': {
        const target=Number(b.dataset.target);
        transact(s=>upgradeShop(s,target));
        break;
      }
      case 'reset':
        openDialog('<h2 id="dialog-title">還原所有區域的配置？</h2><p class="dialog-description">家具位置與款式將回到初始設定，展示角家具會收起。已購家具、店鋪等級和已開放區域會保留。</p><div class="dialog-actions"><button class="pixel-button secondary" id="keep-layout">保留配置</button><button class="pixel-button" id="restore-layout">還原配置</button></div>','BAKERY WORKSHOP');
        document.querySelector('#keep-layout').addEventListener('click',closeDialog);
        document.querySelector('#restore-layout').addEventListener('click',()=>{closeDialog();transact(restoreLayout,()=>{preview=null;});});
        break;
    }
  });
  root.addEventListener('change',e=>{if (e.target.matches('[data-room]')) {area=e.target.value;preview=null;render();}});
  root.addEventListener('input',e=>{
    if (!e.target.dataset.axis) return;
    setPosition(q('[data-axis=x]').valueAsNumber,q('[data-axis=y]').valueAsNumber);
  });
  scene.addEventListener('pointerdown',e=>{
    const selector=moveTargets[category],slot=current();
    if (busy || dragging || e.button!==0 || !selector || slot.id==='daylight' || !e.target.closest(selector)) return;
    e.preventDefault();
    dragging={pointer:e.pointerId,startX:e.clientX,startY:e.clientY,x:slot.x,y:slot.y,before:preview};
    scene.setPointerCapture(e.pointerId);
  });
  function followPointer(e) {
    if (dragging?.pointer!==e.pointerId) return;
    const scale=640/scene.getBoundingClientRect().width;
    setPosition(dragging.x+(e.clientX-dragging.startX)*scale,dragging.y+(e.clientY-dragging.startY)*scale);
  }
  scene.addEventListener('pointermove',followPointer);
  scene.addEventListener('pointerup',e=>{
    if (dragging?.pointer!==e.pointerId) return;
    followPointer(e);
    dragging=null;
  });
  scene.addEventListener('pointercancel',e=>{if(dragging?.pointer===e.pointerId){preview=dragging.before;refreshPreview();dragging=null;}});
  scene.addEventListener('lostpointercapture',e=>{if (e.target===scene && dragging?.pointer===e.pointerId) dragging=null;});
  render();
  const unsubscribe=subscribe(render);
  return ()=>{stopScene();unsubscribe();};
}
