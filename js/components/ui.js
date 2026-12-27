export const icon = (name) => `<svg aria-hidden="true"><use href="assets/icons.svg#${name}"></use></svg>`;
export const number = (value) => new Intl.NumberFormat('zh-TW').format(value);
let toastTimer;
export function toast(message) {
  const element = document.querySelector('#toast');
  clearTimeout(toastTimer);
  element.textContent = message;
  element.hidden = false;
  toastTimer = setTimeout(() => { element.hidden = true; }, 4500);
}

export function renderPlayer(state) {
  const { player } = state;
  document.querySelector('#player-name').textContent = player.name;
  document.querySelector('#player-level').textContent = `Lv. ${player.level}`;
  document.querySelector('#coin-count').textContent = number(player.coins);
  document.querySelector('#experience-fill').style.width = `${Math.min(100, player.experience / player.nextLevelExperience * 100)}%`;
  document.querySelector('#experience-text').textContent = `${player.experience} / ${player.nextLevelExperience}`;
  const progress = document.querySelector('#experience-progress');
  progress.setAttribute('aria-valuemax', player.nextLevelExperience);
  progress.setAttribute('aria-valuenow', player.experience);
  document.documentElement.dataset.reduceMotion = String(state.settings.reduceMotion);
}
