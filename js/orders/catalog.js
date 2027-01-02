export const CUSTOMERS = [
  { id:'mei',name:'小莓',image:'assets/customers/mei.svg',favoriteFlavor:'strawberry',favoriteDecoration:'strawberry',personality:'活潑的花店女孩',greeting:'今天也想帶一點草莓香回家！',satisfaction:80,hair:'#805847',shirt:'#d998ab',accent:'#a6bd8b',style:'bow' },
  { id:'sen',name:'阿森',image:'assets/customers/sen.svg',favoriteFlavor:'matcha',favoriteDecoration:'flower',personality:'慢步調的植物愛好者',greeting:'做蛋糕和種花一樣，慢慢來就很好。',satisfaction:80,hair:'#625c45',shirt:'#8eab8d',accent:'#d8c08b',style:'hat' },
  { id:'coco',name:'可可',image:'assets/customers/coco.svg',favoriteFlavor:'chocolate',favoriteDecoration:'chocoHeart',personality:'認真的咖啡師',greeting:'濃濃可可，配上一杯咖啡正好。',satisfaction:80,hair:'#51423c',shirt:'#a57c63',accent:'#ede1bf',style:'glasses' },
  { id:'milu',name:'米露',image:'assets/customers/milu.svg',favoriteFlavor:'vanilla',favoriteDecoration:'bow',personality:'喜歡留白的插畫家',greeting:'想把今天的好心情，畫成一份甜點。',satisfaction:80,hair:'#b99070',shirt:'#b2a6cc',accent:'#f3d1da',style:'beret' },
  { id:'star',name:'星星',image:'assets/customers/star.svg',favoriteFlavor:'lemon',favoriteDecoration:'star',personality:'充滿好奇的學生',greeting:'希望蛋糕像放學後的陽光一樣閃亮！',satisfaction:80,hair:'#725b48',shirt:'#dfbc76',accent:'#96afbe',style:'cap' },
  { id:'chestnut',name:'阿栗',image:'assets/customers/chestnut.svg',favoriteFlavor:'chocolate',favoriteDecoration:'cherry',personality:'爽朗的單車快遞員',greeting:'騎了一整天，該來一份甜甜的補給了！',satisfaction:80,hair:'#795544',shirt:'#c48471',accent:'#e7c99f',style:'scarf' },
  { id:'luna',name:'露娜',image:'assets/customers/luna.svg',favoriteFlavor:'matcha',favoriteDecoration:'blueberry',personality:'安靜的觀星女孩',greeting:'如果能把星空放上蛋糕，一定很漂亮。',satisfaction:80,hair:'#53516c',shirt:'#8795b4',accent:'#ead1a1',style:'star' },
  { id:'pudding',name:'布丁奶奶',image:'assets/customers/pudding.svg',favoriteFlavor:'vanilla',favoriteDecoration:'cream',personality:'溫柔又愛分享的鄰居',greeting:'想帶一份蛋糕，和老朋友一起喝下午茶。',satisfaction:80,hair:'#b4aca0',shirt:'#a7b8a1',accent:'#d6a2a9',style:'glasses' },
  { id:'toto',name:'多多',image:'assets/customers/toto.svg',favoriteFlavor:'chocolate',favoriteDecoration:'chocoHeart',personality:'把巧克力當寶藏的小男孩',greeting:'可以幫我放上巧克力愛心嗎？',thankYou:'哇！這份巧克力寶藏我要慢慢吃！',extraDecoration:'chocoHeart',extraRequest:'想要一顆巧克力愛心。',satisfaction:80,hair:'#795344',shirt:'#88a8bd',accent:'#dfba72',style:'cap' },
  { id:'yuki',name:'雪莉',image:'assets/customers/yuki.svg',favoriteFlavor:'vanilla',favoriteDecoration:'flower',personality:'喜歡精緻甜點的上班族',greeting:'忙碌之後，想要一份漂亮的甜點。',thankYou:'細節很細緻，今天的疲勞都消失了。',extraDecoration:'flower',extraRequest:'請點綴一朵小雛菊。',satisfaction:80,hair:'#5a4d59',shirt:'#b3a2b8',accent:'#d7bb91',style:'glasses' },
  { id:'momo',name:'糯米兔',image:'assets/customers/momo.svg',favoriteFlavor:'strawberry',favoriteDecoration:'star',personality:'喜歡可愛糖飾的小兔子',greeting:'啾！想帶一顆星星回森林。',thankYou:'啾啾！這個蛋糕可愛得捨不得吃！',extraDecoration:'star',extraRequest:'請加一顆星星糖。',satisfaction:80,hair:'#b7aa99',shirt:'#b3c6a3',accent:'#e8b3c2',style:'animal' },
  { id:'myst',name:'暮色旅人',image:'assets/customers/myst.svg',favoriteFlavor:'matcha',favoriteDecoration:'bow',personality:'尋找特殊風味的神祕客人',greeting:'旅行途中，聞到了抹茶的香氣。',thankYou:'這份風味值得記在旅途手帳裡。',extraDecoration:'bow',extraRequest:'請繫上一個粉色蝴蝶結。',satisfaction:80,hair:'#55556c',shirt:'#7d8199',accent:'#cfb687',style:'hat' },
  { id:'iris',name:'鳶尾郵差',image:'assets/customers/iris.svg',favoriteFlavor:'milk',favoriteDecoration:'rosette',personality:'喜歡收集明信片的郵差',greeting:'送完今天的信，想帶一份乳香蛋糕回家！',satisfaction:80,hair:'#74546b',shirt:'#a09ac2',accent:'#c49c71',style:'cap' },
];
export const customerById = id => CUSTOMERS.find(customer => customer.id === id);
export const ORDER_TYPES = {
  festival:{label:'慶典訂單',english:'FESTIVAL CAKE',coins:700,experience:165,waiting:300000,duration:1000000},
  normal:{label:'普通訂單',english:'EVERYDAY SWEET',coins:180,experience:45,waiting:180000,duration:480000},
  advanced:{label:'進階訂單',english:'A LITTLE CHALLENGE',coins:340,experience:85,waiting:240000,duration:720000},
  special:{label:'特殊訂單',english:'SOMETHING SPECIAL',coins:580,experience:145,waiting:300000,duration:900000},
};
export const CREAM_COLORS = [{value:'#fff1d4',label:'奶油白'},{value:'#f5b7c8',label:'草莓粉'},{value:'#c6e5d2',label:'薄荷綠'},{value:'#bcb0da',label:'薰衣草紫'}];
export const FRUITS = ['strawberry','cherry','blueberry'];
export const SPECIAL_DECORATIONS = ['bow','flower','candle'];
export const ORDER_CAPACITY = 3;
export const HISTORY_LIMIT = 60;
export { INGREDIENTS, DECOR_INGREDIENT } from '../market/catalog.js';
