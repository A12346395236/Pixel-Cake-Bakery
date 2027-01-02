import { FLAVORS, MATERIALS } from '../studio/catalog.js';
import { isUnlocked } from './rules.js';
import { INGREDIENTS } from '../market/catalog.js';

const bakes = s => s.growth.bakes.length;
const album = s => s.growth.album.length;
const orders = s => s.statistics.completedOrders;
const five = s => s.growth.bakes.filter(b => b.review === 5).length;
const strawberry = s => s.growth.bakes.filter(b => b.flavor === 'strawberry').length;
const variety = field => s => new Set(s.growth.bakes.map(b => b[field]).filter(Boolean)).size;
const base = Object.values(INGREDIENTS).filter(item => item.category === 'base');
function badge(id, name, description, target, count, coins, xp) {
  return { id, name, description, target, count, coins, xp };
}
export const BADGES = [
  badge('first-cake','第一個蛋糕','完成第一份蛋糕作品',1,bakes,30,10),
  badge('first-order','初次營業','完成訂單並領取報酬',1,orders,40,15),
  badge('berry','草莓愛好者','製作 10 個草莓口味蛋糕',10,strawberry,120,45),
  badge('five-stars','五星甜點師','獲得 10 次顧客五星評價',10,five,200,80),
  badge('collector','收藏達人','將 20 份不同成品收入圖鑑',20,album,180,60),
  badge('pantry','材料大師','解鎖全部基礎食材',base.length,s=>base.filter(i=>i.level<=s.player.level).length,25,10),
  badge('first-page','圖鑑扉頁','收藏第一份作品',1,album,20,10),
  badge('shelf','甜點書架','收藏 5 份作品',5,album,65,25),
  badge('oven','烤箱日常','完成 5 份蛋糕',5,bakes,45,20),
  badge('baker','熟練店長','完成 25 份蛋糕',25,bakes,150,60),
  badge('shapes','造型練習生','完成 3 種不同造型',3,variety('shape'),50,20),
  badge('flavors','風味筆記','完成 4 種不同口味',4,variety('flavor'),60,25),
  badge('tier','高塔蛋糕','完成 1 份三層蛋糕',1,s=>s.growth.bakes.filter(b=>b.layers===3).length,40,15),
  badge('regular','街坊好評','完成 5 張訂單',5,orders,100,35),
  badge('daily','今日份的努力','領取 3 次每日任務獎勵',3,s=>s.growth.dailyClaims,50,20),
  badge('opening','第一次開店','開始經營像素小店',1,s=>Number(s.business.opened),20,10),
  badge('ten-cakes','十份甜蜜','製作 10 個蛋糕',10,bakes,90,35),
  badge('thousand','千金小店','累積訂單收入 1,000 金幣',1000,s=>s.business.lifetimeIncome,150,50),
  badge('berry-kit','草莓素材收藏家','解鎖草莓口味、草莓果實與草莓奶油',3,s=>Number(FLAVORS.some(f=>f.id==='strawberry')&&isUnlocked(s,'strawberry'))+Number(MATERIALS.some(m=>m.type==='pinkCream')&&isUnlocked(s,'pinkCream'))+Number(s.player.level>=INGREDIENTS.strawberry.level),45,20),
  badge('artisan','甜點職人','玩家達到等級 5',5,s=>s.player.level,160,50),
];
