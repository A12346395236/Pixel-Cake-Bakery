export const EVENTS = {
  berry:{name:'今日草莓特價',description:'草莓每份八折，補充甜蜜的紅果。'},
  sale:{name:'午茶補貨優惠',description:'所有材料每份九折，金幣向上取整，活動持續兩小時。'},
  guest:{name:'神祕訪客的午後',description:'下一個空位優先迎接神祕客人，收到個人化委託。'},
  challenge:{name:'今日指定蛋糕挑戰',description:'製作一份指定口味蛋糕，可額外領取挑戰報酬。'},
  request:{name:'今天想要一點驚喜',description:'新訂單的客人會加點食用花，並增加最高報酬。'},
};
export const BUSINESS_TASKS = [
  {id:'orders-3',name:'忙碌的小店',description:'今日完成 3 張訂單',key:'orders',target:3,coins:50,xp:25},
  {id:'berries-2',name:'雙份草莓心意',description:'今日製作 2 個草莓蛋糕',key:'strawberry',target:2,coins:35,xp:20},
  {id:'income-100',name:'甜蜜進帳',description:'今日訂單收入達 100 金幣',key:'income',target:100,coins:25,xp:15},
  {id:'unlock-1',name:'學會新的甜蜜',description:'今日解鎖一種口味、素材或成長獎勵',key:'unlocks',target:1,coins:30,xp:20},
];
