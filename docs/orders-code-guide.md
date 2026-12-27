# 客人與訂單系統：實際程式碼教學

本階段在原專案新增客人與訂單，保留首頁、DIY、原存檔 key 及共用 gameState。材料商店、圖鑑、裝潢、每日任務獎勵仍留待指定階段。

## 完整操作流程

1. 啟動遊戲後，首次會有三位隨機客人，分別帶來普通、進階、特殊委託。首頁也會顯示店內客人與等待狀態。
2. 進入訂單中心，查看客人、對話、需求、剩餘時間與最高獎勵。普通／進階／特殊的接單等候時間為 3／4／5 分鐘。
3. 接受訂單後，交付時間分別為 8／12／15 分鐘。製作室上方可以展開客人的需求，照原本方式 DIY。
4. 完成蛋糕後，記得按「儲存作品」，再回訂單中心選擇成品。未儲存的草稿不能交付。
5. 交付視窗會先顯示成品、預計評分、逐項符合情況與材料消耗。材料不足時不能交付，也不會扣掉部分庫存。
6. 交付成功後，扣除實際材料、標記作品已使用、保存五星評分及客人反應。此時金幣與經驗值尚未發放。
7. 按「領取獎勵」後，一次更新金幣、經驗值、等級、今日收入、累計完成數與紀錄。關閉視窗或重新整理不會失去尚未領取的評分。
8. 客人離開空出座位後，每 20–40 秒會有一位隨機新客人。最多三位同時在店內，同一位客人不會同時占兩個位置。

「熟客手帳」可查看八位客人的角色圖、個性、喜好、來訪次數與滿意度。「查看材料庫存」可查看現有起始材料。

## 為什麼新增這些模組，而不全部寫進訂單頁？

計時、評分與扣料不能依賴畫面是否開著；獎勵更不能因為重畫卡片而再次發放。因此把資料規則、交易和 UI 分開，使訂單頁只處理互動，純邏輯可以獨立測試。

| 模組 | 責任與主要函式 |
| --- | --- |
| `js/orders/catalog.js` | 八位熟客資料、圖片路徑、喜好、個性、起始滿意度；訂單等級、時限、最高獎勵、16 種起始庫存及裝飾對應材料。`customerById()` 查找角色。 |
| `js/orders/model.js` | `generateOrder()` 依客人喜好和隨機值產生可完成的需求；`createOrders()`／`createInventory()`／`createCustomers()` 提供預設值；`normalizeOrders()`／`normalizeInventory()`／`normalizeCustomers()` 驗證讀回的存檔；`localDate()` 使用本地日期處理今日收入。 |
| `js/orders/grading.js` | `ingredientCost()` 從實際蛋糕計算用料；`shortages()` 列出不足項目；`isDecorationOnCake()` 檢查裝飾位置；`gradeCake()` 回傳逐項需求檢查、分數、星級、獎勵與反應。沒有任何存檔副作用。 |
| `js/orders/actions.js` | 純遊戲規則。`syncOrdersInState()` 進店／到期；`acceptOrderInState()` 接單；`deliverOrderInState()` 驗證作品、扣料、保存評分；`claimOrderInState()` 防重複領獎並更新所有收益；`addExperience()` 升級並保留剩餘經驗；`shouldSyncOrders()` 避免每秒無意義存檔。 |
| `js/orders/store.js` | UI 與遊戲規則之間的入口。`acceptOrder()`、`deliverOrder()`、`claimOrder()`、`syncOrders()` 全都在共用 `transactState()` 內執行。 |
| `js/orders/engine.js` | `startCustomerEngine()` 在整個網站存活期間啟動一個計時器，必要時同步客人與逾時狀態，不依賴是否停留在訂單頁。回到分頁也會重新檢查。 |
| `js/orders/view.js` | 訂單卡、需求、等待狀態、獎勵、歷史、庫存及角色圖片模板。`ordersView()`／`orderCard()` 組畫面；`requirementRows()` 共用需求文字；`updateCountdowns()` 每秒只更新倒數，不寫存檔。 |
| `js/orders/dialogs.js` | `openGuestBook()` 熟客手帳；`openInventory()` 庫存；`openDelivery()` 選擇成品與預估評分；`openOrderResult()` 顯示反應、星級、符合度與領獎。繼續沿用原生共用 dialog。 |
| `js/orders/connections.js` | `mountShopCustomers()` 把真實客人接到原首頁；`mountStudioOrderBrief()` 在原 DIY 上方顯示已接單需求。這兩個連接點避免重製首頁或編輯器。 |
| `js/pages/orders.js` | `renderOrders()` 組裝訂單頁，處理篩選、接受、交付、歷史與共用狀態訂閱；離頁時解除事件、訂閱與倒數計時器。 |
| `css/orders.css` | 專用卡片、角色、視窗、訂單提示及 RWD；原首頁與 DIY CSS 不需改寫。 |
| `tools/build-customer-art.mjs` | 產生八張原創本機像素 SVG 角色。成品已附在 `assets/customers/`，遊戲啟動時不需產生，也不需連外下載。 |
| `tests/orders.test.mjs` | 22 項純資料與規則測試，與原 13 項 DIY 測試一起執行。 |

