import { renderContests } from './pages/contests.js';
import { renderCollection } from './pages/collection.js';
import { renderFurniture } from './pages/furniture.js';
import { ROUTES } from './data/config.js';
import { getState } from './state.js';
import { renderShop } from './pages/shop.js';
import { renderPlaceholder } from './pages/placeholder.js';
import { renderStudio } from './pages/studio.js';
import { renderOrders } from './pages/orders.js';

import { renderMarket } from './pages/market.js';

let cleanup;
export function initRouter() {
  const container = document.querySelector('#page-content');
  const render = (moveFocus = false) => {
    const key = location.hash.slice(1) || 'shop';
    const route = Object.hasOwn(ROUTES, key) ? key : 'shop';
    if (key !== route || !location.hash) history.replaceState(null, '', `#${route}`);
    cleanup?.();
    if (route === 'shop') cleanup = renderShop(container, getState());
    else if (route === 'contests') cleanup = renderContests(container);
    else if (route === 'studio') cleanup = renderStudio(container);
    else if (route === 'orders') cleanup = renderOrders(container);
    else if (route === 'collection') cleanup = renderCollection(container);
    else if (route === 'decor') cleanup = renderFurniture(container);
    else if (route === 'market') cleanup = renderMarket(container);
    else cleanup = renderPlaceholder(container, ROUTES[route]);
    document.querySelectorAll('[data-route]').forEach(link => {
      const active = link.dataset.route === route;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.title = `${ROUTES[route].title} · Pixel Cake Bakery`;
    if (moveFocus) {
      document.querySelector('#main-content').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };
  window.addEventListener('hashchange', () => render(true));
  render();
}
