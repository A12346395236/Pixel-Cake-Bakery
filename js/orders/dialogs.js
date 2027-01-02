import { assessmentHTML, animateAssessment } from '../scoring/view.js';
import { isUnlocked } from '../growth/rules.js';
import { getState, subscribe } from '../state.js';
import { openDialog, closeDialog } from '../components/dialog.js';
import { toast } from '../components/ui.js';
import { renderPreview } from '../studio/renderer.js';
import { CUSTOMERS, customerById, INGREDIENTS } from './catalog.js';
import { FLAVORS, materialByType } from '../studio/catalog.js';
import { gradeCake } from './grading.js';
import { deliveryCost, shortages } from '../market/recipe.js';
import { deliverOrder, claimOrder } from './store.js';
import { escapeHTML, portrait, requirementsHTML, inventoryHTML } from './view.js';

const query=selector=>document.querySelector(selector);
const date=value=>new Intl.DateTimeFormat('zh-TW',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
export function openGuestBook() {
  const state=getState();
  openDialog(`<h2 id="dialog-title">小店熟客手帳</h2><p class="dialog-description">每個人都帶著不同的心情來到小店。客人的喜好會影響訂單，交付評分也會改變滿意度。</p><div class="customer-directory">${CUSTOMERS.filter(c=>isUnlocked(state,c.id)).map(c=>`<article>${portrait(c)}<div><h3>${c.name}<span>滿意度 ${state.customers[c.id].satisfaction}%</span></h3><p>${c.personality}</p><small>喜歡 ${FLAVORS.find(f=>f.id===c.favoriteFlavor).label} · ${materialByType(c.favoriteDecoration).label}</small><small>來訪 ${state.customers[c.id].visits} 次 · 評價 ${state.customers[c.id].reviews} 次</small>${state.customers[c.id].lastReview?`<small>${'★'.repeat(state.customers[c.id].lastReview.stars)} ${escapeHTML(state.customers[c.id].lastReview.text)}</small>`:''}</div></article>`).join('')}</div>`,'FAMILIAR FACES');
}
export function openInventory() {
  openDialog(`<h2 id="dialog-title">小店材料庫存</h2><p class="dialog-description">製作室與商店共用這份庫存。成品儲存時會扣料，舊版尚未扣料的作品於交付時結算。</p><div id="inventory-counts">${inventoryHTML(getState())}</div><a class="pantry-link" href="#market" id="inventory-to-shop">前往材料商店 →</a>`,'THE LITTLE PANTRY');
  const counts = query('#inventory-counts');
  const unsubscribe = subscribe(state => { counts.innerHTML = inventoryHTML(state); });
  query('#game-dialog').addEventListener('close',unsubscribe,{once:true});
  query('#inventory-to-shop').addEventListener('click',closeDialog);
}
function checksHTML(result) {
  return `<div class="order-grading-checks">${result.checks.map(c=>`<div data-pass="${c.passed}"><span>${c.passed?'✓':'×'}</span><p><strong>${escapeHTML(c.label)}</strong><small>需求：${escapeHTML(c.expected)}<br>作品：${escapeHTML(c.actual)}</small></p></div>`).join('')}</div>`;
}
export function openOrderResult(id,history=false) {
  const state=getState(),order=(history?state.orders.history:state.orders.active).find(o=>o.id===id);
  if(!order?.result){toast('找不到這份評分紀錄。');return;}
  const customer=customerById(order.customerId),result=order.result;
  const reaction=escapeHTML(result.reaction);
  const claimed=Object.hasOwn(state.orders.receipts,id);
  openDialog(`<h2 id="dialog-title">${claimed?'一份心意，已經送達。':'甜蜜送達！聽聽客人的心情'}</h2><div class="order-result-customer">${portrait(customer)}<div><h3>${customer.name}</h3><p>「${reaction}」</p></div></div><div class="order-result-stars" aria-label="${result.stars} 星">${'★'.repeat(result.stars)}<span>${'☆'.repeat(5-result.stars)}</span></div><p class="order-result-name">${escapeHTML(result.workName)}</p><div class="order-score-breakdown"><span>需求符合度 <b>${result.match}%</b></span><span>裝飾完整度 <b>${result.integrity}%</b></span><span>創意加分 <b>＋${result.creativity}</b></span><span>顧客訂單總分 <b>${result.score} / 100</b></span></div>${checksHTML(result)}<div class="order-result-reward"><strong>＋ ${result.coins} 金幣</strong><strong>＋ ${result.experience} EXP</strong></div><p class="field-help">交付時間 ${date(result.deliveredAt)} · 材料已結算</p><p class="field-help" id="order-claim-feedback" role="status">${claimed?'獎勵已領取，這筆紀錄不會重複發放。':'關閉視窗也沒關係，可以從訂單中心再次領取。'}</p><div class="dialog-actions"><button type="button" class="pixel-button secondary" id="order-result-close">回到訂單中心</button>${claimed?'':'<button type="button" class="pixel-button" id="claim-order-button">領取獎勵</button>'}</div>`,'A SWEET LITTLE THANK YOU');
  if(result.document){
    query('.order-result-name').insertAdjacentHTML('afterend','<div class="studio-dialog-preview"><canvas id="scored-order-preview" aria-label="交付的蛋糕作品"></canvas></div>');
    renderPreview(query('#scored-order-preview'),result.document);
  }
  if(result.assessment){query('#order-claim-feedback').insertAdjacentHTML('beforebegin',assessmentHTML(result.assessment,result.coins,result.experience,result.reaction));animateAssessment(query('#dialog-content'));}
  query('#order-result-close').addEventListener('click',closeDialog);
  query('#claim-order-button')?.addEventListener('click',async event=>{
    const button=event.currentTarget;button.disabled=true;
    const outcome=await claimOrder(id);
    if(outcome.ok){button.textContent='已領取 ✓';query('#order-claim-feedback').textContent='金幣、經驗值與訂單紀錄已儲存。';}
    else{button.disabled=false;query('#order-claim-feedback').textContent=outcome.message;}
  });
}
export function openDelivery(id) {
  const state=getState(),order=state.orders.active.find(o=>o.id===id);
  if(!order||order.status!=='accepted'){toast('請先接受這張訂單。');return;}
  const works=state.studio.works.filter(w=>!state.orders.usedWorkIds.includes(w.id)),customer=customerById(order.customerId);
  openDialog(`<h2 id="dialog-title">把這份甜蜜，交給${customer.name}</h2><p class="dialog-description">選擇一份已儲存的蛋糕。新製成品已扣料，舊版成品依原配方於交付時結算。</p><ul class="order-requirements delivery-requirements">${requirementsHTML(order.requirements)}</ul>${works.length?`<form id="deliver-cake-form"><label class="field-label" for="delivery-work">選擇蛋糕成品</label><select id="delivery-work" class="order-work-select">${works.map(w=>`<option value="${w.id}">${escapeHTML(w.name)}</option>`).join('')}</select><div class="studio-dialog-preview"><canvas id="delivery-cake-preview" role="img" aria-label="準備交付的蛋糕"></canvas></div><div id="delivery-estimate"></div><a class="pantry-link" href="#market" id="delivery-restock" hidden>前往材料商店補貨 →</a><p class="field-help" id="delivery-feedback" role="status"></p><div class="dialog-actions"><button type="button" class="pixel-button secondary" id="delivery-cancel">繼續準備</button><button type="submit" class="pixel-button" id="deliver-confirm">交付並評分</button></div></form>`:'<div class="orders-empty-works">沒有尚未交付的成品。請先在製作室完成蛋糕，再按「儲存作品」。</div><div class="dialog-actions"><a class="pixel-button" href="#studio" id="delivery-to-studio">前往製作室</a></div>'}`,'WRAP IT WITH LOVE');
  query('#delivery-to-studio')?.addEventListener('click',closeDialog);
  if(!works.length)return;
  const estimate=()=>{
    const work=works.find(w=>w.id===query('#delivery-work').value),current=getState();
    const costs=deliveryCost(work),missing=shortages(current.inventory,costs),grade=gradeCake(order,work.document,customer);
    renderPreview(query('#delivery-cake-preview'),work.document);
    query('#delivery-estimate').innerHTML=`<div class="delivery-preview-score">預計評分 <strong>${'★'.repeat(grade.stars)}${'☆'.repeat(5-grade.stars)}</strong><span>${grade.score} / 100</span></div>${checksHTML(grade)}<details class="order-cost-details"><summary>${work.ingredientsPaid?'製作時已扣料，交付用量為 0':'查看舊版配方交付用量'}</summary><ul>${Object.entries(costs).map(([key,count])=>`<li>${INGREDIENTS[key].label}<span>${current.inventory.items[key]} → ${current.inventory.items[key]-count}</span></li>`).join('')}</ul></details>`;
    query('#deliver-confirm').disabled=missing.length>0;
    query('#delivery-restock').hidden=!missing.length;
    query('#delivery-feedback').textContent=missing.length?`材料不足：${missing.map(m=>`${m.label}需 ${m.needed}，現有 ${m.available}`).join('；')}`:'請確認需求與成品，交付後不能撤回。';
  };
  query('#delivery-restock').addEventListener('click',closeDialog);
  query('#delivery-work').addEventListener('change',estimate);estimate();
  query('#delivery-cancel').addEventListener('click',closeDialog);
  query('#deliver-cake-form').addEventListener('submit',async event=>{
    event.preventDefault();const button=query('#deliver-confirm');button.disabled=true;
    const outcome=await deliverOrder(id,query('#delivery-work').value);
    if(outcome.ok){closeDialog();requestAnimationFrame(()=>openOrderResult(id));}
    else{estimate();query('#delivery-feedback').textContent=outcome.message;if(outcome.code==='inventory')query('#delivery-restock').hidden=false;}
  });
}
