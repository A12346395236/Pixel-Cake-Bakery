import { ORDER_CAPACITY } from '../orders/catalog.js';

// min/max are offsets from the original 640 × 360 scene, in scene pixels.
export const CATEGORIES = {
  wall:{label:'牆面'}, floor:{label:'地板'},
  counter:{label:'櫃檯',x:[-90,82],y:[-20,40]},
  seating:{label:'桌椅',x:[-250,4],y:[-36,18]},
  light:{label:'燈飾',x:[-85,400],y:[0,44]},
  plant:{label:'植物',x:[-12,220],y:[-18,54]},
  window:{label:'窗戶',x:[-28,200],y:[-15,20]},
  sign:{label:'店鋪招牌',x:[-130,135],y:[-10,9]},
};
export const TIERS = [
  {level:1, area:'hall', label:'奶油小屋', capacity:ORDER_CAPACITY, specialWeight:1, price:0},
  {level:2, area:'garden', label:'花房茶座', capacity:4, specialWeight:2, price:600},
  {level:3, area:'terrace', label:'星光露臺', capacity:5, specialWeight:3, price:1250},
];
export const tierFor = level => TIERS.find(t=>t.level===level) || TIERS[0];
export const areasFor = level => TIERS.filter(t=>t.level<=level);

export function arrivalPool(level,festivalUnlocked) {
  const types=['normal','normal','advanced','advanced'];
  for (let i=0;i<tierFor(level).specialWeight;i++) types.push('special');
  if (festivalUnlocked) types.push('festival');
  return types;
}

function piece(id,category,name,price,swatch,level=1,badge='') {
  return {id,category,name,price,swatch,level,badge};
}
export const PIECES = [
  piece('cream-wall','wall','奶油木格牆',0,'#e8cdaa'),piece('mint-wall','wall','薄荷細格壁紙',90,'#a5c4ac'),piece('rose-wall','wall','玫瑰印花壁紙',185,'#dd9fb3',2),
  piece('oak-floor','floor','原木地板',0,'#d3ac83'),piece('checker-floor','floor','草莓棋盤磚',110,'#cf9992'),piece('jade-floor','floor','翡翠拼花磚',245,'#89a999',3),
  piece('wood-counter','counter','原木櫃檯',0,'#bb9878'),piece('blush-counter','counter','莓粉收銀台',165,'#d39ba8'),piece('marble-counter','counter','奶霜石紋櫃檯',320,'#b9c0af',2),
  piece('oak-seats','seating','小屋木桌椅',0,'#d4b38d'),piece('sage-seats','seating','鼠尾草茶桌',135,'#94ac92'),piece('velvet-seats','seating','紫絨沙龍桌椅',305,'#af99bc',3),
  piece('daylight','light','自然採光',0,'#efdcaf'),piece('honey-light','light','蜂蜜吊燈',100,'#dcaf61'),piece('star-light','light','星砂吊燈',230,'#b4a1cc',2),
  piece('house-plant','plant','小屋盆栽',0,'#9aad83'),piece('blossom-plant','plant','粉櫻花盆',115,'#d99bac'),piece('berry-plant','plant','甜點師莓果盆',205,'#ba7583',1,'first-cake'),
  piece('wood-window','window','木框晴窗',0,'#b8ccae'),piece('blue-window','window','海鹽藍窗',125,'#91b7c6'),piece('dusk-window','window','暮色彩窗',245,'#aa96b9',2),
  piece('house-sign','sign','奶油小屋木牌',0,'#c9aa88'),piece('berry-sign','sign','草莓烘焙招牌',120,'#d49bad'),piece('gold-sign','sign','金邊明星招牌',350,'#d5b26c',3),
];
const byId = new Map(PIECES.map(p=>[p.id,p]));
export const pieceById = id => byId.get(id);
export const starters = PIECES.filter(p=>p.price===0);
export function lockReason(state,piece) {
  if (state.shopDecor.level<piece.level) return `店鋪 Lv. ${piece.level} 開放`;
  if (piece.badge && !state.growth.claims.includes(piece.badge)) return '領取「第一個蛋糕」成就後開放';
  return '';
}
