# DIY 製作系統：從事件、資料到 Canvas

這次在原本專案上新增製作室，沿用首頁、路由、dialog、狀態管理與存檔服務。只把 `studio` 路由由預留頁接到 `renderStudio()`，其他遊戲系統保持目前階段。

## 先體驗一次

1. 照原本方式啟動，點「蛋糕製作室」。
2. 左側選圓形／方形／愛心、1–3 層、五種口味與自訂蛋糕胚、奶油顏色。切口味會帶入對應的胚色，之後仍能自訂。
3. 預設「點擊放置」：點選素材，再點蛋糕。改成「拖曳素材」後，可按住素材拖到蛋糕。手機版素材區放在畫布前方，方便拖入，素材列表可左右捲動。
4. 點選已放置的裝飾可拖動；下方可改旋轉、縮放、X／Y。選取模式方便移動，不會誤放新素材。
5. 切到「奶油塗抹」，設定筆刷顏色與粗細後，用滑鼠、筆或手指在蛋糕上畫畫。筆畫會裁切在蛋糕範圍內。
6. 撤銷／重做會還原基底、裝飾與完整筆畫。「清空」移除裝飾及塗抹，保留蛋糕基底，仍可撤銷。
7. 「預覽」檢查成品；「完成蛋糕」輸入名稱，查看材料與日期，再按「儲存作品」。上方作品櫃可以重新載入編輯。

鍵盤：畫布上的選取裝飾可用方向鍵每次移動 1 格，Shift 為 10 格；Delete／Backspace 刪除。製作室支援 Ctrl／Command + Z 撤銷，Ctrl／Command + Shift + Z 或 Ctrl + Y 重做。輸入欄位保留原本的文字編輯快捷鍵。Escape 取消未提交的手勢並回到選取模式；視窗內 Escape 由原生 dialog 處理。

## 為什麼拆成這些模組？

一個製作室同時有資料、畫圖、手勢與介面。若全部放在同一檔案，修正手機觸控時很容易影響存檔或作品資料。這次依責任拆分，讓畫圖不負責存檔，存檔也不依賴畫布。

| 新增檔案 | 為什麼需要／主要函式 |
| --- | --- |
| `js/studio/catalog.js` | 專門管理形狀、口味、顏色、12 種像素素材和容量限制。`materialByType()` 依類型查素材。增加素材不必修改指標事件。 |
| `js/studio/model.js` | 純資料規則，可離開瀏覽器測試。`createDocument()` 建立基底；`createDecoration()` 建立獨立素材；`normalizeDocument()`／`normalizeStudio()` 驗證存檔；`commitDocument()`／`undo()`／`redo()` 管理完整快照；`toStagePoint()` 換算座標；`hitDecoration()` 處理旋轉縮放後的選取；`summarizeMaterials()` 產生材料清單。 |
| `js/studio/store.js` | 製作系統對共用 gameState 的唯一更新入口。`editCake()`、`undoCake()`、`redoCake()` 呼叫原有 `updateState()`；`saveWork()` 保存成品，`loadWork()` 將作品作為一次可撤銷的編輯；`removeWork()` 移除成品；`getFinishedCakes()`／`getFinishedCake()` 提供未來其他系統讀取。 |
| `js/studio/renderer.js` | 只負責畫面。`layerGeometry()` 計算各層；`cakeMask()` 建立裁切形狀；`drawCake()` 依序畫基底、筆畫、素材與選取框；`drawSprite()` 畫獨立像素素材；`createCanvasRenderer()` 處理螢幕密度、重畫與 ResizeObserver；`renderPreview()` 畫無格點、無選取框的成品。 |
| `js/studio/pointer.js` | 專門把滑鼠／筆／觸控事件轉成拖曳、放置或筆畫。`bindStudioPointers()` 回傳取消與清理方法；內部 `startCanvas()`、`startPalette()` 開始手勢，`move()` 更新暫時畫面，`finish()` 結束後只提交一次。 |
| `js/studio/view.js` | `studioView()` 提供製作室初始 HTML。結構和事件分離，調整三欄排版不必改繪圖或存檔。素材與色票由 catalog 自動產生。 |
| `js/studio/works.js` | 成品與作品櫃使用既有共用 dialog。`openCakePreview()` 固定當下作品快照、顯示材料與日期並處理命名儲存；`openWorkLibrary()` 顯示、載入及兩次確認移除作品。作品名稱用 textContent 顯示。 |
| `js/pages/studio.js` | `renderStudio()` 是組裝入口：連接 view、store、renderer、pointer 與 works。內部 `refresh()` 更新控制項與畫面、`persist()` 提交草稿並顯示存檔結果、`setMode()` 切工具模式、`refreshSelection()` 更新選取素材的編輯工具。離開頁面時回傳清理函式，解除訂閱、事件與觀察器。 |
| `css/studio.css` | 所有 DIY 專用樣式與 RWD，使用現有色彩和字體變數；不改寫原本首頁 CSS。桌面三欄、較窄畫面兩欄配素材區、手機改直向排列。 |
| `tests/studio.test.mjs` | 以 Node 內建測試驗證舊存檔相容、座標換算、歷史與作品資料，避免只測畫面長得正確。 |

