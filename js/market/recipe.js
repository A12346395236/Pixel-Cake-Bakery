import { DECOR_INGREDIENT, INGREDIENTS } from './catalog.js';

// Version 1 is reserved for works saved before the ingredients shop opened.
export function ingredientCost(doc, version = 2) {
  const layers = doc.layers;
  const cost = { flour: 2 * layers, egg: layers, butter: layers, cream: 2 * layers + doc.strokes.length };
  if (version >= 2) {
    cost.milk = layers;
    cost.sugar = layers;
    if (doc.flavor === 'chocolate') cost.chocolate = layers;
  }
  const flavor = doc.flavor === 'chocolate' ? 'cocoa' : doc.flavor;
  cost[flavor] = (cost[flavor] || 0) + layers;
  for (const decoration of doc.decorations) {
    const key = DECOR_INGREDIENT[decoration.type];
    cost[key] = (cost[key] || 0) + 1;
  }
  return cost;
}

export function shortages(inventory, cost) {
  return Object.entries(cost)
    .filter(([key, needed]) => inventory.items[key] < needed)
    .map(([key, needed]) => ({ key, label: INGREDIENTS[key].label, needed, available: inventory.items[key] }));
}

export function consumeIngredients(inventory, cost) {
  const missing = shortages(inventory, cost);
  if (missing.length) return { ok: false, code: 'inventory', message: '材料不足，請先補貨。', missing };
  for (const [key, count] of Object.entries(cost)) inventory.items[key] -= count;
  return { ok: true };
}

export function deliveryCost(work) {
  return work.ingredientsPaid ? {} : ingredientCost(work.document, 1);
}
