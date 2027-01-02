import { getState, subscribe, transactState } from '../state.js';
import { icon, toast } from '../components/ui.js';
import { openDialog } from '../components/dialog.js';
import { openWorkLibrary } from '../studio/works.js';
import { drawCake, renderPreview } from '../studio/renderer.js';
import { FLAVORS, SHAPES } from '../studio/catalog.js';
import { INGREDIENTS } from '../market/catalog.js';
import { escapeHTML } from '../orders/view.js';
import { BADGES } from '../growth/badges.js';
import { UNLOCKS, isUnlocked } from '../growth/rules.js';
import { recipeCount } from '../growth/model.js';
import { claimBadge } from '../growth/actions.js';

const date = value => new Date(value).toLocaleDateString('zh-TW');
const options = (items,value) => items.map(i=>`<option value="${i.id}" ${String(i.id)===value?'selected':''}>${i.label}</option>`).join('');
const nameOf = (items,id) => items.find(item=>item.id===id)?.label || '';
const filter = (id,label,items,value) => `<label>${label}<select data-filter="${id}"><option value="">全部</option>${options(items,value)}</select></label>`;

function albumView(state, filters, page) {
  const entries = state.growth.album.filter(e=>(!filters.flavor || filters.flavor===e.document.flavor)
    && (!filters.shape || filters.shape===e.document.shape) && (!filters.stars || Number(filters.stars)===e.rating)).reverse();
  const pages = Math.max(1,Math.ceil(entries.length/6));
  page = Math.min(page,pages-1);
  const cards = entries.slice(page*6,page*6+6).map(entry => {
    const doc = entry.document;
    return `<button class="recipe-page" data-entry="${entry.id}"><canvas width="300" height="240" aria-hidden="true"></canvas>
      <span class="recipe-caption"><strong>${escapeHTML(entry.name)}</strong><span class="recipe-stars" aria-label="完成評分 ${entry.rating} 星">${'★'.repeat(entry.rating)}${'☆'.repeat(5-entry.rating)}</span>
      <small>${nameOf(FLAVORS,doc.flavor)} · ${nameOf(SHAPES,doc.shape)} · ${doc.layers} 層</small><small>${date(entry.createdAt)} · 同款製作 ${recipeCount(state,doc)} 次</small></span></button>`;
  }).join('');
  return `<div class="folio-controls">${filter('flavor','口味',FLAVORS,filters.flavor)}${filter('shape','造型',SHAPES,filters.shape)}${filter('stars','完成星級',[1,2,3,4,5].map(n=>({id:n,label:n+' 星'})),filters.stars)}
    <span>${entries.length} 份作品</span></div>${cards?`<div class="folio-grid">${cards}</div>`:`<div class="folio-empty">${icon('book')}<h2>${state.growth.album.length?'沒有符合條件的蛋糕':'圖鑑的第一頁，留給你的蛋糕。'}</h2><p>${state.growth.album.length?'調整口味、造型或星級，再看看其他作品。':'儲存成品後，點「加入蛋糕圖鑑」。以前做好的蛋糕也可以從作品櫃收錄。'}</p></div>`}
    ${pages>1?`<div class="folio-pager"><button data-turn="-1" ${page===0?'disabled':''}>上一頁</button> 第 ${page+1} / ${pages} 頁 <button data-turn="1" ${page===pages-1?'disabled':''}>下一頁</button></div>`:''}`;
}

function badgesView(state) {
  return `<div class="badge-grid">${BADGES.map((b,index)=>{
    const count = Math.min(b.target,b.count(state)), claimed = state.growth.claims.includes(b.id);
    const ready = count===b.target && !claimed;
    return `<article class="badge-sheet ${ready?'ready':''}"><div class="badge-emblem">${icon(['cake','orders','heart','book','basket'][index%5])}</div><div><h2>${b.name}</h2><p>${b.description}</p><progress value="${count}" max="${b.target}" aria-label="${b.name}"></progress> <small>${count} / ${b.target}</small><p>${b.coins} 金幣 · ${b.xp} EXP${b.id==='first-cake'?' · 皇冠糖牌':''}</p><button class="pixel-button secondary" data-badge="${b.id}" ${ready?'':'disabled'}>${claimed?'已領取':ready?'領取獎勵':'進行中'}</button></div></article>`;
  }).join('')}</div>`;
}
function unlockView(state) {
  return `<div class="unlock-list">${UNLOCKS.map(u=>{
    const open = isUnlocked(state,u.id);
    return `<article><span class="unlock-ticket">${u.level?'Lv. '+u.level:u.contest?'比賽':'成就'}</span><div><small>${u.kind}</small><h2>${u.name}</h2><p>${u.contest?'達成任一比賽金獎標準':u.badge?'領取「第一個蛋糕」獎勵':`玩家達到等級 ${u.level}`}</p></div>${open?`<a href="#${u.route}">已解鎖 →</a>`:'<small>未解鎖</small>'}</article>`;
  }).join('')}</div>`;
}

