# Pixel Cake Bakery

奶油香、暖陽，還有剛剛好的甜。一款以原生 HTML、CSS、JavaScript 建立的像素蛋糕店經營遊戲。

目前版本為 **v0.1：首頁與網站架構**。不使用 React、Vue、Angular、Tailwind、Bootstrap 或其他執行依賴；不需要 npm install。所有素材在本機，無外部 CDN。

## 啟動方式

1. 電腦需先安裝 Node.js（建議 22 或更新版本）。
2. 在此資料夾雙擊 **啟動遊戲.bat**。它會啟動本機伺服器並嘗試開啟預設瀏覽器。
3. 或在此資料夾開啟終端機，輸入 `npm start`。
4. 若瀏覽器未自動開啟，手動前往 `http://localhost:4177`。
5. 保持終端機開啟；按 Ctrl+C 關閉伺服器。

也可使用 VS Code Live Server 或任何靜態網站伺服器。**請勿直接雙擊 index.html**：ES Modules 需要 HTTP 伺服器。若 4177 被其他程式使用，執行 `node tools/server.mjs --port=4178`，再開啟 `http://localhost:4178`。不同網址或連接埠使用不同的 localStorage。

本機伺服器只監聽 127.0.0.1，不開放區域網路存取。手機和平板版面可先用瀏覽器裝置模式檢視；實機使用時，請將這份靜態專案放在自己管理的網站空間。

## 本階段功能與界線

- 頂部玩家頭像、名稱、等級、經驗值、金幣與設定。
- CSS 像素店景：招牌、遮陽棚、窗戶、展示櫃、三款蛋糕、店長、櫃檯、桌椅、植物、小貓。
- 六個導覽入口，支援網址 hash、重新整理與瀏覽器上一頁／下一頁。
- 今日任務清單與任務詳情視窗。
- 設定視窗：修改店長名稱、減少動態效果、自動存檔。
- 桌面、平板、手機 RWD、鍵盤操作、Escape 關閉視窗、焦點管理、系統減少動畫偏好。
- 製作室、訂單、材料商店、圖鑑、裝潢目前皆為**預留頁**。不含製作、購買、交易、任務完成或領獎邏輯。
- DAY 01 是本階段的固定展示標籤；任務是未來功能預覽，不會每日重置。今日收入和訂單初始為 0。

## 資料夾與 HTML

`index.html` 是唯一 HTML 入口，提供固定狀態列、導覽、主內容容器、共用 dialog 與 toast。頁面透過模組切換，不需要複製六份 HTML；後續仍沿用這個專案。

```text
蛋糕製作/
├─ index.html
├─ 啟動遊戲.bat
├─ package.json
├─ README.md
├─ css/
│  ├─ tokens.css
│  ├─ base.css
│  ├─ layout.css
│  ├─ components.css
│  ├─ scene.css
│  └─ responsive.css
├─ js/
│  ├─ main.js
│  ├─ state.js
│  ├─ router.js
│  ├─ settings.js
│  ├─ tasks.js
│  ├─ data/config.js
│  ├─ services/storage.js
│  ├─ components/{ui,dialog,bakery-scene}.js
│  └─ pages/{shop,placeholder}.js
├─ assets/
│  ├─ favicon.svg
│  ├─ icons.svg
│  └─ bakery-pixel.ttf
└─ tools/
   ├─ server.mjs
   └─ make-pixel-font.mjs
```

## CSS 檔案用途

| 檔案 | 用途 |
| --- | --- |
| `tokens.css` | 六種品牌色、語意色、字體、像素陰影等共用變數；英文使用本機像素字體，中文使用系統正體中文字體。 |
| `base.css` | 基本樣式、鍵盤焦點、略過導覽、進場動畫及減少動態效果。 |
| `layout.css` | 狀態列、側欄、主區域、首頁雙欄與頁尾。 |
| `components.css` | 按鈕、狀態資訊、任務、統計卡、預留頁、設定視窗、提示訊息等共用元件。 |
| `scene.css` | 純 CSS 像素店景。固定 640 × 360 座標，由 JavaScript 等比例縮放。 |
| `responsive.css` | 1500、1190、1020、780、520、350px 等版面調整。手機導覽改為三欄兩排。 |

