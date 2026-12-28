import { STAGE, LIMITS, SHAPES, FLAVORS, materialByType } from './catalog.js';

export const clone = value => structuredClone(value);
export const uid = () => crypto.randomUUID();
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const isColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const finite = (value, fallback, min, max) => Number.isFinite(value) ? clamp(value, min, max) : fallback;
const validId = value => typeof value === 'string' && /^[a-z0-9-]{1,80}$/i.test(value);

export function createDocument() {
  return { shape: 'round', layers: 1, flavor: 'vanilla', spongeColor: '#e7bd85', creamColor: '#fff1d4', decorations: [], strokes: [] };
}
export function createStudio() { return { draft: createDocument(), past: [], future: [], works: [], activeOrderId: null }; }

/** Shared validation for drafts, history and saved works. Never trust localStorage. */
export function normalizeDocument(input) {
  const doc = createDocument();
  if (!input || typeof input !== 'object') return doc;
  if (SHAPES.some(shape => shape.id === input.shape)) doc.shape = input.shape;
  if ([1, 2, 3].includes(input.layers)) doc.layers = input.layers;
  if (FLAVORS.some(flavor => flavor.id === input.flavor)) doc.flavor = input.flavor;
  for (const key of ['spongeColor', 'creamColor']) if (isColor(input[key])) doc[key] = input[key];
  const ids = new Set();
  if (Array.isArray(input.decorations)) doc.decorations = input.decorations.slice(0, LIMITS.decorations).flatMap(item => {
    if (!item || !materialByType(item.type) || !validId(item.id) || ids.has(item.id)) return [];
    ids.add(item.id);
    return [{ id: item.id, type: item.type, x: finite(item.x, 300, 0, STAGE.width), y: finite(item.y, 250, 0, STAGE.height), width: finite(item.width, 44, 8, 100), height: finite(item.height, 44, 8, 100), rotation: finite(item.rotation, 0, -180, 180), scale: finite(item.scale, 1, .4, 2.5) }];
  });
  if (Array.isArray(input.strokes)) doc.strokes = input.strokes.slice(0, LIMITS.strokes).flatMap(stroke => {
    if (!stroke || !validId(stroke.id) || ids.has(stroke.id) || !isColor(stroke.color) || !Array.isArray(stroke.points)) return [];
    ids.add(stroke.id);
    const points = stroke.points.slice(0, LIMITS.points).filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y)).map(p => ({ x: finite(p.x, 0, 0, STAGE.width), y: finite(p.y, 0, 0, STAGE.height) }));
    return points.length ? [{ id: stroke.id, color: stroke.color, size: finite(stroke.size, 16, 4, 48), points }] : [];
  });
  return doc;
}

export function normalizeStudio(input) {
  const studio = createStudio();
  if (!input || typeof input !== 'object') return studio;
  studio.draft = normalizeDocument(input.draft);
  studio.activeOrderId=validId(input.activeOrderId)?input.activeOrderId:null;
  for (const key of ['past', 'future']) if (Array.isArray(input[key])) studio[key] = input[key].slice(-LIMITS.history).map(normalizeDocument);
  const ids = new Set();
  if (Array.isArray(input.works)) studio.works = input.works.slice(0, LIMITS.works).flatMap(work => {
    if (!work || !validId(work.id) || ids.has(work.id) || typeof work.createdAt !== 'string' || !Number.isFinite(Date.parse(work.createdAt))) return [];
    ids.add(work.id);
    const document = normalizeDocument(work.document);
    return [{ id: work.id, name: typeof work.name === 'string' && work.name.trim() ? work.name.trim().slice(0, 30) : '我的手作蛋糕', createdAt: work.createdAt, ingredientsPaid: work.ingredientsPaid === true, document, materials: summarizeMaterials(document) }];
  });
  return studio;
}

/** One completed gesture = one snapshot, including all cream stroke points. */
export function commitDocument(studio, next) {
  const normalized = normalizeDocument(next);
  if (JSON.stringify(studio.draft) === JSON.stringify(normalized)) return false;
  studio.past.push(clone(studio.draft));
  studio.past = studio.past.slice(-LIMITS.history);
  studio.draft = normalized;
  studio.future = [];
  return true;
}
export function undo(studio) {
  if (!studio.past.length) return false;
  studio.future.push(clone(studio.draft));
  studio.draft = studio.past.pop();
  return true;
}
export function redo(studio) {
  if (!studio.future.length) return false;
  studio.past.push(clone(studio.draft));
  studio.draft = studio.future.pop();
  return true;
}
export function createDecoration(type, point) {
  if (!materialByType(type)) throw new Error('Unknown material');
  return { id: uid(), type, x: clamp(point.x, 0, STAGE.width), y: clamp(point.y, 0, STAGE.height), width: 44, height: 44, rotation: 0, scale: 1 };
}

/** Convert CSS pixels to stable game coordinates; DPR belongs only to rendering. */
export function toStagePoint(clientX, clientY, rect) {
  return { x: Math.round((clientX - rect.left) * STAGE.width / rect.width * 10) / 10, y: Math.round((clientY - rect.top) * STAGE.height / rect.height * 10) / 10 };
}

export function hitDecoration(doc, point) {
  return [...doc.decorations].reverse().find(item => {
    const angle = -item.rotation * Math.PI / 180;
    const dx = point.x - item.x, dy = point.y - item.y;
    const x = dx * Math.cos(angle) - dy * Math.sin(angle), y = dx * Math.sin(angle) + dy * Math.cos(angle);
    return Math.abs(x) <= item.width * item.scale / 2 && Math.abs(y) <= item.height * item.scale / 2;
  });
}
export function summarizeMaterials(doc) {
  const flavor = FLAVORS.find(item => item.id === doc.flavor)?.label || '香草原味';
  const result = [`${flavor}蛋糕胚 × ${doc.layers}`, `蛋糕胚色 ${doc.spongeColor}`, `奶油 ${doc.creamColor}`];
  const counts = new Map();
  doc.decorations.forEach(item => counts.set(item.type, (counts.get(item.type) || 0) + 1));
  counts.forEach((count, type) => result.push(`${materialByType(type).label} × ${count}`));
  const colors = new Set(doc.strokes.map(stroke => stroke.color));
  if (doc.strokes.length) result.push(`手繪奶油 ${doc.strokes.length} 筆（${[...colors].join('、')}）`);
  return result;
}
