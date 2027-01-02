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

店鋪裝潢與升級沿用原店景。請保持 `shopDecor.owned` 與 `shopDecor.rooms` 分離，預覽狀態僅保存在裝潢頁。購買、套用、升級與還原都透過共用交易。訂單生成、顯示和讀檔需採用同一個店鋪等級的接待上限。

已完成首頁、DIY 製作室、作品預覽、作品櫃、八位客人、三類訂單及材料商店。訂單交付／評分／領獎使用 `transactState()`，以同來源 Web Lock 和儲存成功後提交來避免重複交易。商店與製作室共用 inventory.items；購買與成品儲存都使用 transactState()。草稿免費，儲存新作品時扣料並保存 ingredientsPaid；舊版未扣料的成品交付時依舊配方扣料。

成長、16 個成就、收藏圖鑑、每日 EXP 及成長家具均已實作。新增規則請沿用 growth 模組。保留成就領取紀錄、製作紀錄與收藏快照；移除作品櫃項目時仍保留收藏及成就進度。不要裁切或刪除 `orders.receipts` 和 `orders.usedWorkIds` 防重複憑據；訂單頁顯示歷史的容量限制不應影響它們。
整合修正後 updateState()、saveState() 及作品編輯 API 皆需 await。所有寫入沿用同一個交易鎖，儲存失敗不發布未保存的狀態。保持製作室快速操作排程及事件輸入值快照，避免連續修改互相覆蓋。
菜單與工坊以 js/menu/catalog.js 為唯一商品來源，直接交付沿用配方、評分和訂單交易。新訂單保存 menu 價格快照，舊訂單缺少此欄位時沿用原報酬。studio.activeOrderId 綁定正在製作的訂單。保留自由創作、舊作品櫃及原交付路徑，直接交付不占作品櫃容量。
工坊素材分類由 studio/toolbox.js 組裝既有控制，避免重複素材 ID。選取、點擊放置、拖曳及塗抹模式各自處理。視覺回饋放在 studio/feedback.js，遵守減少動態效果且不寫入遊戲資料。
營業日常沿用 business 模組。trackBusiness() 只在成功交易後累計摘要，金幣、庫存及經驗仍使用原欄位。事件由 business.event 保存，優惠價共用 unitPrice()；領獎與交易需重新驗證日期及期限。既有每日三個任務和成就憑據不可刪除。
全站環境修飾集中於 css/atmosphere.css，工坊環境使用 components/atmosphere.js；金幣與升級特效使用 components/economy-effects.js 讀取狀態差額，不能修改交易資料。所有新增動畫遵守遊戲及系統的減少動態設定，短暫節點要清理。
比賽沿用 competitions 與 studio/growth.album 的作品 ID 和 document，不建立第二套蛋糕模型。評分為 scoring/assessment.js 的版本化純函式；保留訂單原五星及報酬，新增成品百分制。enterContest() 透過 transactState() 一次保存參賽快照、獎勵和 receipts；參賽不重扣料、不另算製作 EXP。不可裁切 competitions.history 或 receipts；列表每頁 6 筆。金獎 medalTopper 永久解鎖，使用時仍從共用砂糖庫存扣料。
