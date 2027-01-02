import { mountBusiness } from '../business/view.js';
import { mountMenu } from '../menu/view.js';
import { mountHomeRooms } from '../decor/scene.js';
import { dayFor } from '../growth/model.js';
import { DAILY_TASKS } from '../data/config.js';
import { bakeryScene, mountBakeryScene } from '../components/bakery-scene.js';
import { icon, number } from '../components/ui.js';
import { mountShopCustomers } from '../orders/connections.js';

export function renderShop(container, state) {
  container.innerHTML = `<section class="page" aria-labelledby="page-title">
    <div class="page-heading"><div><h1 id="page-title">我的小小蛋糕店 <span class="welcome-spark" aria-hidden="true">✦</span></h1><p>奶油香、暖陽，還有剛剛好的甜。美好的一天開始了。</p></div><div class="day-badge">${icon('sun')} DAY 01 <span>晴朗好日子</span></div></div>
    <div class="dashboard-grid"><div class="shop-column">
      <section class="panel"><div class="scene-header"><h2><span aria-hidden="true">⌂</span> 奶油小屋</h2><span class="scene-label"><i></i> 首頁店景預覽</span></div><nav class="home-rooms" aria-label="參觀店鋪區域" hidden></nav>${bakeryScene()}<div class="scene-caption"><span><span class="caption-spark" aria-hidden="true">✧</span> 今天也要，把小小的幸福分享出去。</span><small>YOUR LITTLE HAPPY PLACE</small></div></section>
      <details class="shop-menu panel"><summary>今日供應菜單</summary><div data-counter-menu></div></details>
      <section class="shop-guests-strip" id="shop-guests" aria-label="店內客人"></section>
      <section class="business-panel panel" id="business-dashboard" aria-label="營業日常"></section>
      <div class="stats-grid" aria-label="營業資訊">
        <div class="stat-card"><span class="stat-icon">${icon('basket')}</span><div><p>今日營業收入</p><div class="stat-value"><span id="revenue-count">${number(state.statistics.todayRevenue)}</span><small>金幣</small></div></div></div>
        <div class="stat-card"><span class="stat-icon pink">${icon('orders')}</span><div><p>已完成訂單</p><div class="stat-value"><span id="order-count">${number(state.statistics.completedOrders)}</span><small>筆</small></div></div></div>
        <div class="stat-card"><span class="stat-icon green">${icon('heart')}</span><div><p>今日任務進度</p><div class="stat-value"><span id="daily-count">0</span><small>/ ${DAILY_TASKS.length} 項</small></div></div></div>
      </div>
    </div><aside class="right-column" aria-label="小店記事">
      <section class="task-panel"><div class="section-top"><h2>今日的小目標</h2><span class="small-counter" id="daily-total">0 / ${DAILY_TASKS.length}</span></div><p class="task-description">完成小目標後，點擊領取經驗值。</p><div class="quest-list">${DAILY_TASKS.map(task => `<button type="button" class="quest-button" data-task="${task.id}"><span class="quest-box" aria-hidden="true"></span><span class="quest-copy"><span class="quest-title">${task.title}</span><small>${task.subtitle}</small></span><span class="quest-arrow" aria-hidden="true">›</span></button>`).join('')}</div><button class="text-button task-all" data-task="all">查看今日任務 ${icon('arrow')}</button></section>
      <section class="tip-card"><span class="eyebrow">A LITTLE BAKERY NOTE</span><h3>慢慢來，也很美好。</h3><p>每一家夢想中的蛋糕店，<br>都是從第一份甜點開始的。</p>${icon('plant')}</section>
    </aside></div>
    <section class="journey-card"><span class="journey-cake">${icon('cake')}</span><div class="journey-copy"><h2>準備好，開始你的烘焙日常了嗎？</h2><p>走進蛋糕製作室，先看看下一段甜蜜旅程。</p></div><a class="pixel-button" href="#studio">前往製作室 ${icon('arrow')}</a></section>
  </section>`;
  updateShopStatistics(state);
  const stopBusiness=mountBusiness(container.querySelector('#business-dashboard'));
  const stopMenu=mountMenu(container.querySelector('[data-counter-menu]'));
  const stopRooms = mountHomeRooms(container);
  const stopScene = mountBakeryScene(container);
  const stopGuests = mountShopCustomers(container.querySelector('#shop-guests'));
  return () => { stopBusiness(); stopMenu(); stopRooms(); stopScene(); stopGuests(); };
}

export function updateShopStatistics(state) {
  const revenue = document.querySelector('#revenue-count');
  const orders = document.querySelector('#order-count');
  const daily = document.querySelector('#daily-count');
  if (daily) {
    const day = dayFor(state);
    daily.textContent = day.done.length;
    document.querySelector('#daily-total').textContent = `${day.done.length} / ${DAILY_TASKS.length}`;
    for (const button of document.querySelectorAll('.quest-button')) {
      const done = day.done.includes(button.dataset.task), claimed = day.claimed.includes(button.dataset.task);
      button.querySelector('.quest-box').textContent = done ? '✓' : '';
      button.querySelector('.quest-arrow').textContent = claimed ? '已領' : done ? '領取' : '›';
    }
  }
  if (revenue) revenue.textContent = number(state.statistics.todayRevenue);
  if (orders) orders.textContent = number(state.statistics.completedOrders);
}
