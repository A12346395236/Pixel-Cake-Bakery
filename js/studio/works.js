import { openDialog, closeDialog } from '../components/dialog.js';
import { renderPreview } from './renderer.js';
import { uid, clone, summarizeMaterials } from './model.js';
import { getFinishedCakes, saveWork, removeWork, loadWork } from './store.js';
import { LIMITS } from './catalog.js';

const formatDate = value => new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export function openCakePreview(document, finish = false) {
  const snapshot = clone(document), createdAt = new Date().toISOString(), id = uid();
  openDialog(`<h2 id="dialog-title">${finish ? '甜蜜完成，替它取個名字吧！' : '你的甜蜜作品'}</h2><div class="studio-dialog-preview"><canvas id="finished-cake-preview" role="img" aria-label="目前蛋糕的成品預覽"></canvas></div>${finish ? '<form id="save-cake-form"><label class="field-label" for="cake-name">蛋糕名稱</label><input id="cake-name" class="name-input" maxlength="30" required placeholder="例如：草莓色的午後" aria-describedby="cake-name-help"><span class="field-help" id="cake-name-help">最多 30 個字元</span>' : ''}<div class="studio-result-meta"><h3>使用的材料</h3><ul id="cake-material-summary"></ul><p>製作日期 <time id="cake-created-date"></time></p></div><p class="field-help" id="cake-save-feedback" role="status">${finish ? '按下儲存作品，會保存完整蛋糕資料，之後還能載入編輯。' : '預覽不會改動你的草稿。'}</p><div class="dialog-actions"><button type="button" class="pixel-button secondary" id="close-cake-preview">繼續編輯</button>${finish ? '<button type="submit" class="pixel-button" id="save-cake-button">儲存作品</button>' : ''}</div>${finish ? '</form>' : ''}`, finish ? 'BAKED WITH LOVE' : 'A SWEET PREVIEW');
  renderPreview(documentElement('#finished-cake-preview'), snapshot);
  for (const text of summarizeMaterials(snapshot)) { const li = window.document.createElement('li'); li.textContent = text; documentElement('#cake-material-summary').append(li); }
  documentElement('#cake-created-date').textContent = formatDate(createdAt);
  documentElement('#cake-created-date').dateTime = createdAt;
  documentElement('#close-cake-preview').addEventListener('click', closeDialog);
  if (!finish) return;
  const input = documentElement('#cake-name');
  input.value = '我的手作蛋糕';
  input.addEventListener('input', () => input.setCustomValidity(''));
  documentElement('#save-cake-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!input.value.trim()) { input.setCustomValidity('請為蛋糕取個名字，不能只有空白。'); input.reportValidity(); return; }
    const result = saveWork(id, input.value, snapshot, createdAt);
    const feedback = documentElement('#cake-save-feedback');
    if (result.full) { feedback.textContent = `作品櫃最多 ${LIMITS.works} 件。請先在作品櫃移除不需要的作品。`; return; }
    feedback.textContent = result.saved ? '作品已儲存！可以在製作室上方的「作品櫃」找到它。' : '作品目前只在記憶體中，瀏覽器無法寫入存檔。請釋放儲存空間後重試；重新整理可能遺失。';
    const button = documentElement('#save-cake-button');
    button.textContent = result.saved ? '已儲存 ✓' : '重試儲存'; button.disabled = result.saved;
    input.disabled = result.saved;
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
      article.innerHTML = '<canvas aria-label="已儲存蛋糕預覽" role="img"></canvas><div><h3></h3><time></time><div class="studio-work-actions"><button type="button" class="pixel-button secondary" data-load-work>載入編輯</button><button type="button" class="studio-delete" data-remove-work>移除</button></div></div>';
      article.querySelector('h3').textContent = work.name;
      article.querySelector('time').textContent = formatDate(work.createdAt);
      article.querySelector('time').dateTime = work.createdAt;
      renderPreview(article.querySelector('canvas'), work.document);
      article.querySelector('[data-load-work]').addEventListener('click', () => { const saved = loadWork(work.id); closeDialog(); notify(saved ? '作品已載入，原草稿可以用撤銷找回。' : '作品已載入，但草稿目前無法寫入存檔。'); });
      const removeButton = article.querySelector('[data-remove-work]');
      removeButton.addEventListener('click', () => {
        if (removeButton.dataset.confirm !== 'yes') { removeButton.dataset.confirm = 'yes'; removeButton.textContent = '確定移除？'; return; }
        const saved = removeWork(work.id); renderList();
        documentElement('#library-feedback').textContent = saved ? '已移除作品。' : '已從記憶體移除，但瀏覽器無法寫入；重新整理後可能恢復。';
      });
      list.append(article);
    });
  };
  renderList();
}
