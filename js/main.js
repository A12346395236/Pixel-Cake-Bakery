import { initEconomyEffects } from './components/economy-effects.js';
import { initBusiness } from './business/view.js';
import { getState, transactState, subscribe } from './state.js';
import { renderPlayer, toast } from './components/ui.js';
import { initDialog } from './components/dialog.js';
import { updateShopStatistics } from './pages/shop.js';
import { initRouter } from './router.js';
import { initSettings } from './settings.js';
import { initTasks } from './tasks.js';
import { startCustomerEngine } from './orders/engine.js';

let previousLevel = getState().player.level;
renderPlayer(getState());
subscribe(state => {
  renderPlayer(state);
  updateShopStatistics(state);
  if (state.player.level > previousLevel) toast(`升到 Lv. ${state.player.level}！到蛋糕圖鑑查看成長與解鎖。`);
  previousLevel = state.player.level;
});
initEconomyEffects();
initDialog();
initRouter();
initSettings();
initTasks();
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  const main = document.querySelector('#main-content');
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: 'start', behavior: 'instant' });
});
const initialSave = await transactState(() => ({ok:true}));
if (!initialSave.ok) toast(initialSave.message);
startCustomerEngine();
initBusiness();
