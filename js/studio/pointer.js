import { STAGE, LIMITS } from './catalog.js';
import { clone, uid, clamp, toStagePoint, hitDecoration } from './model.js';
import { isOnCake } from './renderer.js';

/** Pointer Events unify mouse, pen and touch; all gestures commit exactly once. */
export function bindStudioPointers({ canvas, root, ctx, getDocument, getMode, getMaterial, getBrush, select, live, commit, notify, canStart = () => true }) {
  const controller = new AbortController(), options = { signal: controller.signal };
  let gesture = null, ghost = null;
  const point = event => toStagePoint(event.clientX, event.clientY, canvas.getBoundingClientRect());
  const onCake = (doc, p) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const hit = isOnCake(ctx, doc, p); ctx.restore(); return hit; };
  const cleanupGhost = () => { ghost?.remove(); ghost = null; };
  const appendPoint = event => {
    const stroke = gesture.doc.strokes.at(-1), p = point(event);
    p.x = clamp(p.x, 0, STAGE.width); p.y = clamp(p.y, 0, STAGE.height);
    const last = stroke.points.at(-1);
    if (Math.hypot(p.x - last.x, p.y - last.y) >= 1.5 && stroke.points.length < LIMITS.points) stroke.points.push(p);
  };
  const startCanvas = event => {
    if (event.button !== 0 || gesture || !event.isPrimary || !canStart()) return;
    event.preventDefault(); canvas.focus({ preventScroll: true });
    const p = point(event), doc = clone(getDocument()), mode = getMode();
    if (mode === 'paint') {
      if (!onCake(doc, p)) { notify('請從蛋糕上開始塗抹奶油。'); return; }
      if (doc.strokes.length >= LIMITS.strokes) { notify(`最多保留 ${LIMITS.strokes} 筆奶油，請撤銷或清空部分創作。`); return; }
      const brush = getBrush();
      doc.strokes.push({ id: uid(), color: brush.color, size: brush.size, points: [p] });
      gesture = { kind: 'paint', pointerId: event.pointerId, doc }; select(null);
    } else {
      const item = mode==='select' ? hitDecoration(doc, p) : null;
      if (item) {
        select(item.id); gesture = { kind: 'move', pointerId: event.pointerId, doc, item, dx: p.x - item.x, dy: p.y - item.y };
      } else if (mode === 'click' && getMaterial()) {
        if (!onCake(doc, p)) { notify('點一下蛋糕，就可以放上素材。'); return; }
        commit({ kind: 'add', type: getMaterial(), point: p }); return;
      } else { select(null); return; }
    }
    canvas.setPointerCapture(event.pointerId); live(doc);
  };
  const startPalette = event => {
    const button = event.target.closest('[data-material]:not(:disabled)');
    if (!button || getMode() !== 'drag' || event.button !== 0 || !event.isPrimary || gesture || !canStart()) return;
    event.preventDefault();
    gesture = { kind: 'palette', pointerId: event.pointerId, type: button.dataset.material };
    ghost = document.createElement('span'); ghost.className = 'studio-drag-ghost'; ghost.textContent = button.dataset.label;
    document.body.append(ghost); ghost.style.left = `${event.clientX}px`; ghost.style.top = `${event.clientY}px`;
    button.setPointerCapture(event.pointerId);
  };
  const move = event => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    event.preventDefault();
    if (gesture.kind === 'palette') { ghost.style.left = `${event.clientX}px`; ghost.style.top = `${event.clientY}px`; return; }
    if (gesture.kind === 'paint') {
      const events = event.getCoalescedEvents?.() || [];
      (events.length ? events : [event]).forEach(appendPoint);
    } else {
      const p = point(event), item = gesture.item;
      const radius = Math.max(item.width, item.height) * item.scale * .71;
      item.x = clamp(p.x - gesture.dx, radius, STAGE.width - radius);
      item.y = clamp(p.y - gesture.dy, radius, STAGE.height - radius);
    }
    live(gesture.doc);
  };
  const finish = (event, canceled = false) => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (!canceled && gesture.kind !== 'palette') move(event);
    const current = gesture; gesture = null; cleanupGhost();
    if (canceled) { live(null); return; }
    if (current.kind === 'palette') {
      const p = point(event), rect = canvas.getBoundingClientRect();
      if (event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom && onCake(getDocument(), p)) commit({ kind: 'add', type: current.type, point: p });
      else notify('素材沒有放入蛋糕，請再拖一次。');
    } else commit({ kind: 'document', document: current.doc });
    live(null);
  };
  canvas.addEventListener('pointerdown', startCanvas, options);
  root.addEventListener('pointerdown', startPalette, options);
  window.addEventListener('pointermove', move, { ...options, passive: false });
  window.addEventListener('pointerup', event => finish(event), options);
  window.addEventListener('pointercancel', event => finish(event, true), options);
  const cancel = () => { gesture = null; cleanupGhost(); live(null); };
  window.addEventListener('blur', cancel, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); }, options);
  return { cancel, destroy() { controller.abort(); gesture = null; cleanupGhost(); } };
}
