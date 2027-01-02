import { createCompetitions } from '../contests/model.js';
import { createBusiness } from '../business/model.js';
import { createDecor } from '../decor/model.js';
import { createGrowth } from '../growth/model.js';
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
  growth: createGrowth(),
  competitions:createCompetitions(),
  business:createBusiness(),
  shopDecor: createDecor(),
  studio: createStudio(),
  orders: createOrders(),
  inventory: createInventory(),
  customers: createCustomers(),
};

export const ROUTES = {
  contests: {title:'蛋糕比賽',icon:'trophy'},
  shop: { title: '我的店鋪', icon: 'shop' },
  studio: { title: '蛋糕製作室', icon: 'cake', english: 'THE CAKE STUDIO', heading: '下一份甜蜜，從這裡開始。', description: '圍上圍裙，準備把靈感變成蛋糕。未來你將在這裡選擇配方，親手完成屬於小店的招牌甜點。', features: ['配方選擇', '烘焙製作', '奶油與裝飾'] },
  orders: { title: '訂單中心', icon: 'orders', english: 'ORDERS & HAPPY FACES', heading: '每一張訂單，都是一份期待。', description: '客人的甜蜜心願，未來會在這裡送達。接下訂單、完成蛋糕，再把一點幸福送到對方手中。', features: ['顧客委託', '訂單進度', '交付與獎勵'] },
  market: { title: '材料商店', icon: 'basket', english: 'THE LITTLE PANTRY', heading: '把喜歡的食材，裝進提籃。', description: '新鮮草莓、香濃奶油，還有一點點烘焙的魔法。在這裡補充製作蛋糕所需的材料。', features: ['材料採買', '庫存管理', '等級解鎖'] },
  collection: { title: '蛋糕圖鑑', icon: 'book', english: 'A BOOK OF SWEET THINGS', heading: '收藏每一次，甜甜的靈感。', description: '收錄完成的蛋糕，翻閱作品、成就與成長解鎖。', features: ['蛋糕收藏', '成就獎章', '成長與解鎖'] },
  decor: { title: '店鋪裝潢', icon: 'plant', english: 'MAKE YOURSELF AT HOME', heading: '讓小店，長成你喜歡的模樣。', description: '將已解鎖的成長家具擺進店內展示角。', features: ['家具解鎖', '擺放與收起'] },
};

// Actions in the studio, orders and furniture pages advance the local calendar day.
export const DAILY_TASKS = [
  { id: 'bake', title: '烤一份甜甜的心意', subtitle: '製作 1 個草莓蛋糕', description: '在製作室選擇草莓口味，完成並儲存一份蛋糕。', route: 'studio' },
  { id: 'order', title: '迎接第一位客人', subtitle: '完成 1 筆顧客訂單', description: '交付成品並領取一張訂單的報酬。', route: 'orders' },
  { id: 'decorate', title: '小店也需要一點綠', subtitle: '為店鋪擺放 1 盆植物', description: '到店鋪裝潢擺上窗邊蕨盆。', route: 'decor' },
];