## JavaScript 模組用途

| 模組 | 用途 |
| --- | --- |
| `main.js` | 初始化狀態、畫面、路由、設定、任務，並訂閱狀態更新。 |
| `data/config.js` | 初始資料、版本化存檔 key、六個路由、未來功能文字、三個任務預覽。 |
| `services/storage.js` | 讀寫 localStorage、欄位驗證、異常與損壞存檔回復。 |
| `state.js` | 單一遊戲狀態；透過 `getState()`、`updateState()`、`subscribe()` 管理更新與儲存。 |
| `router.js` | hash 路由、導覽狀態、頁面標題、焦點與前頁清理。未知路由回首頁。 |
| `settings.js` | 店長名稱驗證、動態偏好、設定提交。名稱以 textContent 呈現。 |
| `tasks.js` | 任務清單點擊、詳情、預留功能導向；尚無完成與獎勵邏輯。 |
| `components/ui.js` | 共用圖示模板、數字格式、頂部玩家資料、toast。 |
| `components/dialog.js` | 共用原生 dialog、關閉、點擊遮罩、恢復焦點。瀏覽器原生處理模態焦點限制與 Escape。 |
| `components/bakery-scene.js` | CSS 店景結構與 ResizeObserver 縮放；離開首頁時解除觀察器。 |
| `pages/shop.js` | 首頁、店景、今日統計、任務摘要及前往製作室入口。 |
| `pages/placeholder.js` | 五個共用預留頁；往後逐一改接各功能模組。 |
| `tools/server.mjs` | 開發用本機靜態伺服器與開啟瀏覽器；不屬於瀏覽器遊戲程式。 |
| `tools/make-pixel-font.mjs` | 產生本專案自製的英數 5 × 7 像素字體；已附成品，啟動時不需執行。 |

## 儲存資料

localStorage key：`pixel-cake-bakery:save:v1`。

初始玩家：奶油小店長、Lv. 1、經驗值 35 / 100、1,280 金幣。營業收入與完成訂單皆為 0。這些是遊戲初始展示資料，尚未接上營運系統。

存檔欄位為 `version`、`player`、`statistics`、`settings`。第一次載入會儲存初始值；設定提交會立即儲存。無法存取儲存空間時會提示，介面仍可使用。資料只在目前瀏覽器與相同來源內保存，不會跨裝置同步。

## 後續擴充

1. **製作室**：新增 `js/pages/studio.js`，在 `router.js` 將 studio 路由接到新頁面。將配方資料放入 `js/data/recipes.js`，製作規則放入獨立 service。
2. **材料與訂單**：新增庫存、訂單模組，以 `updateState()` 同步更新材料、金幣、經驗值、統計。先驗證材料或餘額，再一次提交更新。
3. **圖鑑與裝潢**：將解鎖配方與裝飾配置放入存檔；讓 `bakeryScene()` 讀取裝飾配置，保留現有場景座標與共用元件。
4. **任務**：依實際製作、交付、擺設事件計算進度；新增日期與每日重置規則，以及防止重複領獎的狀態。
5. **存檔遷移**：新增欄位時，同步調整 `DEFAULT_STATE`、`normalizeSave()`；變更結構需提供版本遷移，不可直接覆蓋玩家既有資料。
6. **樣式**：沿用 tokens 與共用元件；新系統的專屬樣式另建檔案，不把全部邏輯加入 main.js 或單一 CSS。

所有圖示、像素字體及場景均為此專案的本機素材；無音樂、音效或外部圖片依賴。

## 驗收與預覽

請見 [驗收紀錄.md](驗收紀錄.md)。`docs/` 另附桌面、手機、預留頁及設定視窗截圖；它們是開發預覽，不參與遊戲執行。
