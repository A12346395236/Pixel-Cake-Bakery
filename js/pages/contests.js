import { getState, subscribe, transactState } from '../state.js';
import { openDialog, closeDialog } from '../components/dialog.js';
import { icon } from '../components/ui.js';
import { escapeHTML } from '../orders/view.js';
import { currentContests, MEDALS } from '../contests/catalog.js';
import { entryWorks, checkConditions, enterContest } from '../contests/actions.js';
import { assessCake } from '../scoring/assessment.js';
import { assessmentHTML, animateAssessment } from '../scoring/view.js';
import { renderPreview } from '../studio/renderer.js';
import { summarizeMaterials } from '../studio/model.js';
import { INGREDIENTS } from '../market/catalog.js';

const date=n=>new Date(n).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
const rewardText=r=>`${r.coins} 金幣 · ${r.xp} EXP${r.decoration?' · 金獎緞帶糖牌（永久解鎖）':''}${Object.entries(r.materials).map(([k,n])=>' · '+INGREDIENTS[k].label+' × '+n).join('')}`;
const q=s=>document.querySelector(s);
function recordDialog(record,awarded=false) {
  openDialog(`<h2 id="dialog-title">${awarded?'挑戰完成！':'過去的甜蜜挑戰'}</h2><p>${escapeHTML(record.theme)} · ${date(record.enteredAt)}</p><p class="field-help">${Date.now()>=record.endsAt?'已截止':'已完成 · 本週尚未截止'} · 截止 ${date(record.endsAt)}</p><div class="studio-dialog-preview"><canvas id="contest-result-cake" role="img" aria-label="參賽蛋糕"></canvas></div><h3>${escapeHTML(record.workName)}</h3><p class="contest-medal ${awarded?'contest-awarded':''}">${MEDALS[record.medal].name}</p>${assessmentHTML(record.assessment,record.reward.coins,record.reward.xp)}<p class="contest-earned">${rewardText(record.reward)}</p><details><summary>參賽材料</summary><ul>${summarizeMaterials(record.document).map(s=>'<li>'+escapeHTML(s)+'</li>').join('')}</ul></details><p class="field-help">獎勵已儲存，重看紀錄不會再次發放。本結果為單人評分標準，沒有其他玩家排名。</p><button class="pixel-button secondary" id="contest-result-close">回到比賽會場</button>`,'A LITTLE SWEET VICTORY');
  renderPreview(q('#contest-result-cake'),record.document);
  q('#contest-result-close').addEventListener('click',closeDialog);
  if(awarded)animateAssessment(q('#dialog-content'));
}
function entryDialog(contest) {
  const works=entryWorks(getState());
  openDialog(`<h2 id="dialog-title">${escapeHTML(contest.name)}</h2><p class="dialog-description">${escapeHTML(contest.description)}</p><p>截止 ${date(contest.endsAt)} · 每場限參加一次。作品可參加不同場次。</p>${works.length?`<label class="field-label" for="contest-work">從作品櫃／圖鑑選擇成品</label><select class="order-work-select" id="contest-work">${works.map(w=>`<option value="${w.id}">${escapeHTML(w.name)}</option>`).join('')}</select><div class="studio-dialog-preview"><canvas id="contest-entry-cake" aria-label="待參賽蛋糕" role="img"></canvas></div><div id="contest-estimate"></div><p id="contest-feedback" role="status"></p><div class="dialog-actions"><button class="pixel-button secondary" id="contest-cancel">再想一下</button><button class="pixel-button" id="contest-submit">確認參賽並領獎</button></div>`:'<p class="contest-empty">還沒有完成的作品。到工坊完成並儲存一份，或在交付時勾選加入圖鑑。</p><a class="pixel-button" id="contest-to-studio" href="#studio">前往蛋糕製作室</a>'}<p class="field-help">評選已完成的作品，不會再次扣除材料或製作 EXP。舊成品也能參賽。</p>`,'SINGLE PLAYER CHALLENGE');
  q('#contest-to-studio')?.addEventListener('click',closeDialog);
  if(!works.length)return;
  const select=q('#contest-work'),button=q('#contest-submit'),feedback=q('#contest-feedback');
  let chosen;
  function refresh() {
    chosen=works.find(w=>w.id===select.value);
    const check=checkConditions(contest,chosen.document);
    renderPreview(q('#contest-entry-cake'),chosen.document);
    q('#contest-estimate').innerHTML=assessmentHTML(assessCake(chosen.document,check.match)).replace('本次獎勵：0 金幣 · 0 EXP','參賽前試算 · 獎勵依下方標準結算');
    button.disabled=!check.ok;
    feedback.textContent=check.ok?'符合條件。確認後立即評選、保存紀錄並發獎，無法重交。':'尚未符合：'+check.checks.filter(c=>!c.passed).map(c=>c.label).join('、');
  }
  select.addEventListener('change',refresh);
  q('#contest-cancel').addEventListener('click',closeDialog);
  button.addEventListener('click',async()=>{
    if(button.disabled)return;
    button.disabled=true;select.disabled=true;
    const result=await transactState(s=>enterContest(s,contest.id,chosen.id,Date.now(),chosen.document));
    if(!button.isConnected)return;
    if(result.ok)recordDialog(result.record,true);
    else{feedback.textContent=result.message;button.disabled=false;select.disabled=false;}
  });
  refresh();
}
export function renderContests(container) {
  const abort=new AbortController();
  let page=0;
  container.innerHTML=`<section class="page contest-page"><div class="page-heading"><div><p class="eyebrow">THE SWEET CHALLENGE</p><h1>蛋糕比賽 ${icon('trophy')}</h1><p>把做好的甜蜜，變成下一個小目標。</p></div><a class="pixel-button secondary" href="#studio">前往製作</a></div><div class="contest-intro"><span class="contest-emblem" aria-hidden="true">${icon('trophy')}</span><div><h2>一份作品，與自己比一比。</h2><p>單人挑戰評分模式，沒有即時玩家或伺服器排行榜。每週一 00:00 更新場次，以本裝置時間為準。</p><p>每場限一次，自動領獎；同一份作品可挑戰不同主題。每項 20 分，總分 100 分。</p></div></div><details class="contest-rules"><summary>查看評分與獎勵標準</summary><p>完整度、豐富度、色彩、精緻度、需求各 20 分。達到指定分數即獲對應獎項；參賽條件必須全部符合。</p><div class="contest-rewards">${Object.entries(MEDALS).map(([id,r])=>`<p><b>${id==='gold'?'90–100':id==='silver'?'80–89':id==='bronze'?'70–79':'0–69'} 分 · ${r.name}</b><span>${rewardText(r)}</span></p>`).join('')}</div><p>金獎糖牌解鎖後可於工坊「特殊裝飾」使用，每枚依原配方消耗 1 份砂糖。重複金獎不會產生重複解鎖。</p></details><div id="contest-list" class="contest-grid"></div><div class="contest-history-heading"><h2>我的參賽手帳</h2><span>每頁 6 場 · 紀錄與領獎憑據永久保留</span></div><div id="contest-history"></div><div id="contest-pages" class="folio-pager"></div></section>`;
  function refresh(state=getState()) {
    const now=Date.now(),contests=currentContests(now);
    q('#contest-list').innerHTML=contests.map(c=>{
      const done=Object.hasOwn(state.competitions.receipts,c.id);
      return `<article class="contest-card" data-contest-type="${c.type}"><span class="contest-ribbon">${done?'挑戰完成':'本週開放'}</span><h2>${c.name}</h2><p>${c.description}</p><p class="contest-deadline">截止 ${date(c.endsAt)}</p><small>最高 900 金幣 ＋ 限定糖牌</small><button class="pixel-button ${done?'secondary':''}" data-contest="${c.id}" ${done?'disabled':''}>${done?'已參賽並領獎':'選擇參賽作品'}</button></article>`;
    }).join('');
    const records=[...state.competitions.history].reverse(),pages=Math.max(1,Math.ceil(records.length/6));
    page=Math.min(page,pages-1);
    q('#contest-history').innerHTML=records.length?`<div class="contest-records">${records.slice(page*6,page*6+6).map(r=>`<button class="contest-record" data-contest-record="${r.contestId}"><canvas role="img" aria-label="歷史參賽蛋糕"></canvas><span><b>${escapeHTML(r.workName)}</b><small>${escapeHTML(r.theme)}</small><strong>${r.assessment.total} 分 · ${MEDALS[r.medal].name}</strong><small>${date(r.enteredAt)} · 已領獎</small></span></button>`).join('')}</div>`:'<p class="contest-empty">手帳還空著。選一場適合你的主題，留下第一份挑戰紀錄吧。</p>';
    records.slice(page*6,page*6+6).forEach((r,i)=>renderPreview(q('#contest-history').querySelectorAll('canvas')[i],r.document));
    q('#contest-pages').innerHTML=pages>1?`<button data-contest-page="-1" ${page===0?'disabled':''}>上一頁</button><span>${page+1} / ${pages}</span><button data-contest-page="1" ${page===pages-1?'disabled':''}>下一頁</button>`:'';
  }
  container.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b || b.disabled)return;
    if(b.dataset.contest){const c=currentContests().find(c=>c.id===b.dataset.contest);if(c)entryDialog(c);else refresh();}
    if(b.dataset.contestRecord){const r=getState().competitions.history.find(r=>r.contestId===b.dataset.contestRecord);if(r)recordDialog(r);}
    if(b.dataset.contestPage){page+=Number(b.dataset.contestPage);refresh();}
  },{signal:abort.signal});
  refresh();
  const unsubscribe=subscribe(refresh),timer=setInterval(()=>refresh(),30000);
  return ()=>{unsubscribe();abort.abort();clearInterval(timer);};
}
