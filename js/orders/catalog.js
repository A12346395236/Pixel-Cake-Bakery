export const CUSTOMERS = [
  { id:'mei',name:'小莓',image:'assets/customers/mei.svg',favoriteFlavor:'strawberry',favoriteDecoration:'strawberry',personality:'活潑的花店女孩',greeting:'今天也想帶一點草莓香回家！',satisfaction:80,hair:'#805847',shirt:'#d998ab',accent:'#a6bd8b',style:'bow' },
  { id:'sen',name:'阿森',image:'assets/customers/sen.svg',favoriteFlavor:'matcha',favoriteDecoration:'flower',personality:'慢步調的植物愛好者',greeting:'做蛋糕和種花一樣，慢慢來就很好。',satisfaction:80,hair:'#625c45',shirt:'#8eab8d',accent:'#d8c08b',style:'hat' },
  { id:'coco',name:'可可',image:'assets/customers/coco.svg',favoriteFlavor:'chocolate',favoriteDecoration:'chocoHeart',personality:'認真的咖啡師',greeting:'濃濃可可，配上一杯咖啡正好。',satisfaction:80,hair:'#51423c',shirt:'#a57c63',accent:'#ede1bf',style:'glasses' },
  { id:'milu',name:'米露',image:'assets/customers/milu.svg',favoriteFlavor:'vanilla',favoriteDecoration:'bow',personality:'喜歡留白的插畫家',greeting:'想把今天的好心情，畫成一份甜點。',satisfaction:80,hair:'#b99070',shirt:'#b2a6cc',accent:'#f3d1da',style:'beret' },
  { id:'star',name:'星星',image:'assets/customers/star.svg',favoriteFlavor:'lemon',favoriteDecoration:'star',personality:'充滿好奇的學生',greeting:'希望蛋糕像放學後的陽光一樣閃亮！',satisfaction:80,hair:'#725b48',shirt:'#dfbc76',accent:'#96afbe',style:'cap' },
  { id:'chestnut',name:'阿栗',image:'assets/customers/chestnut.svg',favoriteFlavor:'chocolate',favoriteDecoration:'cherry',personality:'爽朗的單車快遞員',greeting:'騎了一整天，該來一份甜甜的補給了！',satisfaction:80,hair:'#795544',shirt:'#c48471',accent:'#e7c99f',style:'scarf' },
  { id:'luna',name:'露娜',image:'assets/customers/luna.svg',favoriteFlavor:'matcha',favoriteDecoration:'blueberry',personality:'安靜的觀星女孩',greeting:'如果能把星空放上蛋糕，一定很漂亮。',satisfaction:80,hair:'#53516c',shirt:'#8795b4',accent:'#ead1a1',style:'star' },
  { id:'pudding',name:'布丁奶奶',image:'assets/customers/pudding.svg',favoriteFlavor:'vanilla',favoriteDecoration:'cream',personality:'溫柔又愛分享的鄰居',greeting:'想帶一份蛋糕，和老朋友一起喝下午茶。',satisfaction:80,hair:'#b4aca0',shirt:'#a7b8a1',accent:'#d6a2a9',style:'glasses' },
];
export const customerById = id => CUSTOMERS.find(customer => customer.id === id);
export const ORDER_TYPES = {
  normal:{label:'普通訂單',english:'EVERYDAY SWEET',coins:180,experience:45,waiting:180000,duration:480000},
  advanced:{label:'進階訂單',english:'A LITTLE CHALLENGE',coins:340,experience:85,waiting:240000,duration:720000},
  special:{label:'特殊訂單',english:'SOMETHING SPECIAL',coins:580,experience:145,waiting:300000,duration:900000},
};
export const CREAM_COLORS = [{value:'#fff1d4',label:'奶油白'},{value:'#f5b7c8',label:'草莓粉'},{value:'#c6e5d2',label:'薄荷綠'},{value:'#bcb0da',label:'薰衣草紫'}];
export const FRUITS = ['strawberry','cherry','blueberry'];
export const SPECIAL_DECORATIONS = ['bow','flower','candle'];
export const ORDER_CAPACITY = 3;
export const HISTORY_LIMIT = 60;
// One-time starter supplies. The shop remains a later development phase.
export const INGREDIENTS = {
  flour:{label:'麵粉',initial:80},egg:{label:'雞蛋',initial:60},butter:{label:'奶油脂',initial:50},cream:{label:'鮮奶油',initial:100},
  vanilla:{label:'香草',initial:30},strawberry:{label:'草莓',initial:60},cocoa:{label:'可可粉',initial:30},matcha:{label:'抹茶粉',initial:30},lemon:{label:'檸檬',initial:30},
  cherry:{label:'櫻桃',initial:40},blueberry:{label:'藍莓',initial:40},chocolate:{label:'巧克力',initial:40},sugar:{label:'糖果糖粒',initial:40},candle:{label:'蠟燭',initial:20},ribbon:{label:'蝴蝶結',initial:20},flower:{label:'食用花',initial:20},
};
export const DECOR_INGREDIENT = {cream:'cream',pinkCream:'cream',strawberry:'strawberry',cherry:'cherry',blueberry:'blueberry',chocolate:'chocolate',chocoHeart:'chocolate',candy:'sugar',star:'sugar',candle:'candle',bow:'ribbon',flower:'flower'};
