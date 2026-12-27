import { STAGE, materialByType } from './catalog.js';

const mix = (hex, amount) => '#' + [1, 3, 5].map(offset => Math.round(parseInt(hex.slice(offset, offset + 2), 16) * (1 - amount) + 255 * amount).toString(16).padStart(2, '0')).join('');
export function layerGeometry(doc) {
  return Array.from({ length: doc.layers }, (_, index) => ({ x: 300, y: 300 - index * 70, width: 306 - index * 62, height: 112 - index * 18, depth: 62 }));
}
function surface(shape, geometry, offset = 0) {
  const { x, y, width, height } = geometry;
  let points;
  if (shape === 'heart') points = [[-.48,-.15],[-.48,-.32],[-.30,-.48],[-.12,-.48],[0,-.29],[.12,-.48],[.30,-.48],[.48,-.32],[.48,-.15],[.34,.12],[0,.5],[-.34,.12]];
  else if (shape === 'square') points = [[-.46,-.5],[.46,-.5],[.5,-.4],[.5,.4],[.46,.5],[-.46,.5],[-.5,.4],[-.5,-.4]];
  else points = Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * Math.PI * 2) / 2, Math.sin(i / 28 * Math.PI * 2) / 2]);
  const path = new Path2D();
  points.forEach(([px, py], index) => {
    const target = [Math.round((x + px * width) / 2) * 2, Math.round((y + py * height + offset) / 2) * 2];
    if (!index) path.moveTo(...target); else path.lineTo(...target);
  });
  path.closePath();
  return path;
}
export function cakeMask(doc) {
  const path = new Path2D();
  layerGeometry(doc).forEach(layer => { for (let z = 0; z <= layer.depth; z += 2) path.addPath(surface(doc.shape, layer, z)); });
  return path;
}
export const isOnCake = (ctx, doc, point) => ctx.isPointInPath(cakeMask(doc), point.x, point.y);

export function drawSprite(ctx, type, width = 44, height = 44) {
  const material = materialByType(type);
  if (!material) return;
  material.pixels.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (!material.palette[pixel]) return;
    ctx.fillStyle = material.palette[pixel];
    ctx.fillRect(-width / 2 + x * width / 8, -height / 2 + y * height / 8, width / 8 + .2, height / 8 + .2);
  }));
}

export function drawCake(ctx, doc, { selectedId = null, editing = false } = {}) {
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  ctx.fillStyle = '#fffaf1'; ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  if (editing) {
    ctx.fillStyle = '#e9d9c345';
    for (let x = 12; x < STAGE.width; x += 20) for (let y = 12; y < STAGE.height; y += 20) ctx.fillRect(x, y, 2, 2);
  }
  // Pixel-edged plate and its shadow.
  ctx.fillStyle = '#e9d4b6'; ctx.fillRect(126, 372, 348, 22); ctx.fillRect(144, 394, 312, 10);
  ctx.fillStyle = '#d6bfa1'; ctx.fillRect(126, 368, 348, 20); ctx.fillRect(144, 388, 312, 10);
  ctx.fillStyle = '#fffef5'; ctx.fillRect(120, 356, 360, 20); ctx.fillRect(138, 346, 324, 40); ctx.fillRect(156, 386, 288, 6);
  ctx.strokeStyle = '#c7a887'; ctx.lineWidth = 3;
  layerGeometry(doc).forEach(layer => {
    ctx.fillStyle = '#bc9877'; ctx.fill(surface(doc.shape, layer, layer.depth + 3));
    for (let z = layer.depth; z >= 0; z -= 2) {
      ctx.fillStyle = z > 51 ? mix(doc.spongeColor, .02) : z > 32 ? mix(doc.spongeColor, .14) : z > 23 ? mix(doc.creamColor, .25) : z > 9 ? doc.spongeColor : doc.creamColor;
      ctx.fill(surface(doc.shape, layer, z));
    }
    ctx.strokeStyle = mix(doc.spongeColor, .1); ctx.stroke(surface(doc.shape, layer));
    ctx.fillStyle = mix(doc.creamColor, .2);
    ctx.fill(surface(doc.shape, { ...layer, width: layer.width - 18, height: layer.height - 10 }, -2));
  });
  ctx.save();
  ctx.clip(cakeMask(doc));
  doc.strokes.forEach(stroke => {
    ctx.strokeStyle = stroke.color; ctx.fillStyle = stroke.color; ctx.lineWidth = stroke.size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const [first, ...rest] = stroke.points;
    if (!first) return;
    ctx.beginPath(); ctx.moveTo(first.x, first.y);
    rest.forEach(point => ctx.lineTo(point.x, point.y));
    if (!rest.length) { ctx.arc(first.x, first.y, stroke.size / 2, 0, Math.PI * 2); ctx.fill(); }
    else ctx.stroke();
  });
  ctx.restore();
  doc.decorations.forEach(item => {
    ctx.save(); ctx.translate(item.x, item.y); ctx.rotate(item.rotation * Math.PI / 180); ctx.scale(item.scale, item.scale);
    drawSprite(ctx, item.type, item.width, item.height);
    if (item.id === selectedId) {
      ctx.strokeStyle = '#b45b75'; ctx.lineWidth = 1.5 / item.scale; ctx.setLineDash([4 / item.scale, 3 / item.scale]);
      ctx.strokeRect(-item.width / 2 - 4, -item.height / 2 - 4, item.width + 8, item.height + 8); ctx.setLineDash([]);
      ctx.fillStyle = '#b45b75'; ctx.fillRect(item.width / 2 + 1, item.height / 2 + 1, 6 / item.scale, 6 / item.scale);
    }
    ctx.restore();
  });
}

export function createCanvasRenderer(canvas, getDocument, getSelectedId) {
  const ctx = canvas.getContext('2d');
  const render = () => {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.max(1, Math.round(rect.width * ratio)), height = Math.max(1, Math.round(rect.height * ratio));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    ctx.setTransform(width / STAGE.width, 0, 0, height / STAGE.height, 0, 0);
    ctx.imageSmoothingEnabled = false;
    drawCake(ctx, getDocument(), { editing: true, selectedId: getSelectedId() });
  };
  const observer = new ResizeObserver(render); observer.observe(canvas);
  window.addEventListener('resize', render);
  render();
  return { render, ctx, destroy() { observer.disconnect(); window.removeEventListener('resize', render); } };
}

export function renderPreview(canvas, doc) {
  canvas.width = 900; canvas.height = 720;
  const ctx = canvas.getContext('2d'); ctx.setTransform(1.5, 0, 0, 1.5, 0, 0);
  drawCake(ctx, doc);
}
