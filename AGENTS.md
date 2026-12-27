# Pixel Cake Bakery 長期開發規則

- 每次只完成使用者指定的開發階段，不提前實作其他系統，不重做已完成的功能。
- 修改前先讀目前 HTML、CSS、JavaScript，優先沿用既有架構與資料結構。
- 保留原有功能、首頁、品牌色、字體、導覽與 RWD；不任意刪除程式，也不做與需求無關的重構。
- 原生 HTML、CSS、模組化 JavaScript；不用 React、Vue、Angular、Tailwind 或 Bootstrap。
- 全部遊戲系統使用 `js/state.js` 的共用 `gameState`，經由 `getState()`、`updateState()` 與 `subscribe()` 讀取、更新、通知畫面，不新增平行的遊戲存檔。
- 重要資料必須經由既有 localStorage 存檔服務保存；沿用 `pixel-cake-bakery:save:v1`。增加欄位需兼容既有玩家資料、同步更新正規化函式；結構不兼容時要提供遷移。
- 區分暫時的 UI 狀態與遊戲資料；草稿、筆畫、裝飾、歷史及作品不可只存在 DOM 或 Canvas 點陣中。
- 按鈕必須有實際行為，不能以假互動代替功能。儲存失敗必須明確提示，不得顯示假成功。
- 每項功能完成後測試；至少執行 `npm test`、相關瀏覽器互動與 RWD 檢查。使用隔離的測試存檔，不更動玩家實際進度。
- 新增功能時以正體中文說明模組拆分原因、主要函式、資料流、事件監聽、畫面更新與進度保存方式。教學應對照實際程式碼。

## 目前階段

已完成首頁、DIY 製作室、作品預覽、作品櫃、八位客人、三類訂單及材料商店。訂單交付／評分／領獎使用 `transactState()`，以同來源 Web Lock 和儲存成功後提交來避免重複交易。商店與製作室共用 inventory.items；購買與成品儲存都使用 transactState()。草稿免費，儲存新作品時扣料並保存 ingredientsPaid；舊版未扣料的成品交付時依舊配方扣料。

圖鑑解鎖、裝潢和每日任務獎勵仍為預留，不因新增訂單而自動實作。不要裁切或刪除 `orders.receipts` 和 `orders.usedWorkIds` 防重複憑據；訂單頁顯示歷史的容量限制不應影響它們。
