import { TIERS, areasFor, lockReason, pieceById } from './catalog.js';
import { boundPosition, defaultRoom } from './model.js';

const fail = message => ({ok:false,message});
export function buyPiece(state,id) {
  const p=pieceById(id);
  if (!p) return fail('找不到這件商品。');
  if (state.shopDecor.owned.includes(id)) return fail('已經擁有這件家具。');
  const locked=lockReason(state,p);
  if (locked) return fail(locked);
  if (state.player.coins<p.price) return fail('金幣不足。');
  state.player.coins-=p.price;
  state.shopDecor.owned.push(id);
  return {ok:true,message:`已購入${p.name}，可以套用到已開放的區域。`};
}
export function applyPiece(state,area,id,x,y) {
  const decor=state.shopDecor,p=pieceById(id);
  if (!areasFor(decor.level).some(t=>t.area===area)) return fail('區域尚未開放。');
  if (!p || !decor.owned.includes(id)) return fail('請先取得這件家具。');
  if (!Number.isFinite(x) || !Number.isFinite(y)) return fail('位置資料無效。');
  decor.rooms[area][p.category]={id,...boundPosition(p,x,y)};
  return {ok:true,message:'配置已儲存。'};
}
export function upgradeShop(state,targetLevel) {
  const next=TIERS.find(t=>t.level===state.shopDecor.level+1);
  if (!next || next.level!==targetLevel) return fail('店鋪等級已更新，請重新確認。');
  if (state.player.coins<next.price) return fail('升級所需金幣不足。');
  state.player.coins-=next.price;
  state.shopDecor.level=next.level;
  state.shopDecor.rooms[next.area]=defaultRoom();
  return {ok:true,message:`店鋪升至 Lv. ${next.level}，${next.label}已開放！`};
}
export function restoreLayout(state) {
  for (const {area} of areasFor(state.shopDecor.level)) state.shopDecor.rooms[area]=defaultRoom();
  state.growth.furniture='';
  return {ok:true,message:'所有區域已還原預設配置，購入的家具仍在庫中。'};
}
