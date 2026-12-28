import { getState, isStorageAvailable, updateState } from './state.js';
import { closeDialog, openDialog } from './components/dialog.js';
import { toast } from './components/ui.js';

export function initSettings() {
  document.querySelector('#settings-button').addEventListener('click', () => {
    const state = getState();
    openDialog(`<h2 id="dialog-title">小店設定</h2><p class="dialog-description">取一個喜歡的名字，讓小店更像你。</p><form id="settings-form"><label class="field-label" for="player-name-input">店長名稱</label><input class="name-input" id="player-name-input" name="playerName" maxlength="16" required autocomplete="off" aria-describedby="name-help"><span class="field-help" id="name-help">1–16 個字元，會顯示在上方狀態列。</span><label class="toggle-field"><input type="checkbox" id="reduce-motion" name="reduceMotion"><span><strong>減少動態效果</strong><small>關閉進場與人物浮動動畫，輕鬆逛小店。</small></span></label><p class="storage-note">${isStorageAvailable() ? '進度儲存在此瀏覽器。清除瀏覽資料會移除存檔；不同裝置不會自動同步。' : '此瀏覽器目前無法儲存進度。設定仍可使用，但重新整理後可能不會保留。'}</p><div class="dialog-actions"><button type="button" class="pixel-button secondary" id="cancel-settings">取消</button><button type="submit" class="pixel-button">儲存設定</button></div></form>`, 'MAKE IT YOURS');
    const input = document.querySelector('#player-name-input');
    input.value = state.player.name;
    document.querySelector('#reduce-motion').checked = state.settings.reduceMotion;
    input.focus();
    document.querySelector('#cancel-settings').addEventListener('click', closeDialog);
    input.addEventListener('input', () => input.setCustomValidity(''));
    document.querySelector('#settings-form').addEventListener('submit', async event => {
      event.preventDefault();
      const name = input.value.trim();
      if (!name) { input.setCustomValidity('請輸入店長名稱，不能只有空白。'); input.reportValidity(); return; }
      const reduceMotion = document.querySelector('#reduce-motion').checked;
      const saved = await updateState(draft => { draft.player.name = name; draft.settings.reduceMotion = reduceMotion; });
      closeDialog();
      toast(saved ? '設定已儲存，歡迎回到你的小店。' : '瀏覽器無法儲存，設定尚未變更，請確認儲存空間後重試。');
    });
  });
}
