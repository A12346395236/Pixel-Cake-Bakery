let returnFocus;
const dialog = document.querySelector('#game-dialog');

export function openDialog(content, eyebrow = 'BAKERY NOTES') {
  returnFocus = document.activeElement;
  document.querySelector('#dialog-eyebrow').textContent = eyebrow;
  document.querySelector('#dialog-content').replaceChildren();
  document.querySelector('#dialog-content').innerHTML = content;
  dialog.showModal();
}

export function closeDialog() { dialog.close(); }

export function initDialog() {
  dialog.querySelector('.dialog-close').addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog();
  });
  dialog.addEventListener('close', () => { if (returnFocus?.isConnected) returnFocus.focus(); });
}
