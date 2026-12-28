import { createDocument } from '../studio/model.js';
import { FLAVORS } from '../studio/catalog.js';
import { ingredientCost } from '../market/recipe.js';

export const PRODUCTS = [
  {id:'vanilla-round',name:'香草奶霜小圓蛋糕',flavor:'vanilla',shape:'round',price:180,level:1},
  {id:'berry-heart',name:'草莓心意蛋糕',flavor:'strawberry',shape:'heart',price:200,level:1},
  {id:'cocoa-square',name:'可可方塊蛋糕',flavor:'chocolate',shape:'square',price:210,level:1},
  {id:'matcha-round',name:'抹茶花園蛋糕',flavor:'matcha',shape:'round',price:210,level:1},
  {id:'lemon-heart',name:'檸檬晴日蛋糕',flavor:'lemon',shape:'heart',price:190,level:1},
  {id:'milk-round',name:'牧場鮮乳蛋糕',flavor:'milk',shape:'round',price:200,level:2},
  {id:'mango-square',name:'芒果日光蛋糕',flavor:'mango',shape:'square',price:220,level:2},
  {id:'caramel-round',name:'焦糖午後蛋糕',flavor:'caramel',shape:'round',price:230,level:3},
];
export const productById = id => PRODUCTS.find(p=>p.id===id);
export function productDocument(product) {
  return {...createDocument(),shape:product.shape,flavor:product.flavor,spongeColor:FLAVORS.find(f=>f.id===product.flavor).color};
}
export const productIngredients = product => ingredientCost(productDocument(product));
export const availableProducts = state => PRODUCTS.filter(p=>state.player.level>=p.level);
export function attachMenu(order,state,random=Math.random) {
  const all=availableProducts(state);
  const preferred=all.filter(p=>p.flavor===order.requirements.flavor);
  const choices=preferred.length?preferred:all;
  const p=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
  const extra={normal:0,advanced:160,special:400,festival:520}[order.type];
  order.menu={id:p.id,name:p.name,price:p.price+extra};
  order.requirements.shape=p.shape;
  order.requirements.flavor=p.flavor;
  return order;
}
