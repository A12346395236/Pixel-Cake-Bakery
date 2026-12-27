import { DAILY_TASKS, ROUTES } from './data/config.js';
import { closeDialog, openDialog } from './components/dialog.js';

export function initTasks() {
  document.querySelector('#page-content').addEventListener('click', event => {
    const button = event.target.closest('[data-task]');
    if (!button) return;
    const task = DAILY_TASKS.find(item => item.id === button.dataset.task);
    if (!task && button.dataset.task !== 'all') return;
    const tasks = task ? [task] : DAILY_TASKS;
    openDialog(`<h2 id="dialog-title">${task ? task.title : '今日的小目標'}</h2><p class="dialog-description">這是今日任務的內容預覽。製作、訂單與裝潢系統開放後，才會開始記錄進度與發放獎勵。</p><div class="task-detail-list">${tasks.map(item => `<article><h3>${item.subtitle}</h3><p>${item.description}</p><span class="status-chip">等待功能開放 · 0 / 1</span></article>`).join('')}</div><div class="dialog-actions"><button type="button" class="pixel-button secondary" id="task-close">繼續逛小店</button>${task ? `<a class="pixel-button" id="task-go" href="#${task.route}">前往${ROUTES[task.route].title}</a>` : ''}</div>`, 'TODAY’S LITTLE GOALS');
    document.querySelector('#task-close').addEventListener('click', closeDialog);
    document.querySelector('#task-go')?.addEventListener('click', closeDialog);
  });
}