## 共用 gameState 增加了什麼？

原有 player、statistics、settings、studio 都保留，只增加以下欄位：

```js
gameState = {
  // 原有欄位仍在
  revision: 0,
  customers: {
    mei: { satisfaction: 80, visits: 0 }
    // 其餘七位熟客
  },
  inventory: { items: { flour: 80, egg: 60, /* 其餘材料 */ } },
  orders: {
    initialized: false,
    active: [],       // waiting、accepted、reviewed
    history: [],      // completed、expired，顯示最近 60 筆
    receipts: {},     // orderId → 已領獎憑據，不因歷史裁切刪除
    usedWorkIds: [],  // 已交付作品 ID，避免同一份成品重用
    nextArrivalAt: 0
  }
};
```

`catalog.js` 保存不變的角色名稱、圖片、喜好與個性；gameState 只保存會改變的滿意度與來訪次數，因此不必每次把角色圖片資料寫入 localStorage。

一張訂單保存唯一 id、customerId、type、status、requirements、createdAt、expiresAt、acceptedAt 和 result。result 保存交付作品 ID／名稱、逐項符合結果、分數、星級、反應、用料及待領獎勵。待領獎時另保存蛋糕快照；完成後歷史留下評分與會計資料，避免反覆保存大量筆畫。

## 訂單如何改變狀態？

```mermaid
stateDiagram-v2
  [*] --> waiting: 隨機客人進店
  waiting --> accepted: 接受訂單
  waiting --> expired: 等候到期
  accepted --> expired: 交付到期
  accepted --> reviewed: 交付、扣材料、評分
  reviewed --> completed: 領獎、保存憑據
  completed --> [*]
  expired --> [*]
```

每個動作都先檢查目前狀態；已交付不能再次交付，已完成不能回到製作中。reviewed 不再逾時，因此玩家可稍後領取。

倒數保存的是絕對到期時間，不是每秒把整數減一。顯示時間是 `Math.ceil((expiresAt - Date.now()) / 1000)`；重新整理、切頁、電腦休眠或離線後再回來，仍按真實經過時間計算。逾時檢查在全站 engine 執行，不會因待在 DIY 就停止。

## 三種需求怎麼產生？

| 類型 | 要求 | 五星最高獎勵 |
| --- | --- | --- |
| 普通 | 形狀、口味、奶油顏色 | 180 金幣、45 EXP |
| 進階 | 普通要求，加上 2–3 層、至少 2–4 個水果、指定特殊裝飾 | 340 金幣、85 EXP |
| 特殊 | 複合要求、至少 4–6 個水果、指定裝飾，以及可用裝飾材料清單 | 580 金幣、145 EXP |

口味採用客人喜好；形狀、奶油色、層數、數量等從現有 DIY 能做出的選項隨機選擇。特殊訂單的限定清單一定包含可用水果與必需裝飾，避免產生互相矛盾的任務。限定的是裝飾材料；奶油筆畫不受這個清單限制，介面會說明。

## 五星評分如何計算？

`gradeCake()` 為純函式，預覽與實際交付共用同一套規則：

- 需求權重：形狀 15、口味 20、奶油色 15；若有層數、水果、指定裝飾，各為 15；限定裝飾材料為 20。已符合權重除以全部適用權重，得到需求符合度百分比。
- 裝飾完整度：裝飾需在蛋糕上，尺寸不能超出畫布；中心相距小於 8 單位視為重疊堆放，會降低完整度。沒有裝飾且訂單未要求裝飾的素面蛋糕，完整度為 100%；缺少必需裝飾仍由需求檢查扣分。
- 額外創意：多種裝飾類別、奶油手繪與客人喜愛的裝飾，可合計加 0–5 分。
- 總分：`需求符合度 × 0.8 + 裝飾完整度 × 0.15 + 創意`，四捨五入。
- 90／75／55／30 分以上依序為 5／4／3／2 星，其餘 1 星。特殊訂單使用禁用材料時最多 3 星。
- 金幣與 EXP：`該類最高獎勵 × (0.2 + 星級 × 0.16)`，四捨五入。五星取得全部獎勵。

滿意度在交付時更新為 `round((原滿意度 × 2 + 星級 × 20) / 3)`。等待到期扣 8，接受後逾時扣 12；範圍維持 0–100。

## 庫存如何扣除？

依你選擇的規則，起始材料只補一次，DIY 創作不扣料。`ingredientCost()` 讀取實際成品：

