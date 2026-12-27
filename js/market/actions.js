import { INGREDIENTS } from './catalog.js';

export const MAX_QUANTITY = 99;
export function quotePurchase(state, key, quantity) {
  if (!Object.hasOwn(INGREDIENTS, key)) return { ok: false, message: '找不到這項商品。' };
  const product = INGREDIENTS[key];
  if (state.player.level < product.level) return { ok: false, message: `Lv. ${product.level} 解鎖` };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY)
    return { ok: false, message: `請輸入 1 至 ${MAX_QUANTITY} 的整數` };
  if (state.inventory.items[key] + quantity > 999999999) return { ok: false, message: '庫存已達上限' };
  const total = product.price * quantity;
  if (state.player.coins < total) return { ok: false, total, message: '金幣不足' };
  return { ok: true, total };
}

export function buyInState(state, key, quantity) {
  const quote = quotePurchase(state, key, quantity);
  if (!quote.ok) return quote;
  state.player.coins -= quote.total;
  state.inventory.items[key] += quantity;
  return quote;
}