原有檔案只有必要接點：`index.html` 載入專用 CSS；`router.js` 接 studio；`config.js` 增加預設 studio 資料；`storage.js` 增加其驗證；`state.js` 將原本私有狀態變數明確命名為 gameState，保留原有公開 API；`package.json` 增加測試指令。首頁、素材檔、其他功能頁未重製。

## 一份蛋糕的資料長什麼樣？

```js
gameState.studio = {
  draft: {
    shape: 'round', layers: 1, flavor: 'vanilla',
    spongeColor: '#e7bd85', creamColor: '#fff1d4',
    decorations: [{
      id: '每個物件專屬的 UUID', type: 'strawberry',
      x: 270, y: 285, width: 44, height: 44,
      rotation: 45, scale: 1.5
    }],
    strokes: [{
      id: '筆畫專屬 UUID', color: '#f5b7c8', size: 16,
      points: [{ x: 220, y: 300 }, { x: 230, y: 302 }]
    }]
  },
  past: [], future: [],
  works: [{ id, name, createdAt, document, materials }]
};
```

這是資料結構示意；`id`、`name` 等須在實際程式中帶入值。素材座標代表**中心點**，旋轉是角度，尺寸是固定畫布單位，scale 是倍率；Canvas 或 HTML 元素的位置不是存檔依據。作品保存完整 document 的複本，因此繼續修改草稿不會改壞已儲存成品。

## Canvas 如何運作？

Canvas 是一張由 JavaScript 重畫的點陣畫布，本身不知道「這是草莓」或「這是一筆奶油」。所以先保存 document，再讓 `drawCake()` 將資料畫出來：

1. 清除舊畫面，畫背景與蛋糕盤。
2. 根據 shape、layers、顏色畫立體基底。
3. 呼叫 `clip(cakeMask(doc))`，再用每筆奶油的 color、size、points 畫路徑；超出蛋糕部分不顯示。
4. 逐個套用素材的 translate、rotate、scale，再畫像素圖塊。
5. 編輯時最後畫選取框；預覽與成品不畫選取框和格點。

每次切換形狀、調整素材或 Undo，都從同一份資料完整重畫，因此不是在舊圖片上疊假的效果。

### RWD 與螢幕密度分開處理

遊戲座標固定為 **600 × 480**。Canvas 的 CSS 尺寸會隨版面改變，而點陣解析度由 CSS 寬高乘上 devicePixelRatio（最高採 3）決定。

```js
x = (event.clientX - rect.left) * 600 / rect.width;
y = (event.clientY - rect.top) * 480 / rect.height;
```

`rect` 來自當下的 `getBoundingClientRect()`，因此頁面捲動也會正確計入。這一步不再乘上 DPR，否則觸控會被放大兩次。繪圖時再以 `ctx.setTransform()` 把固定座標映到高密度點陣。畫布外框的 CSS aspect-ratio 固定，Canvas 改點陣解析度不會反過來改變版面尺寸。

## 拖曳與塗抹如何實現？

使用 Pointer Events 讓滑鼠、觸控筆、手機手指走同一套流程，不依賴只有滑鼠常見的 HTML 原生拖放。

- **素材拖入**：素材上的 pointerdown 記住類型並建立跟隨指標的文字提示；`setPointerCapture()` 讓指標離開素材後仍持續收到事件。pointerup 若位於蛋糕範圍內，就用 `createDecoration()` 建立新物件；放到畫布外不變更草稿。
- **點擊放置**：先選素材，畫布 pointerdown 換算座標；若先碰到既有素材就選取移動，否則放入新素材。
- **移動素材**：選取時用反向旋轉換算局部座標做命中測試。開始拖曳時記住手指和素材中心的偏移量，移動時保留偏移，所以素材不會突然跳到指尖中心。
- **奶油塗抹**：pointerdown 建立一筆帶有顏色和粗細的筆畫；pointermove 加入固定畫布座標，可讀取 coalesced events 讓筆畫更連續；pointerup 才提交。
- **中途取消**：pointercancel、視窗失焦、頁面隱藏或使用者按 Escape 取消手勢，暫時畫面丟棄，不留半筆存檔。

塗抹與移動的過程只用暫時複本做即時預覽。這是尚未確認的手勢資料，不是另一份 gameState；放開時才寫進共用狀態。

## Undo／Redo 如何保留真實狀態？

