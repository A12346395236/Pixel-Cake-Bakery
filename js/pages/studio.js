import { mountKitchen } from '../components/atmosphere.js';
import { mountToolbox } from '../studio/toolbox.js';
import { placementFeedback } from '../studio/feedback.js';
import { UNLOCKS, isUnlocked } from '../growth/rules.js';
import { getState, subscribe, transactState } from '../state.js';
import { toast } from '../components/ui.js';
import { MATERIALS, FLAVORS, LIMITS, STAGE, materialByType } from '../studio/catalog.js';
import { clone, clamp, createDecoration } from '../studio/model.js';
import { getStudio, editCake, undoCake, redoCake } from '../studio/store.js';
import { studioView } from '../studio/view.js';
import { createCanvasRenderer, drawSprite } from '../studio/renderer.js';
import { bindStudioPointers } from '../studio/pointer.js';
import { openCakePreview, openWorkLibrary } from '../studio/works.js';
import { ingredientCost, shortages } from '../market/recipe.js';
import { mountWorkbench } from '../menu/workbench.js';
import { openDirectDelivery, openRestock } from '../menu/dialogs.js';

export function renderStudio(container) {
  container.innerHTML = studioView();
  const root = container.querySelector('.studio-page'), canvas = root.querySelector('#cake-canvas');
  const workflow=document.createElement('aside');
  workflow.className='studio-workflow';
  const options=root.querySelector('.studio-options'),center=root.querySelector('.studio-center');
  const settings=document.createElement('details');
  settings.className='workshop-base-settings';settings.open=false;
  settings.innerHTML='<summary>蛋糕形狀、層數與顏色</summary>';
  settings.append(options);center.prepend(settings);
  root.querySelector('.studio-grid').prepend(workflow);
  const materials=document.createElement('div');
  materials.className='workshop-materials';
  materials.innerHTML='<div data-workshop-materials></div><button type="button" class="text-button" data-workshop-restock>工坊補貨 →</button>';
  root.querySelector('.studio-tools').before(materials);
  const direct=document.createElement('button');
  direct.type='button';direct.className='studio-finish';direct.dataset.directFinish='';
  direct.textContent='完成並交付顧客';
  const remove=document.createElement('button');remove.type='button';remove.dataset.action='delete';remove.textContent='刪除選取';remove.disabled=true;root.querySelector('[data-action=clear]').before(remove);
  root.querySelector('.studio-tools').append(direct);
  const free=document.createElement('button');free.type='button';free.dataset.freeMode='';free.textContent='自由創作模式';root.querySelector('.studio-tools').append(free);
  root.querySelector('[data-action=finish]').textContent='自由作品儲存';
  const abort = new AbortController(), listenerOptions = { signal: abort.signal };
  let studio = getStudio(), liveDocument = null, selectedId = null, mode = 'click', activeMaterial = 'strawberry';
  const getDocument = () => liveDocument || studio.draft;
  const query = selector => root.querySelector(selector);
  const renderer = createCanvasRenderer(canvas, getDocument, () => selectedId);
  const setStatus = saved => {
    const status = query('#studio-save-status');
    status.dataset.saved = String(saved);
    status.textContent = saved ? `草稿已自動儲存 · ${new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}` : '這次修改未能儲存，請確認儲存空間後重試。';
  };
  const persist = async next => { liveDocument = null; const saved = await editCake(next); if (root.isConnected) { if (!saved) refresh(); setStatus(saved); } };
  let pendingEdit = Promise.resolve();
  const edit = mutate => {
    pendingEdit = pendingEdit.then(() => {
      const next=clone(getStudio().draft);
      mutate(next);
      saving=true;
      return persist(next).finally(()=>{saving=false;});
    });
    return pendingEdit;
  };
  let saving=false;
  const queueDocument = next => {
    pendingEdit=pendingEdit.then(async()=>{saving=true;try{return await persist(next);}finally{saving=false;}});
    return pendingEdit;
  };
  const setMode = next => {
    mode = next; root.dataset.mode = mode;
    root.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    const name = materialByType(activeMaterial)?.label || '素材';
    query('#studio-mode-help').textContent = {
      select: '點選已有裝飾後拖動，或使用下方的旋轉、縮放與位置工具。',
      click: `已選「${name}」：點擊蛋糕放置。要移動裝飾請切到「選取」。`,
      drag: '按住右側素材，拖到蛋糕上放開。手機與平板也能使用。',
      paint: '按住蛋糕自由塗抹奶油。每次放開算一筆，可單獨撤銷。',
    }[mode];
    canvas.setAttribute('aria-label', `蛋糕編輯畫布。${query('#studio-mode-help').textContent} 選取的裝飾可用方向鍵移動，Delete 刪除。`);
  };
  const refreshSelection = () => {
    const item = getDocument().decorations.find(decoration => decoration.id === selectedId);
    query('#selected-material-name').textContent = item ? materialByType(item.type).label : '尚未選取';
    root.querySelectorAll('[data-action=delete]').forEach(button=>{button.disabled=!item;});
    query('#material-rotation').disabled = !item; query('#material-scale').disabled = !item;
    query('#material-x').disabled = !item; query('#material-y').disabled = !item;
    query('#material-rotation').value = item?.rotation || 0;
    query('#material-scale').value = (item?.scale || 1) * 100;
    query('#rotation-value').textContent = `${Math.round(item?.rotation || 0)}°`;
    query('#scale-value').textContent = `${Math.round((item?.scale || 1) * 100)}%`;
    query('#material-x').value = item ? Math.round(item.x) : '';
    query('#material-y').value = item ? Math.round(item.y) : '';
  };
  const refresh = (state = getState()) => {
    const inventory = state.inventory;
    for (const rule of UNLOCKS.filter(item=>['milk','crown','rosette','medalTopper'].includes(item.id))) {
      const option = rule.id==='milk' ? query('#cake-flavor option[value=milk]') : query(`[data-material="${rule.id}"]`);
      const locked = !isUnlocked(state,rule.id);
      option.disabled = locked;
      const label = rule.name + (locked ? (rule.contest ? ' · 比賽金獎解鎖' : rule.badge ? ' · 成就解鎖' : ` · Lv. ${rule.level}`) : '');
      if (rule.id==='milk') option.textContent = label;
      else option.querySelector('span').textContent = label;
      if(rule.id!=='milk') option.setAttribute('aria-label',label);
    }
    const doc = studio.draft;
    if (!doc.decorations.some(item => item.id === selectedId)) selectedId = null;
    root.querySelectorAll('[data-shape]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.shape === doc.shape)));
    root.querySelectorAll('[data-layers]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.layers) === doc.layers)));
    root.querySelectorAll('[data-color-field]').forEach(button => button.setAttribute('aria-pressed', String(doc[button.dataset.colorField] === button.dataset.color)));
    root.querySelectorAll('[data-custom-color]').forEach(input => { input.value = doc[input.dataset.customColor]; });
    root.querySelectorAll('[data-material]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.material === activeMaterial)));
    query('#cake-flavor').value = doc.flavor;
    query('#studio-work-count').textContent = studio.works.length;
    query('#studio-object-count').textContent = `${doc.decorations.length} 個裝飾 · ${doc.strokes.length} 筆奶油`;
    query('[data-action=undo]').disabled = !studio.past.length;
    query('[data-action=redo]').disabled = !studio.future.length;
    query('[data-action=clear]').disabled = !doc.decorations.length && !doc.strokes.length;
    const missing = shortages(inventory, ingredientCost(doc));
    const note = query('#draft-shortage');
    note.hidden = !missing.length;
    note.querySelector('span').textContent = missing.length ? '材料不足：' + missing.map(m => `${m.label}缺 ${m.needed - m.available} 份`).join('、') : '';
    refreshSelection(); renderer.render();
  };
  const unsubscribe = subscribe(gameState => { studio = gameState.studio; refresh(gameState); });
  const select = id => { selectedId = id; refreshSelection(); renderer.render(); };
  const pointers = bindStudioPointers({
    canvas, root, ctx: renderer.ctx, getDocument, getMode: () => mode, getMaterial: () => activeMaterial,
    getBrush: () => ({ color: query('#brush-color').value, size: Number(query('#brush-size').value) }),
    canStart:()=>!saving,
    select, live(doc) { liveDocument = doc; renderer.render(); }, notify: toast,
    commit(action) {
      if (action.kind === 'document') { queueDocument(action.document); refreshSelection(); return; }
      if (studio.draft.decorations.length >= LIMITS.decorations) { toast(`每份蛋糕最多 ${LIMITS.decorations} 個裝飾，可先刪除部分素材。`); return; }
      const item = createDecoration(action.type, action.point); selectedId = item.id;
      edit(doc => doc.decorations.push(item)).then(()=>{if(getStudio().draft.decorations.some(d=>d.id===item.id))placementFeedback(canvas,item);});
    },
  });
  const stopKitchen=mountKitchen(root);
  const stopWorkbench=mountWorkbench(workflow,async()=>{await pendingEdit;pointers.cancel();});
  const performHistory = action => { pointers.cancel(); liveDocument=null; pendingEdit=pendingEdit.then(async()=>{const saved=await (action==='undo'?undoCake():redoCake());if(root.isConnected)setStatus(saved);}); };
  const deleteSelected = () => { const id=selectedId;if(!id)return;pointers.cancel();edit(doc=>{doc.decorations=doc.decorations.filter(item=>item.id!==id);}); };

  root.addEventListener('click', async event => {
    if (event.target.closest('[data-toggle-materials]')) {
      const panel=query('.studio-materials'), button=query('[data-toggle-materials]');
      panel.classList.toggle('is-collapsed');
      button.setAttribute('aria-expanded',String(!panel.classList.contains('is-collapsed')));
      return;
    }
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.mode) { pointers.cancel(); setMode(button.dataset.mode); return; }
    if (button.dataset.shape) { edit(doc => { doc.shape = button.dataset.shape; }); return; }
    if (button.dataset.layers) { edit(doc => { doc.layers = Number(button.dataset.layers); }); return; }
    if (button.dataset.colorField) { edit(doc => { doc[button.dataset.colorField] = button.dataset.color; }); return; }
    if (button.dataset.material) {
      activeMaterial = button.dataset.material;
      setMode(mode === 'drag' ? 'drag' : 'click'); refresh(); return;
    }
    if (button.hasAttribute('data-free-mode')) {await pendingEdit;const result=await transactState(s=>{s.studio.activeOrderId=null;return {ok:true};});toast(result.ok?'已切換自由創作，保留目前草稿。':result.message);return;}
    if (button.hasAttribute('data-direct-finish')) {
      await pendingEdit;pointers.cancel();openDirectDelivery();return;
    }
    if (button.hasAttribute('data-workshop-restock')) {await pendingEdit;openRestock();return;}
    const action = button.dataset.action;
    if (action === 'undo' || action === 'redo') performHistory(action);
    if (action === 'delete') deleteSelected();
    if (action === 'clear') {pointers.cancel();edit(doc => { doc.decorations = []; doc.strokes = []; });}
    if (action === 'preview' || action === 'finish') { await pendingEdit; if (root.isConnected) openCakePreview(getStudio().draft, action === 'finish'); }
    if (action === 'library') openWorkLibrary(toast);
  }, listenerOptions);

  root.addEventListener('input', event => {
    const input = event.target;
    if (input.id === 'brush-size') { query('#brush-size-value').textContent = input.value; return; }
    if (input.dataset.customColor) {
      liveDocument ||= clone(studio.draft); liveDocument[input.dataset.customColor] = input.value; renderer.render(); return;
    }
    if (!input.dataset.transform || !selectedId) return;
    liveDocument ||= clone(studio.draft);
    const item = liveDocument.decorations.find(item => item.id === selectedId);
    if (!item) return;
    item[input.dataset.transform] = Number(input.value) / (input.dataset.transform === 'scale' ? 100 : 1);
    query(input.dataset.transform === 'scale' ? '#scale-value' : '#rotation-value').textContent = `${input.value}${input.dataset.transform === 'scale' ? '%' : '°'}`;
    renderer.render();
  }, listenerOptions);

  root.addEventListener('change', event => {
    const input = event.target;
    if (input.id === 'cake-flavor') { const flavorId=input.value; edit(doc => { doc.flavor = flavorId; doc.spongeColor = FLAVORS.find(flavor => flavor.id === flavorId).color; }); return; }
    if ((input.dataset.transform || input.dataset.customColor) && liveDocument) { queueDocument(liveDocument);liveDocument=null; return; }
    if (input.dataset.position && selectedId) {
      if (!Number.isFinite(input.valueAsNumber)) { refreshSelection(); return; }
      const position=input.valueAsNumber, axis=input.dataset.position, id=selectedId;
      edit(doc => { const item = doc.decorations.find(item => item.id === id); if (item) item[axis] = clamp(position, 0, axis === 'x' ? STAGE.width : STAGE.height); });
    }
  }, listenerOptions);

  root.addEventListener('keydown', event => {
    if (event.target.closest('input, select, textarea') || window.document.querySelector('#game-dialog').open) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault(); performHistory(event.shiftKey ? 'redo' : 'undo'); return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); performHistory('redo'); return; }
    if (event.key === 'Escape') { pointers.cancel(); select(null); setMode('select'); return; }
    if (!selectedId || event.target !== canvas) return;
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); deleteSelected(); return; }
    const directions = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
    if (directions[event.key]) {
      event.preventDefault(); const [dx,dy] = directions[event.key], step = event.shiftKey ? 10 : 1;
      edit(doc => { const item = doc.decorations.find(item => item.id === selectedId); item.x = clamp(item.x + dx * step, 0, STAGE.width); item.y = clamp(item.y + dy * step, 0, STAGE.height); });
    }
  }, listenerOptions);

  const fold = document.createElement('button');
  fold.type='button'; fold.className='studio-material-toggle';
  fold.dataset.toggleMaterials=''; fold.textContent='裝飾素材與筆刷 ▾';
  fold.setAttribute('aria-controls','studio-material-body');
  fold.setAttribute('aria-expanded','true');
  const panel=query('.studio-materials'), body=document.createElement('div');
  body.id='studio-material-body';
  body.append(query('.studio-material-groups'),query('.studio-brush'));
  panel.append(body); panel.prepend(fold);
  mountToolbox(root,settings,async()=>{pointers.cancel();await pendingEdit;});
  MATERIALS.forEach(material => {
    const mini = query(`[data-material="${material.type}"] canvas`), ctx = mini.getContext('2d');
    ctx.translate(20, 20); drawSprite(ctx, material.type, 32, 32);
  });
  setMode(mode); refresh();
  return () => { unsubscribe(); stopKitchen(); stopWorkbench(); abort.abort(); pointers.destroy(); renderer.destroy(); };
}
