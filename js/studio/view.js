import { COLORS, FLAVORS, MATERIALS, SHAPES } from './catalog.js';
import { icon } from '../components/ui.js';

const swatches = (field, label) => `<div class="studio-swatches" role="group" aria-label="${label}">${COLORS.map(color => `<button type="button" class="studio-swatch" data-color-field="${field}" data-color="${color}" style="--swatch:${color}" aria-label="${label} ${color}" aria-pressed="false"></button>`).join('')}<label class="studio-custom-color" title="自訂${label}">＋<input type="color" data-custom-color="${field}" aria-label="自訂${label}"></label></div>`;
export function studioView() {
  return `<section class="page studio-page" aria-labelledby="page-title">
    <div class="page-heading"><div><div class="eyebrow studio-eyebrow">THE CAKE STUDIO</div><h1 id="page-title">把靈感，做成蛋糕 <span class="welcome-spark" aria-hidden="true">✦</span></h1><p>一點奶油、一顆草莓，創作只屬於你的甜蜜。</p></div><button type="button" class="pixel-button secondary" data-action="library">${icon('book')} 作品櫃 <span id="studio-work-count">0</span></button></div>
    <div class="studio-grid">
      <aside class="studio-options panel" aria-label="蛋糕基底設定"><div class="studio-panel-heading"><span class="eyebrow">01 / THE BASE</span><h2>先選一個喜歡的模樣</h2></div>
        <fieldset><legend>蛋糕形狀</legend><div class="studio-shapes">${SHAPES.map(shape => `<button type="button" data-shape="${shape.id}" aria-pressed="false"><span aria-hidden="true">${shape.symbol}</span>${shape.label}</button>`).join('')}</div></fieldset>
        <fieldset><legend>蛋糕層數</legend><div class="studio-layers">${[1,2,3].map(n => `<button type="button" data-layers="${n}" aria-pressed="false">${n} 層</button>`).join('')}</div></fieldset>
        <label class="studio-field-label" for="cake-flavor">蛋糕口味</label><select id="cake-flavor">${FLAVORS.map(flavor => `<option value="${flavor.id}">${flavor.label}</option>`).join('')}</select>
        <fieldset><legend>蛋糕胚顏色</legend>${swatches('spongeColor', '蛋糕胚顏色')}</fieldset>
        <fieldset><legend>奶油基底顏色</legend>${swatches('creamColor', '奶油基底顏色')}</fieldset>
        <div class="studio-note">${icon('heart')}<p>換個顏色，就有新的心情。<br>這裡的每一步都可以撤銷。</p></div>
      </aside>
      <div class="studio-center">
        <section class="studio-workbench panel" aria-label="蛋糕製作畫布"><div class="studio-canvas-top"><span><i></i> MY SWEET CANVAS</span><span id="studio-object-count">0 個裝飾</span></div>
          <div class="studio-modes" role="group" aria-label="畫布互動模式"><button type="button" data-mode="select" aria-pressed="false">↖ 選取</button><button type="button" data-mode="click" aria-pressed="true">＋ 點擊放置</button><button type="button" data-mode="drag" aria-pressed="false">↔ 拖曳素材</button><button type="button" data-mode="paint" aria-pressed="false">〰 奶油塗抹</button></div>
          <div class="studio-canvas-wrap"><canvas id="cake-canvas" width="600" height="480" tabindex="0" role="img" aria-label="蛋糕編輯畫布，請選擇素材後點擊蛋糕放置。選取裝飾後可用方向鍵移動，Delete 刪除。"></canvas><span class="studio-canvas-label" aria-hidden="true">A LITTLE MADE-BY-YOU MAGIC</span></div>
          <p class="studio-mode-help" id="studio-mode-help" aria-live="polite"></p>
          <div class="studio-tools"><button type="button" data-action="undo" title="Ctrl / Command + Z">↶ <span>撤銷</span></button><button type="button" data-action="redo" title="Ctrl / Command + Shift + Z">↷ <span>重做</span></button><button type="button" data-action="clear">▧ <span>清空</span></button><span class="studio-tool-divider"></span><button type="button" data-action="preview">${icon('cake')} <span>預覽</span></button><button type="button" class="studio-finish" data-action="finish">完成蛋糕 ${icon('check')}</button></div>
        </section>
        <section class="studio-inspector" aria-label="選取素材編輯工具"><div class="studio-inspector-heading"><h2>素材調整 <span id="selected-material-name">尚未選取</span></h2><button type="button" data-action="delete" class="studio-delete" disabled>刪除素材</button></div><div class="studio-transform-grid"><label>旋轉 <output id="rotation-value">0°</output><input id="material-rotation" data-transform="rotation" type="range" min="-180" max="180" step="5" value="0" disabled></label><label>縮放 <output id="scale-value">100%</output><input id="material-scale" data-transform="scale" type="range" min="40" max="250" step="5" value="100" disabled></label><label>X 位置<input id="material-x" data-position="x" type="number" min="0" max="600" step="1" disabled></label><label>Y 位置<input id="material-y" data-position="y" type="number" min="0" max="480" step="1" disabled></label></div><p>點選裝飾後可直接拖動，或用方向鍵微調；按 Shift 每次移動 10 格。</p></section>
        <div class="recipe-stock" id="draft-shortage" hidden><span></span> <a href="#market">前往商店補貨 →</a></div>
        <div class="studio-save-status" id="studio-save-status" role="status">草稿會在每次完成操作後自動儲存。</div>
      </div>
      <aside class="studio-materials panel" aria-label="裝飾素材"><div class="studio-panel-heading"><span class="eyebrow">02 / LITTLE DETAILS</span><h2>加一點，甜蜜的細節</h2></div><div class="studio-material-groups">${[...new Set(MATERIALS.map(m => m.category))].map(category => `<section><h3>${category}</h3><div class="studio-material-list">${MATERIALS.filter(m => m.category === category).map(m => `<button type="button" data-material="${m.type}" data-label="${m.label}" aria-pressed="false"><canvas width="40" height="40" aria-hidden="true"></canvas><span>${m.label}</span></button>`).join('')}</div></section>`).join('')}</div>
        <section class="studio-brush"><h3>奶油筆刷</h3><label class="studio-brush-color">筆刷顏色 <input type="color" id="brush-color" value="#f5b7c8"></label><label class="studio-brush-size" for="brush-size">筆刷大小 <output id="brush-size-value">16</output></label><input type="range" id="brush-size" min="4" max="48" step="2" value="16"><p>切到「奶油塗抹」，用滑鼠或手指在蛋糕上自由畫畫。</p></section>
      </aside>
    </div><div class="studio-bottom-note"><span aria-hidden="true">✦</span> 草稿可自由編輯。完成並儲存作品時，會依配方扣除庫存。</div>
  </section>`;
}
