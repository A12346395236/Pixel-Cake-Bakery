import { icon } from '../components/ui.js';

export function renderPlaceholder(container, route) {
  container.innerHTML = `<section class="page" aria-labelledby="page-title"><div class="page-heading"><div><h1 id="page-title">${route.title}</h1><p>留一點期待，給下一段甜蜜旅程。</p></div><div class="day-badge">COMING SOON</div></div><div class="panel placeholder-panel"><div class="placeholder-icon">${icon(route.icon)}</div><div class="eyebrow">${route.english}</div><h2>${route.heading}</h2><p>${route.description}</p><div class="planned-features" aria-label="未來規劃功能">${route.features.map(feature => `<span>${feature}</span>`).join('')}</div><a class="pixel-button secondary" href="#shop">回到我的店鋪 ${icon('arrow')}</a><div class="phase-note">功能預留中 · 本階段先讓小店安穩開張</div></div></section>`;
}
