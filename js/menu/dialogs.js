import { assessmentHTML, animateAssessment } from '../scoring/view.js';
import { unitPrice } from '../business/model.js';
import { successFeedback } from '../studio/feedback.js';
import { getState, transactState } from '../state.js';
import { prepareOrder, applyProduct, finishAndServe } from './actions.js';
import { productById } from './catalog.js';
import { openDialog, closeDialog } from '../components/dialog.js';
import { toast } from '../components/ui.js';
import { renderPreview } from '../studio/renderer.js';
import { ingredientCost, shortages } from '../market/recipe.js';
import { buyInState } from '../market/actions.js';
import { INGREDIENTS } from '../market/catalog.js';
import { gradeCake } from '../orders/grading.js';
import { customerById } from '../orders/catalog.js';
import { escapeHTML } from '../orders/view.js';

export function confirmPreparation(id,product=false,onReady=()=>{}) {
  const state=getState();
  if (!product && state.studio.activeOrderId===id) {onReady();return;}
  const order=state.orders.active.find(o=>o.id===id);
  const name=product?productById(id)?.name:order?.menu?.name||'顧客訂製蛋糕';
  openDialog(`<h2 id="dialog-title">${product?'套用自由創作基底':'準備這份訂單'}</h2><p class="dialog-description">${escapeHTML(name)}。套用後會換成對應的蛋糕基底，原草稿可以用撤銷找回。${product?'':'接單後開始交付倒數。'}</p><p id="prepare-feedback" role="status"></p><div class="dialog-actions"><button class="pixel-button secondary" id="prepare-cancel">保留草稿</button><button class="pixel-button" id="prepare-confirm">套用並開始製作</button></div>`,'BAKERY WORKBENCH');
  document.querySelector('#prepare-cancel').addEventListener('click',closeDialog);
  const button=document.querySelector('#prepare-confirm'),feedback=document.querySelector('#prepare-feedback');
  button.addEventListener('click',async()=>{
    button.disabled=true;
    const result=await transactState(s=>product?applyProduct(s,id):prepareOrder(s,id));
    if(result.ok){closeDialog();onReady();}else{feedback.textContent=result.message;button.disabled=false;}
  });
}
export function openRestock() {
  const cost=ingredientCost(getState().studio.draft);
  const missing=shortages(getState().inventory,cost);
  openDialog('<h2 id="dialog-title">工坊補貨</h2><p class="dialog-description">按目前草稿列出缺少的材料，購買後即可繼續製作。</p><div id="workshop-restock"></div><p id="restock-feedback" role="status"></p>','THE LITTLE PANTRY');
  const list=document.querySelector('#workshop-restock'),feedback=document.querySelector('#restock-feedback');
  function render() {
    const state=getState(),items=shortages(state.inventory,cost);
    list.innerHTML=items.length?items.map(m=>{
      const p=INGREDIENTS[m.key],price=unitPrice(state,m.key),amount=Math.min(99,m.needed-m.available),locked=state.player.level<p.level;
      return `<div class="workshop-stock-row"><span>${p.label} · 缺 ${m.needed-m.available} 份</span><button class="pixel-button secondary" data-restock="${m.key}" data-quantity="${amount}" data-price="${price}" ${locked||state.player.coins<price*amount?'disabled':''}>${locked?'Lv. '+p.level+' 解鎖':'購買 '+amount+' 份 · '+price*amount+' 金幣'}</button></div>`;
    }).join(''):'<p>材料已充足，關閉視窗即可繼續。</p>';
  }
  list.addEventListener('click',async e=>{
    const b=e.target.closest('[data-restock]');
    if(!b||b.disabled)return;
    b.disabled=true;
    const key=b.dataset.restock,quantity=Number(b.dataset.quantity);
    const result=await transactState(s=>buyInState(s,key,quantity,Date.now(),Number(b.dataset.price)));
    feedback.textContent=result.ok?'材料已入庫。':result.message;
    render();
  });
  render();
}
export function openDirectDelivery() {
  const state=getState(),id=state.studio.activeOrderId,order=state.orders.active.find(o=>o.id===id);
  if(!order||order.status!=='accepted'){toast('請先選擇一張訂單。');return;}
  const doc=state.studio.draft,missing=shortages(state.inventory,ingredientCost(doc));
  const grade=gradeCake(order,doc,customerById(order.customerId));
  openDialog(`<h2 id="dialog-title">交付給${customerById(order.customerId).name}</h2><div class="studio-dialog-preview"><canvas id="direct-preview" aria-label="即將交付的蛋糕"></canvas></div><p>預計 ${grade.stars} 星 · ${grade.coins} 金幣 · 訂單 ${grade.experience} EXP ＋製作 20 EXP</p><p>依實際成品結算材料與評分，交付後自動領取報酬。</p><label class="toggle-field"><input type="checkbox" id="direct-collect"><span>同時將這份成品加入蛋糕圖鑑</span></label><p role="status" id="direct-feedback">${missing.length?'材料不足，請先補貨。':''}</p><div class="dialog-actions"><button class="pixel-button secondary" id="direct-back">繼續編輯</button><button class="pixel-button" id="direct-submit" ${missing.length?'disabled':''}>確認交付顧客</button></div>`,'WRAP IT WITH LOVE');
  renderPreview(document.querySelector('#direct-preview'),doc);
  document.querySelector('#direct-back').addEventListener('click',closeDialog);
  const b=document.querySelector('#direct-submit'),feedback=document.querySelector('#direct-feedback'),collect=document.querySelector('#direct-collect');
  b.addEventListener('click',async()=>{
    b.disabled=true;
    // Read the latest draft and order under the transaction lock.
    const result=await transactState(s=>finishAndServe(s,id,collect.checked,Date.now(),doc));
    if(!b.isConnected)return;
    if(!result.ok){feedback.textContent=result.message;b.disabled=false;return;}
    b.textContent='已交付並領獎 ✓';
    collect.disabled=true;
    feedback.textContent=`${'★'.repeat(result.result.stars)} ${result.result.reaction} 已獲得 ${result.coins} 金幣與 ${result.experience+result.bakeXP} EXP。`;
    feedback.insertAdjacentHTML('afterend',assessmentHTML(result.result.assessment,result.coins,result.experience+result.bakeXP,result.result.reaction));
    animateAssessment(document.querySelector('#dialog-content'));
    successFeedback(feedback);
    document.querySelector('#direct-back').textContent='回到工坊';
  });
}
