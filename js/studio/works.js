import { assessmentHTML, animateAssessment } from '../scoring/view.js';
import { successFeedback } from './feedback.js';
import { collectWork } from '../growth/actions.js';
import { finishStars } from '../growth/model.js';
import { transactState } from '../state.js';
import { openDialog, closeDialog } from '../components/dialog.js';
import { renderPreview } from './renderer.js';
import { uid, clone, summarizeMaterials } from './model.js';
import { getFinishedCakes, saveWork, removeWork, loadWork } from './store.js';
import { getState, subscribe } from '../state.js';
import { ingredientCost, shortages } from '../market/recipe.js';
import { INGREDIENTS } from '../market/catalog.js';

const formatDate = value => new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

function bindCollectionButton(button,id) {
  const collected = getState().growth.album.some(page=>page.id===id);
  button.textContent = collected ? '已收入圖鑑' : '加入蛋糕圖鑑';
  button.disabled = collected;
  button.addEventListener('click',async () => {
    button.disabled = true;
    const result = await transactState(state=>collectWork(state,id));
    const added = result.ok || getState().growth.album.some(page=>page.id===id);
    button.textContent = added ? '已收入圖鑑' : '重試加入圖鑑';
    button.disabled = added;
    if (!result.ok) {
      const feedback = documentElement('#cake-save-feedback') || documentElement('#library-feedback');
      if (feedback) feedback.textContent = result.message;
    }
  });
}
export function openCakePreview(document, finish = false) {
  const snapshot = clone(document), createdAt = new Date().toISOString(), id = uid();
  openDialog(`<h2 id="dialog-title">${finish ? '甜蜜完成，替它取個名字吧！' : '你的甜蜜作品'}</h2><div class="studio-dialog-preview"><canvas id="finished-cake-preview" role="img" aria-label="目前蛋糕的成品預覽"></canvas></div>${finish ? '<form id="save-cake-form"><label class="field-label" for="cake-name">蛋糕名稱</label><input id="cake-name" class="name-input" maxlength="30" required placeholder="例如：草莓色的午後" aria-describedby="cake-name-help"><span class="field-help" id="cake-name-help">最多 30 個字元</span><div class="recipe-stock"><strong>本次製作配方</strong><p id="cake-recipe"></p><p id="cake-shortage" role="status"></p><a href="#market" id="cake-restock" hidden>前往材料商店補貨 →</a></div>' : ''}<div class="studio-result-meta"><h3>使用的材料</h3><ul id="cake-material-summary"></ul><p>製作日期 <time id="cake-created-date"></time></p></div><p class="field-help" id="cake-save-feedback" role="status">${finish ? '儲存作品時會扣除配方材料，完成後就能交給客人。' : '預覽不會改動你的草稿。'}</p><div class="dialog-actions"><button type="button" class="pixel-button secondary" id="close-cake-preview">繼續編輯</button>${finish ? '<button type="submit" class="pixel-button" id="save-cake-button">儲存作品</button>' : ''}</div>${finish ? '</form>' : ''}`, finish ? 'BAKED WITH LOVE' : 'A SWEET PREVIEW');
  renderPreview(documentElement('#finished-cake-preview'), snapshot);
  for (const text of summarizeMaterials(snapshot)) { const li = window.document.createElement('li'); li.textContent = text; documentElement('#cake-material-summary').append(li); }
  documentElement('#cake-created-date').textContent = formatDate(createdAt);
  documentElement('#cake-created-date').dateTime = createdAt;
  documentElement('#close-cake-preview').addEventListener('click', closeDialog);
  if (!finish) return;
  const input = documentElement('#cake-name');
  input.value = '我的手作蛋糕';
  input.addEventListener('input', () => input.setCustomValidity(''));
  const cost = ingredientCost(snapshot);
  const button = documentElement('#save-cake-button');
  const feedback = documentElement('#cake-save-feedback');
  const link = documentElement('#cake-restock');
  const recipe = documentElement('#cake-recipe');
  const shortageNote = documentElement('#cake-shortage');
  const dialog = documentElement('#game-dialog');
  let busy = false, saved = false;
  function refresh(state) {
    if (saved) return;
    const missing = shortages(state.inventory, cost);
    recipe.textContent = Object.entries(cost).map(([key, count]) => `${INGREDIENTS[key].label} × ${count}`).join('、');
    shortageNote.textContent = missing.length
      ? '材料不足：' + missing.map(m => `${m.label}還缺 ${m.needed - m.available} 份（現有 ${m.available}）`).join('、')
      : '庫存足夠，可以製作。';
    link.hidden = !missing.length;
    button.disabled = busy || !!missing.length;
  }
  refresh(getState());
  const unsubscribe = subscribe(refresh);
  dialog.addEventListener('close', unsubscribe, { once: true });
  link.addEventListener('click', closeDialog);
  documentElement('#save-cake-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || saved || button.disabled) return;
    if (!input.value.trim()) { input.setCustomValidity('請為蛋糕取個名字，不能只有空白。'); input.reportValidity(); return; }
    busy = true;
    button.disabled = true;
    const result = await saveWork(id, input.value, snapshot, createdAt);
    busy = false;
    saved = result.saved;
    if (!button.isConnected) return;
    if (saved) {
      button.textContent = '已儲存 ✓';
      input.disabled = true;
      shortageNote.textContent = '材料已扣除。';
      link.hidden = true;
      successFeedback(feedback);
      feedback.textContent = `作品已儲存，圖鑑完成星級 ${finishStars(snapshot)} 星，獲得 ${result.xp} EXP。`;
      feedback.insertAdjacentHTML('afterend',assessmentHTML(result.assessment,0,result.xp));
      animateAssessment(window.document.querySelector('#dialog-content'));
      const collect = window.document.createElement('button');
      collect.type = 'button'; collect.className = 'pixel-button secondary';
      button.after(collect);
      bindCollectionButton(collect,id);
    } else {
      feedback.textContent = result.message;
      refresh(getState());
    }
  });
  input.focus(); input.select();
}
const documentElement = selector => window.document.querySelector(selector);

