import { ROUTES } from './data/config.js';
import { getState } from './state.js';
import { renderShop } from './pages/shop.js';
import { renderPlaceholder } from './pages/placeholder.js';

let cleanup;
export function initRouter() {
  const container = document.querySelector('#page-content');
  const render = (moveFocus = false) => {
    const key = location.hash.slice(1) || 'shop';
    const route = Object.hasOwn(ROUTES, key) ? key : 'shop';
    if (key !== route || !location.hash) history.replaceState(null, '', `#${route}`);
    cleanup?.();
    cleanup = route === 'shop' ? renderShop(container, getState()) : renderPlaceholder(container, ROUTES[route]);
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