- 每層：麵粉 2、雞蛋 1、奶油脂 1、鮮奶油 2、該口味材料 1。
- 每個裝飾：扣對應材料 1，例如草莓、巧克力、蝴蝶結。草莓口味的用料和草莓裝飾會累加。
- 每筆奶油塗抹：額外鮮奶油 1。

交付先檢查**所有**材料是否足夠，再一次扣除，不會只扣到一半。交付視窗可以展開看到庫存前後值。已交付作品仍能保留在 DIY 作品櫃作為設計，但該 ID 不可再次交付；重新製作並另存新作品時，下一次交付仍需材料。

作品櫃滿了時，可使用原有的兩次確認移除功能騰出空間；訂單紀錄與領獎憑據仍會保留，不會因移除設計而再次發獎。

本階段未增加材料商店、購買或自動補貨。庫存為 0 不會因重新整理而補回。

## 防止重複領獎與保存失敗

原 `updateState()` 繼續供既有設定、DIY 使用。本階段在同一個 state.js 增加 `transactState()`，專門處理重要訂單操作，沒有建立另一份 gameState。

1. 取得同來源的 Web Lock，讓兩個分頁的訂單交易依序執行。
2. 鎖內重新讀取最新存檔，不能使用先前開啟視窗時的舊資料。
3. 在複本執行 action，重新驗證狀態、時間、作品 ID、庫存及領獎憑據。
4. 將完整候選狀態寫入 localStorage。
5. **寫入成功後**才發布 gameState，通知訂閱者；若寫入失敗，原庫存、金幣與狀態全部保留，UI 顯示失敗，可重試。

交付用 `usedWorkIds` 防止同一成品重用；領獎用 `receipts[orderId]` 防止同一訂單重發。憑據與金幣、經驗值、統計、完成紀錄在同一次寫入中提交。歷史顯示最多 60 筆，但憑據不隨歷史裁切，所以舊訂單不會再次領獎。

`revision` 和 storage 事件協助其他分頁取得新的共用狀態；原有同步編輯前也會先採用較新的存檔。這不是多人連線或協同 DIY：建議在一個分頁編輯蛋糕。訂單交易需有 Web Locks 的現代瀏覽器，並透過本機伺服器開啟；無支援時會明確停止交易，不採用可能重複發獎的假安全替代方案。

## 模組之間的資料怎麼傳？

```mermaid
flowchart TD
  A[訂單頁或交付視窗 click / submit] --> B[orders/store.js]
  B --> C[state.js transactState]
  C --> D[orders/actions.js 驗證及變更複本]
  D --> E[grading.js 評分與用料]
  D --> F[storage.js 驗證後一次保存]
  F --> G[同一份 gameState]
  G --> H[subscribe]
  H --> I[頂部金幣經驗值 / 訂單 / 首頁 / DIY 提示]
```

DIY 作品仍由原 `studio.store` 管理。交付只讀取 `gameState.studio.works`，不從 Canvas 螢幕截圖猜配方，也不變更既有蛋糕資料格式。

## 事件監聽與畫面更新

| 事件或機制 | 用途 |
| --- | --- |
| 訂單頁 click 委派 | 接受、交付、評分、歷史、狀態篩選、熟客手帳、庫存。 |
| 交付 select change | 重新顯示蛋糕、評分預估與材料需求。 |
| 交付 form submit | 呼叫交易，成功後顯示客人反應與評分。 |
| 領獎 click | 呼叫一次領獎交易；按鈕忙碌期間停用，狀態與憑據仍會再次檢查。 |
| 全站 setInterval／visibilitychange | 每秒檢查進店及到期；分頁回前景時補做檢查。只有必要時寫存檔。 |
| 訂單頁 setInterval | 只更新 `<time>` 內容與即將逾時的顏色，不每秒重建卡片或寫存檔。 |
| gameState subscribe | 新客人、接單、扣料、評分、領獎後更新相關畫面；頂部玩家資訊沿用原訂閱。 |
| window storage | 其他分頁寫入較新 revision 時同步畫面。 |

`renderOrders()` 離頁時會清除倒數計時器、事件與訂閱。全站客人 engine 不隨頁面重新建立，因此來回切頁不會加倍生成客人。

## 如何保存遊戲進度？

沿用 `pixel-cake-bakery:save:v1`，只增加兼容欄位。舊版缺少 orders、customers、inventory 時補預設值，保留原玩家、設定、DIY 草稿、歷史與作品。接單、交付、領獎、來訪及逾時後都立即保存。

今日收入另存本地日期 revenueDate，跨日歸零；累計完成數不歸零。第一次替舊存檔補日期時保留原本收入數值。存檔仍屬於目前瀏覽器與同一網址來源，沒有雲端或跨裝置同步。

測試結果與操作截圖請見 [客人與訂單驗收紀錄](orders-validation.md)。