`past`、`draft`、`future` 保存完整蛋糕 document，而不是只記「某按鈕被按過」。完整資料包含每筆奶油的所有座標。

- 新編輯：舊 draft 放入 past，新資料成為 draft，清空 future。
- Undo：目前 draft 放入 future，past 的最後一份取回為 draft。
- Redo：目前 draft 放入 past，future 的最後一份取回為 draft。
- Undo 後再創作：產生新分支，原來的 future 不再重做。

一次拖曳、一筆塗抹或一次滑桿調整各只記錄一次；滑桿 input 即時預覽，change 才提交。歷史最多 20 步，和草稿一起存入 localStorage，所以重新整理後仍能撤銷。快照保存的是可完整還原的向量資料，重畫後應與原畫布一致；瀏覽器測試有比對 Undo／Redo 前後的畫布點陣。

## 資料如何從模組傳到畫面、再保存？

```mermaid
flowchart TD
  A[按鈕 / Pointer Events / change] --> B[pages/studio.js 或 pointer.js]
  B --> C[studio/store.js]
  C --> D[state.js updateState]
  D --> E[storage.js normalizeSave + normalizeStudio]
  E --> F[同一個 gameState]
  F --> G[localStorage]
  F --> H[subscribe 通知]
  H --> I[refresh 控制項 + renderer 重畫]
```

`updateState()` 先取得狀態複本，套用變更、驗證欄位、更新共用 gameState，然後存檔並通知訂閱者。原有頂部資訊也使用相同狀態，不新增第二份玩家資料。拖曳與塗抹每次放開就會存檔，不依賴關閉分頁前才補救。

存檔仍用 `pixel-cake-bakery:save:v1`，版本不變：這次只增加兼容欄位，舊存檔沒有 studio 時補上預設值，原玩家名稱、等級、金幣、統計與設定保留。重要資料只存在同一來源的瀏覽器 localStorage，沒有跨裝置同步。

儲存被封鎖或容量不足時，操作仍在記憶體中有效，但草稿狀態列和作品視窗會明確指出無法寫入；作品儲存按鈕可重試，使用同一 ID 更新，不會因重試產生重複成品。成功才顯示「已儲存」。

## 使用了哪些事件監聽？

| 事件／機制 | 用途 |
| --- | --- |
| root `click` 事件委派 | 形狀、層數、色票、素材、模式、Undo／Redo、Clear、Preview、Finish、作品櫃。 |
| root `input` | 旋轉、縮放、自訂色的即時預覽；筆刷大小文字。 |
| root `change` | 確認滑桿或自訂色的變更、口味選擇、數字位置。 |
| `pointerdown` | 開始放置、選取、拖曳或奶油筆畫。 |
| window `pointermove`／`pointerup` | 即時更新手勢，放開時一次提交。 |
| `pointercancel`、`blur`、`visibilitychange` | 取消中斷手勢，清除拖曳提示。 |
| root `keydown` | 撤銷／重做、方向鍵、刪除、Escape。 |
| 成品 form `submit`、名稱 `input` | 名稱驗證、儲存作品、清除錯誤訊息。 |
| 作品卡 `click` | 載入與兩次確認移除。 |
| `ResizeObserver` 和 window `resize` | 重新計算點陣尺寸並重畫，不修改固定座標。 |
| 原有 `hashchange`、gameState `subscribe` | 路由與跨模組畫面更新，繼續沿用。 |

離開製作室會 abort 綁定的事件、取消狀態訂閱並 disconnect ResizeObserver，來回切頁不會重複放置素材。

## 其他遊戲系統如何使用成品？

未來訂單或圖鑑模組可讀取已完成蛋糕：

```js
import { getFinishedCake, getFinishedCakes } from './studio/store.js';

const works = getFinishedCakes();
const cake = getFinishedCake(works[0]?.id);
// cake: { id, name, createdAt, materials, document }
// document 可交給 renderer.js 重畫，也可檢查 shape / layers / flavor 等條件。
```

取得的是複本；要扣除成品、發放金幣或交付訂單時，未來應在 `updateState()` 中一次驗證並提交，不能直接修改讀取到的複本。這次只提供資料介面，尚未新增交易、訂單交付、圖鑑解鎖或任務獎勵。

## 容量與測試

為維持行動裝置效能，一份蛋糕最多 80 個裝飾、100 筆奶油，每筆最多 600 個取樣點；最近 20 步歷史與最多 12 件作品保存在瀏覽器。達到裝飾、筆畫或作品上限會提示，瀏覽器自身儲存容量不足也會顯示失敗。清除瀏覽資料會移除存檔。

執行 `npm test` 驗證資料模型；完整瀏覽器、觸控模擬與 RWD 驗證結果請見 [DIY 驗收紀錄](diy-validation.md)。