export function openWorkLibrary(notify) {
  openDialog('<h2 id="dialog-title">我的甜蜜作品櫃</h2><p class="dialog-description">已保存的成品與材料紀錄。載入編輯會替換目前草稿，可以用撤銷回到原草稿。</p><div id="cake-work-list" class="studio-work-list"></div><p id="library-feedback" class="field-help" role="status"></p>', 'MADE BY YOU');
  const renderList = () => {
    const list = documentElement('#cake-work-list'); list.replaceChildren();
    const works = getFinishedCakes();
    if (!works.length) { const p = window.document.createElement('p'); p.className = 'studio-empty-works'; p.textContent = '作品櫃還空著。完成一份蛋糕，留下第一份甜蜜吧。'; list.append(p); return; }
    works.forEach(work => {
      const article = window.document.createElement('article'); article.className = 'studio-work-card';
      article.innerHTML = '<canvas aria-label="已儲存蛋糕預覽" role="img"></canvas><div><h3></h3><time></time><div class="studio-work-actions"><button type="button" class="pixel-button secondary" data-load-work>載入編輯</button><button type="button" class="pixel-button secondary" data-collect-work></button><button type="button" class="studio-delete" data-remove-work>移除</button></div></div>';
      bindCollectionButton(article.querySelector('[data-collect-work]'),work.id);
      article.querySelector('h3').textContent = work.name;
      article.querySelector('time').textContent = formatDate(work.createdAt);
      article.querySelector('time').dateTime = work.createdAt;
      renderPreview(article.querySelector('canvas'), work.document);
      article.querySelector('[data-load-work]').addEventListener('click', async () => { const saved = await loadWork(work.id); closeDialog(); if (location.hash === '#collection') location.hash = 'studio'; notify(saved ? '作品已載入，原草稿可以用撤銷找回。' : '載入未完成，請確認儲存空間後重試。'); });
      const removeButton = article.querySelector('[data-remove-work]');
      removeButton.addEventListener('click', async () => {
        if (removeButton.dataset.confirm !== 'yes') { removeButton.dataset.confirm = 'yes'; removeButton.textContent = '確定移除？'; return; }
        removeButton.disabled=true;
        const saved = await removeWork(work.id); renderList();
        documentElement('#library-feedback').textContent = saved ? '已移除作品。' : '瀏覽器無法儲存，作品仍保留，請稍後重試。';
      });
      list.append(article);
    });
  };
  renderList();
}
