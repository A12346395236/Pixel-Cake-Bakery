# Pixel Cake Bakery

奶油香、暖陽，還有剛剛好的甜。一款以原生 HTML、CSS、JavaScript 建立的像素蛋糕店經營遊戲。

目前版本為 **v0.11，新增實際成品百分制評分、五種單人比賽、限定糖牌與參賽紀錄，沿用全部遊戲系統**。所有素材在本機，無須安裝 npm 套件。

八類裝潢、三個區域、接待上限、存檔資料流與驗收見 [店鋪裝潢與升級教學](docs/decor-code-guide.md)。共用存檔新增 `shopDecor`，分開保存已擁有款式、各區配置及店鋪等級。

DIY 操作、模組拆分、Canvas、拖曳、Undo／Redo 與資料流教學，請見 [DIY 程式碼教學](docs/diy-code-guide.md)。專案後續開發沿用 [AGENTS.md](AGENTS.md) 的規則。

新增階段請見 [客人與訂單程式碼教學](docs/orders-code-guide.md)：包含每個模組與函式、事件、資料流、庫存、五星評分及防重複領獎。

本階段的配方、交易函式、事件和驗收結果請見 [材料商店與庫存教學](docs/market-code-guide.md)。

本階段的操作、經驗規則、收藏資料流與驗收見 [成長、成就與圖鑑教學](docs/growth-code-guide.md)。

最新整合修正、完整流程、測試範圍及非同步儲存 API 說明見 [整合品質報告](docs/quality-report.md)。

最新工坊操作、菜單定價、直接交付交易與模組教學見 [菜單與工坊整合教學](docs/menu-workshop-guide.md)。

工坊分類、操作模式、動畫與驗收請見 [製作工坊 UX 教學](docs/workshop-ux-guide.md)。

新顧客、活動、每日經營任務與報表教學見 [店鋪日常教學](docs/business-guide.md)。

視覺模組、環境動畫、減少動態效果與驗收見 [視覺優化教學](docs/visual-guide.md)。

評分公式、比賽交易、防重複領獎、資料流與驗收請見 [蛋糕評分與比賽教學](docs/scoring-contests-guide.md)。

## 啟動方式

1. 電腦需先安裝 Node.js（建議 22 或更新版本）。
2. 在此資料夾雙擊 **啟動遊戲.bat**。它會啟動本機伺服器並嘗試開啟預設瀏覽器。
3. 或在此資料夾開啟終端機，輸入 `npm start`。
4. 若瀏覽器未自動開啟，手動前往 `http://localhost:4177`。
5. 保持終端機開啟；按 Ctrl+C 關閉伺服器。

也可使用 VS Code Live Server 或任何靜態網站伺服器。**請勿直接雙擊 index.html**：ES Modules 需要 HTTP 伺服器。若 4177 被其他程式使用，執行 `node tools/server.mjs --port=4178`，再開啟 `http://localhost:4178`。不同網址或連接埠使用不同的 localStorage。

本機伺服器只監聽 127.0.0.1，不開放區域網路存取。手機和平板版面可先用瀏覽器裝置模式檢視；實機使用時，請將這份靜態專案放在自己管理的網站空間。

## 本階段功能與界線

- 成品五項百分制評分：外觀、豐富度、色彩、精緻度與指定需求，完成／交付後顯示細節及實際獎勵。
- 每週五場單人比賽，完成作品直接參賽；金、銀、銅及參賽獎，同場限一次，參賽手帳保存作品及獎勵快照。

- 頂部玩家頭像、名稱、等級、經驗值、金幣與設定。
- CSS 像素店景：招牌、遮陽棚、窗戶、展示櫃、三款蛋糕、店長、櫃檯、桌椅、植物、小貓。
- 七個導覽入口，支援網址 hash、重新整理與瀏覽器上一頁／下一頁。
- 今日任務清單與任務詳情視窗。
- 設定視窗：修改店長名稱、減少動態效果、自動存檔。
- 桌面、平板、手機 RWD、鍵盤操作、Escape 關閉視窗、焦點管理、系統減少動畫偏好。
- 蛋糕 DIY 製作室：三種形狀、1–3 層、八種口味、蛋糕胚與奶油自訂色、20 種裝飾（含比賽金獎糖牌）、拖曳／點擊放置、滑鼠與觸控奶油塗抹。
- 素材可移動、旋轉、縮放、刪除；完整撤銷／重做、清空、預覽、成品命名、材料與製作日期、儲存作品、作品櫃載入編輯。
- 草稿、完整筆畫、最近 20 步歷史與作品透過同一個 gameState 自動儲存；舊玩家存檔會保留。
- 八位原有像素客人及一位等級解鎖客人、隨機進店、滿意度、熟客手帳；普通／進階／特殊／慶典訂單、接受與倒數、成品交付、五星評分及客人反應。
- 完整領獎流程，更新金幣、EXP、等級、今日收入與訂單紀錄；新成品儲存時扣料，舊版成品交付時依舊配方扣料，防止同一作品或訂單重複使用。
- 首頁顯示店內客人，DIY 顯示已接單需求。訂單交易使用 Web Locks 與儲存成功後提交，需新版瀏覽器及本機 HTTP 來源。
- 材料商店提供四類商品，可選數量購買；成品缺料時可保留草稿並前往補貨。圖鑑支援收藏與篩選，裝潢頁可擺放成長家具。
- 每日任務依本地日期更新。玩家可透過製作、訂單與每日任務取得 EXP，並在圖鑑查看 16 枚成就和成長解鎖。

