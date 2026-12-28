import { CATEGORIES, areasFor, pieceById, starters, tierFor } from './catalog.js';

export const defaultRoom = () => Object.fromEntries(starters.map(p=>[p.category,{id:p.id,x:0,y:0}]));
export const createDecor = () => ({level:1,owned:starters.map(p=>p.id),rooms:{hall:defaultRoom()}});
export function boundPosition(piece,x,y) {
  const limits = CATEGORIES[piece.category];
  const clamp = (value,range) => range && Number.isFinite(value) ? Math.max(range[0],Math.min(range[1],Math.round(value))) : 0;
  if (piece.id==='daylight') return {x:0,y:0};
  return {x:clamp(x,limits.x),y:clamp(y,limits.y)};
}

export function normalizeDecor(input) {
  const decor = createDecor();
  decor.level = tierFor(input?.level).level;
  const owned = new Set(decor.owned);
  for (const id of Array.isArray(input?.owned)?input.owned:[]) if (pieceById(id)) owned.add(id);
  decor.owned = [...owned];
  for (const {area} of areasFor(decor.level)) {
    const room = defaultRoom();
    for (const category of Object.keys(room)) {
      const slot = input?.rooms?.[area]?.[category];
      const piece = pieceById(slot?.id);
      if (piece?.category===category && owned.has(piece.id)) room[category]={id:piece.id,...boundPosition(piece,slot.x,slot.y)};
    }
    decor.rooms[area]=room;
  }
  return decor;
}
