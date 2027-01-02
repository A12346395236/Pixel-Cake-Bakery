import { getState, subscribe, transactState } from '../state.js';
import { EVENTS, BUSINESS_TASKS } from './catalog.js';
import { activeEvent } from './model.js';
import { localDate } from './calendar.js';
import { claimBusinessTask } from './actions.js';
import { INGREDIENTS } from '../market/catalog.js';
import { FLAVORS } from '../studio/catalog.js';
import { escapeHTML } from '../orders/view.js';
import { openDialog } from '../components/dialog.js';
import { toast } from '../components/ui.js';

const q=s=>document.querySelector(s);
const average=d=>d.ratingCount?Math.round(d.ratingTotal/d.ratingCount)+'%':'尚無評價';
function eventText(state) {
  const e=activeEvent(state);
  if(!e)return '今日活動已結束，明天再來看看。';
  const flavor=FLAVORS.find(f=>f.id===e.flavor).label;
  return EVENTS[e.kind].description+(e.kind==='challenge'?' 指定口味為'+flavor+'。':'');
}
export function mountBusiness(root) {
  function render(state) {
    const b=state.business,e=activeEvent(state),d=b.today;
    root.innerHTML=`<div class="business-event"><span class="eyebrow">A DAY AT THE BAKERY</span><h2>${e?EVENTS[e.kind].name:'小店日常'}</h2><p>${eventText(state)}</p>${e?`<time>活動至 ${new Date(e.end).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'})}</time>`:''}</div><div class="business-totals"><span>今日完成 <strong>${d.orders} 筆</strong></span><span>顧客滿意度 <strong>${average(d)}</strong></span><span>今日經驗 <strong>${d.experience} EXP</strong></span></div><div class="dialog-actions"><button type="button" class="pixel-button secondary" data-business-tasks>每日經營任務</button><button type="button" class="pixel-button secondary" data-business-report>營業報表</button></div>`;
  }
  render(getState());
  const stop=subscribe(render),timer=setInterval(()=>render(getState()),30000);
  return ()=>{stop();clearInterval(timer);};
}
export function openBusinessTasks() {
  openDialog('<h2 id="dialog-title">每日經營任務</h2><p class="dialog-description">原有每日小目標繼續有效。以下任務依本地日期更新，每項每天可領取一次。</p><div id="business-task-list"></div><p id="business-task-feedback" role="status"></p>','DAILY BAKERY GOALS');
  const list=q('#business-task-list'),feedback=q('#business-task-feedback');
  function render(state) {
    const b=state.business,d=b.today;
    const tasks=[...BUSINESS_TASKS.map(t=>({...t,count:d[t.key]}))];
    if(activeEvent(state)?.kind==='challenge')tasks.push({id:'challenge',name:'指定蛋糕挑戰',description:'今日製作一個'+FLAVORS.find(f=>f.id===b.event.flavor).label+'蛋糕',count:Number(d.challengeDone),target:1,coins:80,xp:35});
    list.innerHTML=tasks.map(t=>{
      const done=t.count>=t.target,claimed=d.claims.includes(t.id);
      return `<article class="business-task"><div><h3>${t.name}</h3><p>${t.description}</p><small>${Math.min(t.count,t.target)} / ${t.target} · ${t.coins} 金幣 ＋ ${t.xp} EXP</small></div><button class="pixel-button secondary" data-business-claim="${t.id}" data-date="${b.date}" ${done&&!claimed?'':'disabled'}>${claimed?'已領取':done?'領取獎勵':'進行中'}</button></article>`;
    }).join('');
  }
  list.addEventListener('click',async e=>{
    const b=e.target.closest('[data-business-claim]');if(!b||b.disabled)return;
    b.disabled=true;
    const result=await transactState(s=>claimBusinessTask(s,b.dataset.businessClaim,b.dataset.date));
    if(feedback.isConnected)feedback.textContent=result.message;
    if(!result.ok&&list.isConnected)render(getState());
  });
  render(getState());
  const stop=subscribe(s=>{if(list.isConnected)render(s);});
  q('#game-dialog').addEventListener('close',stop,{once:true});
}
export function openBusinessReport(date=null) {
  const b=getState().business,items=[{date:b.date,...b.today},...b.reports.slice().reverse()];
  const chosen=items.find(r=>r.date===date)||items[0];
  openDialog('<h2 id="dialog-title">小店營業報表</h2><label class="field-label" for="business-report-date">選擇日期</label><select id="business-report-date"></select><div id="business-report-content"></div>','BAKERY DAYBOOK');
  const select=q('#business-report-date');
  select.innerHTML=items.filter(r=>r.date).map(r=>`<option value="${r.date}">${r.date}${r.date===b.date?' · 營業中':''}</option>`).join('');
  select.value=chosen.date;
  function render() {
    const r=items.find(i=>i.date===select.value)||chosen;
    q('#business-report-content').innerHTML=`<div class="business-report-grid"><div>完成訂單<strong>${r.orders} 筆</strong></div><div>營業收入<strong>${r.income} 金幣</strong></div><div>平均顧客評價<strong>${average(r)}</strong></div><div>獲得經驗<strong>${r.experience} EXP</strong></div></div><h3>材料消耗</h3><p>${Object.entries(r.materials).map(([key,n])=>INGREDIENTS[key].label+' × '+n).join('、')||'尚無消耗紀錄'}</p><h3>今日最佳蛋糕</h3><p>${r.best?escapeHTML(r.best.name)+' · '+r.best.stars+' 星 · '+r.best.score+' 分':'尚無已結算的蛋糕評價'}</p>`;
  }
  select.addEventListener('change',render);render();
}
export function initBusiness() {
  document.querySelector('#page-content').addEventListener('click',e=>{
    if(e.target.closest('[data-business-tasks]'))openBusinessTasks();
    if(e.target.closest('[data-business-report]'))openBusinessReport();
  });
  let busy=false;
  async function tick() {
    if(busy)return;
    busy=true;
    try {
      let state=getState();
      if(!state.business.date || localDate()>state.business.date){
        const result=await transactState(()=>({ok:true}));
        if(!result.ok){toast(result.message);return;}
        state=getState();
      }
      const last=state.business.reports.at(-1);
      if(last&&last.date!==state.business.seenReport&&!q('#game-dialog').open){
        openBusinessReport(last.date);
        await transactState(s=>{s.business.seenReport=last.date;return {ok:true};});
      }
    } finally {busy=false;}
  }
  tick();
  const timer=setInterval(tick,1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
  return ()=>clearInterval(timer);
}