## 資料夾與 HTML

`index.html` 是唯一 HTML 入口，提供固定狀態列、導覽、主內容容器、共用 dialog 與 toast。頁面透過模組切換，不需要複製六份 HTML；後續仍沿用這個專案。

```text
Pixel Cake Bakery/
├─ index.html
├─ 啟動遊戲.bat
├─ package.json
├─ README.md
├─ AGENTS.md
├─ css/
│  ├─ tokens.css
│  ├─ base.css
│  ├─ layout.css
│  ├─ components.css
│  ├─ scene.css
│  ├─ responsive.css
│  ├─ studio.css
│  └─ orders.css
├─ js/
│  ├─ main.js
│  ├─ state.js
│  ├─ router.js
│  ├─ settings.js
│  ├─ tasks.js
│  ├─ data/config.js
│  ├─ services/storage.js
│  ├─ components/{ui,dialog,bakery-scene}.js
│  ├─ pages/{shop,placeholder,studio,orders}.js
│  ├─ studio/{catalog,model,store,renderer,pointer,view,works}.js
│  └─ orders/{catalog,model,grading,actions,store,engine,view,dialogs,connections}.js
├─ tests/{studio,orders}.test.mjs
├─ docs/diy-code-guide.md
├─ assets/
│  ├─ favicon.svg
│  ├─ icons.svg
│  ├─ customers/（8 張像素角色 SVG）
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
| `responsive.css` | 1500、1190、1020、780、520、350px 等版面調整。手機導覽採三欄排列。 |
| `studio.css` | DIY 三欄編輯器、Canvas、素材、成品／作品櫃及該功能的 RWD。 |
| `market.css` | 商店棚架、貨架、商品卡片、數量控制、缺料提示與窄螢幕排列。 |
| `orders.css` | 客人、訂單卡、交付／評分／庫存視窗、歷史、首頁客人列及 DIY 訂單提示。 |

## JavaScript 模組用途

| 模組 | 用途 |
| --- | --- |
| `main.js` | 初始化狀態、畫面、路由、設定、任務，並訂閱狀態更新。 |
| `data/config.js` | 初始資料、版本化存檔 key、六個路由與三個每日任務。 |
| `services/storage.js` | 讀寫 localStorage、欄位驗證、異常與損壞存檔回復。 |
| `state.js` | 單一遊戲狀態；透過 `getState()`、`updateState()`、`subscribe()` 管理更新，訂單使用 `transactState()` 先保存成功再提交。 |
| `router.js` | hash 路由、導覽狀態、頁面標題、焦點與前頁清理。未知路由回首頁。 |
| `settings.js` | 店長名稱驗證、動態偏好、設定提交。名稱以 textContent 呈現。 |
| `tasks.js` | 每日任務詳情、即時進度及 EXP 領取。 |
| `components/ui.js` | 共用圖示模板、數字格式、頂部玩家資料、toast。 |
| `components/dialog.js` | 共用原生 dialog、關閉、點擊遮罩、恢復焦點。瀏覽器原生處理模態焦點限制與 Escape。 |
| `components/bakery-scene.js` | CSS 店景結構與 ResizeObserver 縮放；離開首頁時解除觀察器。 |
| `pages/shop.js` | 首頁、店景、今日統計、任務摘要及前往製作室入口。 |
| `pages/placeholder.js` | 共用預留頁模板。 |
| `pages/studio.js` | 組裝 DIY 介面、控制事件、訂閱共用狀態、更新畫面與離頁清理。 |
| `studio/catalog.js` | 形狀、口味、顏色、像素素材與容量設定。 |
| `studio/model.js` | 蛋糕資料、素材物件、驗證、座標、命中測試、歷史與材料摘要。 |
| `studio/store.js` | 經共用 gameState 編輯草稿、管理作品，提供其他系統讀取成品的 API。 |
| `studio/renderer.js` | Canvas 基底、奶油、裝飾、選取框、DPR 與預覽繪製。 |
| `studio/pointer.js` | 滑鼠、筆、觸控的拖曳／放置／塗抹，以及手勢取消。 |
| `studio/view.js` | DIY 介面的初始 HTML 模板。 |
| `studio/works.js` | 預覽、完成命名、材料／日期、保存、作品櫃載入與確認移除。 |
| `pages/orders.js` | 訂單中心的組裝、事件、篩選與倒數；離開頁面清理訂閱及計時器。 |
| `market/catalog.js`、`market/actions.js`、`market/recipe.js` | 商品主檔、採買驗證與配方扣料。 |
| `pages/market.js` | 商店畫面、分類切換、數量輸入、購買及訂閱。 |
| `orders/catalog.js` | 客人、時限、獎勵、庫存與裝飾對應材料。 |
| `orders/model.js` | 產生訂單、預設資料、存檔驗證、本地日期。 |
| `orders/grading.js` | 實際成品評分、裝飾完整度、創意與材料成本。 |
| `orders/actions.js` | 客人進店、到期、接單、交付、領獎與升級規則。 |
| `orders/store.js` | 將訂單操作交給共用 gameState 的交易入口。 |
| `orders/engine.js` | 全站唯一的客人／逾時計時器。 |
| `orders/view.js` | 訂單卡、需求、角色、歷史及庫存模板；倒數文字更新。 |
| `orders/dialogs.js` | 熟客手帳、庫存、交付、評分及領獎視窗。 |
| `orders/connections.js` | 連接原首頁等待客人與原 DIY 訂單提示。 |
| `tools/server.mjs` | 開發用本機靜態伺服器與開啟瀏覽器；不屬於瀏覽器遊戲程式。 |
| `tools/make-pixel-font.mjs` | 產生本專案自製的英數 5 × 7 像素字體；已附成品，啟動時不需執行。 |

## 儲存資料

localStorage key：`pixel-cake-bakery:save:v1`。

初始玩家：奶油小店長、Lv. 1、經驗值 35 / 100、1,280 金幣。營業收入與完成訂單皆為 0。這些是新存檔的初始值，完成訂單領獎後會更新玩家與營業資料。

存檔欄位為 `version`、`revision`、`player`、`statistics`、`settings`、`studio`、`orders`、`inventory`、`customers`、`growth`。studio 包含 draft、past、future、works。第一次載入會儲存初始值；設定、DIY 與訂單操作都會儲存。舊存檔只補缺少的兼容欄位，不重設玩家或 DIY。材料只給一次，庫存為零不會重整補回。無法存取儲存空間時會提示；訂單交易會取消且不發獎、不扣料。資料只在目前瀏覽器與相同來源內保存，不會跨裝置同步。

## 後續擴充

1. **製作室**：目前已完成。未來新增素材沿用 `studio/catalog.js`；配方或製作規則另設資料及 service 模組，不重建製作室。成品由 `getFinishedCake(id)` 或 `getFinishedCakes()` 取得。
2. **材料與訂單**：已支援商品採買、成品扣料與舊版成品交付。後續新交易應沿用 `transactState()`，先驗證餘額，再一次更新材料、金幣及記錄，不另建平行狀態。
3. **圖鑑與裝潢**沿用成品快照、規則清單與現有店景展示位置。
4. **任務**以製作、訂單、擺設的成功交易推進，依當日領獎紀錄發放經驗。
5. **存檔遷移**：新增欄位時，同步調整 `DEFAULT_STATE`、`normalizeSave()`；變更結構需提供版本遷移，不可直接覆蓋玩家既有資料。
6. **樣式**：沿用 tokens 與共用元件；新系統的專屬樣式另建檔案，不把全部邏輯加入 main.js 或單一 CSS。

所有圖示、像素字體及場景均為此專案的本機素材；無音樂、音效或外部圖片依賴。

## 驗收與預覽

首頁階段請見 [驗收紀錄.md](驗收紀錄.md)，DIY 請見 [DIY 驗收紀錄](docs/diy-validation.md)，訂單請見 [客人與訂單驗收紀錄](docs/orders-validation.md)。執行 `npm test` 可測試資料模型。`docs/` 附各階段預覽圖，不參與遊戲執行；全部示範圖使用隔離測試資料，不會放入玩家實際存檔。
