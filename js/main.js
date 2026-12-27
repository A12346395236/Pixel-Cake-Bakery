import { getState, saveState, subscribe } from './state.js';
import { renderPlayer, toast } from './components/ui.js';
import { initDialog } from './components/dialog.js';
import { updateShopStatistics } from './pages/shop.js';
import { initRouter } from './router.js';
import { initSettings } from './settings.js';
import { initTasks } from './tasks.js';
import { startCustomerEngine } from './orders/engine.js';

renderPlayer(getState());
subscribe(state => { renderPlayer(state); updateShopStatistics(state); });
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
if (!saveState()) toast('瀏覽器無法儲存進度，目前以暫存模式遊玩。');
startCustomerEngine();
