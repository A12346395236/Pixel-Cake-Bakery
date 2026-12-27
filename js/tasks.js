import { DAILY_TASKS, ROUTES } from './data/config.js';
import { getState, subscribe, transactState } from './state.js';
import { dayFor } from './growth/model.js';
import { DAILY_XP } from './growth/rules.js';
import { claimDaily } from './growth/actions.js';
import { closeDialog, openDialog } from './components/dialog.js';
import { toast } from './components/ui.js';

export function initTasks() {
  document.querySelector('#page-content').addEventListener('click', event => {
    const trigger = event.target.closest('[data-task]');
    if (!trigger) return;
    const task = DAILY_TASKS.find(item => item.id===trigger.dataset.task);
    const tasks = task ? [task] : DAILY_TASKS;
    openDialog(`<h2 id="dialog-title">${task?.title || '今日的小目標'}</h2><p class="dialog-description">每日依本地日期更新。每項完成後可領 ${DAILY_XP} EXP。</p><div class="task-detail-list" id="daily-list"></div><div class="dialog-actions"><button class="pixel-button secondary" id="task-close">繼續逛小店</button>${task ? `<a class="pixel-button" id="task-go" href="#${task.route}">前往${ROUTES[task.route].title}</a>` : ''}</div>`, 'TODAY’S LITTLE GOALS');
    const list = document.querySelector('#daily-list');
    function render(state) {
      const day = dayFor(state);
      list.innerHTML = tasks.map(item=>{
        const done = day.done.includes(item.id), claimed = day.claimed.includes(item.id);
        return `<article><h3>${item.subtitle}</h3><p>${item.description}</p><button type="button" class="pixel-button secondary" data-daily="${item.id}" data-day="${day.date}" ${done&&!claimed?'':'disabled'}>${claimed?'已領取':done?'領取 '+DAILY_XP+' EXP':'進行中 · 0 / 1'}</button></article>`;
      }).join('');
    }
    render(getState());
    const unsubscribe = subscribe(render);
    document.querySelector('#game-dialog').addEventListener('close',unsubscribe,{once:true});
    list.addEventListener('click',async e=>{
      const button = e.target.closest('[data-daily]');
      if (!button || button.disabled) return;
      button.disabled = true;
      const result = await transactState(state=>claimDaily(state,button.dataset.daily,button.dataset.day));
      toast(result.message);
      if (!result.ok) render(getState());
    });
    document.querySelector('#task-close').addEventListener('click', closeDialog);
    document.querySelector('#task-go')?.addEventListener('click', closeDialog);
  });
}
