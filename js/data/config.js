import { createStudio } from '../studio/model.js';
import { createOrders, createInventory, createCustomers } from '../orders/model.js';

export const STORAGE_KEY = 'pixel-cake-bakery:save:v1';
export const SAVE_VERSION = 1;
export const DEFAULT_STATE = {
  version: SAVE_VERSION,
  revision: 0,
  player: { name: '奶油小店長', level: 1, experience: 35, nextLevelExperience: 100, coins: 1280 },
  statistics: { todayRevenue: 0, completedOrders: 0 },
  settings: { reduceMotion: false },
  studio: createStudio(),
  orders: createOrders(),
  inventory: createInventory(),
  customers: createCustomers(),
};

export const ROUTES = {
  shop: { title: '我的店鋪', icon: 'shop' },
  studio: { title: '蛋糕製作室', icon: 'cake', english: 'THE CAKE STUDIO', heading: '下一份甜蜜，從這裡開始。', description: '圍上圍裙，準備把靈感變成蛋糕。未來你將在這裡選擇配方，親手完成屬於小店的招牌甜點。', features: ['配方選擇', '烘焙製作', '奶油與裝飾'] },
  orders: { title: '訂單中心', icon: 'orders', english: 'ORDERS & HAPPY FACES', heading: '每一張訂單，都是一份期待。', description: '客人的甜蜜心願，未來會在這裡送達。接下訂單、完成蛋糕，再把一點幸福送到對方手中。', features: ['顧客委託', '訂單進度', '交付與獎勵'] },
  market: { title: '材料商店', icon: 'basket', english: 'THE LITTLE PANTRY', heading: '把喜歡的食材，裝進提籃。', description: '新鮮草莓、香濃奶油，還有一點點烘焙的魔法。未來可以在這裡補充製作蛋糕所需的材料。', features: ['材料採買', '庫存管理', '季節食材'] },
  collection: { title: '蛋糕圖鑑', icon: 'book', english: 'A BOOK OF SWEET THINGS', heading: '收藏每一次，甜甜的靈感。', description: '這本圖鑑留著許多空白，等待你用蛋糕填滿。未來將記錄已解鎖的配方與每一款招牌作品。', features: ['配方解鎖', '蛋糕收藏', '製作紀錄'] },
  decor: { title: '店鋪裝潢', icon: 'plant', english: 'MAKE YOURSELF AT HOME', heading: '讓小店，長成你喜歡的模樣。', description: '一張木桌、一盆綠植，或是一面草莓粉的牆。未來可以自由挑選裝飾，布置最有溫度的蛋糕店。', features: ['家具配置', '牆面與地板', '風格裝飾'] },
};

// First-phase task previews. Completion and rewards belong to later systems.
export const DAILY_TASKS = [
  { id: 'bake', title: '烤一份甜甜的心意', subtitle: '製作 1 個草莓蛋糕', description: '未來在蛋糕製作室選擇草莓蛋糕配方，完成烘焙後即可推進這項任務。', route: 'studio' },
  { id: 'order', title: '迎接第一位客人', subtitle: '完成 1 筆顧客訂單', description: '未來在訂單中心接受顧客的委託，交付需要的蛋糕，讓第一位客人帶著微笑離開。', route: 'orders' },
  { id: 'decorate', title: '小店也需要一點綠', subtitle: '為店鋪擺放 1 盆植物', description: '未來在店鋪裝潢選擇喜歡的植物，放在小店的一角，為烘焙日常增添一點綠意。', route: 'decor' },
];