function openEntry(state,id) {
  const e = state.growth.album.find(entry=>entry.id===id);
  if (!e) return;
  const doc = e.document, review = state.growth.bakes.find(b=>b.id===id)?.review;
  const ingredients = Object.entries(e.ingredients).map(([key,n])=>`${INGREDIENTS[key].label} × ${n}`);
  openDialog(`<h2 id="dialog-title">${escapeHTML(e.name)}</h2><div class="studio-dialog-preview"><canvas aria-label="收藏蛋糕" id="album-preview"></canvas></div><p>${date(e.createdAt)} · ${nameOf(FLAVORS,doc.flavor)} · ${nameOf(SHAPES,doc.shape)} · ${doc.layers} 層</p><p>完成評分 ${e.rating} 星 · ${review?'顧客評價 '+review+' 星':'尚無顧客評價'}</p><p>相同口味、造型與層數共製作 ${recipeCount(state,doc)} 次</p><div class="recipe-stock"><strong>使用材料</strong><p>${ingredients.join('、')}</p></div>`,'RECIPE NOTES');
  renderPreview(document.querySelector('#album-preview'),doc);
}

export function renderCollection(container) {
  let tab='album', page=0;
  const filters={flavor:'',shape:'',stars:''};
  container.innerHTML = `<section class="page folio"><header class="folio-heading"><div class="folio-seal" aria-hidden="true">${icon('book')}</div><div><span class="eyebrow">BAKERY JOURNAL</span><h1>蛋糕圖鑑</h1><p id="folio-summary"></p></div><button class="pixel-button secondary" data-library>從作品櫃收錄</button></header>
    <nav class="folio-tabs" aria-label="手帳分類"><button data-tab="album">收藏作品</button><button data-tab="badges">成就獎章</button><button data-tab="levels">成長與解鎖</button></nav><div id="folio-body"></div></section>`;
  const root=container.querySelector('.folio'), body=root.querySelector('#folio-body');
  function render(state) {
    const {player,growth} = state;
    const focused = root.contains(document.activeElement) ? document.activeElement : null;
    root.querySelector('#folio-summary').textContent = `Lv. ${player.level} · ${player.experience} / ${player.nextLevelExperience} EXP　｜　收藏 ${growth.album.length} 份 · 已領成就 ${growth.claims.length} / ${BADGES.length}`;
    root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
    body.innerHTML = tab==='album'?albumView(state,filters,page):tab==='badges'?badgesView(state):unlockView(state);
    for (const card of body.querySelectorAll('[data-entry]')) {
      const entry = growth.album.find(e=>e.id===card.dataset.entry);
      const ctx = card.querySelector('canvas').getContext('2d');
      ctx.scale(.5,.5); drawCake(ctx,entry.document);
    }
    if (focused?.dataset.filter) body.querySelector(`[data-filter="${focused.dataset.filter}"]`)?.focus({preventScroll:true});
  }
  root.addEventListener('change',e=>{
    if (!e.target.dataset.filter) return;
    filters[e.target.dataset.filter]=e.target.value; page=0; render(getState());
  });
  root.addEventListener('click',async e=>{
    const button=e.target.closest('button');
    if (!button || button.disabled) return;
    if (button.hasAttribute('data-library')) { openWorkLibrary(toast); return; }
    if (button.dataset.entry) { openEntry(getState(),button.dataset.entry); return; }
    if (button.dataset.badge) {
      button.disabled=true;
      const result=await transactState(s=>claimBadge(s,button.dataset.badge));
      toast(result.message);
    }
    if (button.dataset.tab) tab=button.dataset.tab;
    if (button.dataset.turn) page+=Number(button.dataset.turn);
    render(getState());
  });
  render(getState());
  return subscribe(render);
}
