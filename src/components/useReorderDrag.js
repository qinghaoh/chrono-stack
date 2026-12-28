import { useRef, useState } from 'react';

const DRAG_THRESHOLD = 4; // pixels before a press counts as a drag instead of a click

function distanceTo(box, x, y) {
  return Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
}

/**
 * Drag items of a list to a new place with the mouse or a pen. Spread `containerProps` on
 * the list and `getItemProps(id)` on its items. `vertical` tells which way the list runs.
 * `onMove(id, targetId, after)` gets the item that the dragged one was dropped next to.
 */
export function useReorderDrag(vertical, onMove) {
  const [drag, setDrag] = useState(null); // { id, targetId, after }
  const pressRef = useRef(null);
  const suppressClickRef = useRef(false);

  if (!onMove) return { containerProps: {}, getItemProps: () => ({}) };

  const locate = (e, id) => {
    const items = Array.from(e.currentTarget.querySelectorAll('[data-reorder-id]'), element => ({
      id: Number(element.dataset.reorderId),
      box: element.getBoundingClientRect(),
    }));
    const target = items.reduce((nearest, item) =>
      distanceTo(item.box, e.clientX, e.clientY) < distanceTo(nearest.box, e.clientX, e.clientY) ? item : nearest
    );
    const after = vertical
      ? e.clientY > (target.box.top + target.box.bottom) / 2
      : e.clientX > (target.box.left + target.box.right) / 2;
    return { id, targetId: target.id, after };
  };

  const stop = () => {
    pressRef.current = null;
    setDrag(null);
  };

  const containerProps = {
    onPointerDown: (e) => {
      const item = e.target.closest('[data-reorder-id]');
      if (!item || e.button !== 0 || e.pointerType === 'touch' || e.target.closest('[data-no-drag]')) return;
      pressRef.current = { id: Number(item.dataset.reorderId), x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e) => {
      const press = pressRef.current;
      if (!press) return;
      if (!drag) {
        if (e.buttons === 0) { // released outside the list before the drag began
          pressRef.current = null;
          return;
        }
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) <= DRAG_THRESHOLD) return;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      setDrag(locate(e, press.id));
    },
    onPointerUp: (e) => {
      if (drag) {
        const { id, targetId, after } = locate(e, drag.id);
        if (targetId !== id) onMove(id, targetId, after);
        // The browser still sends a click after this
        suppressClickRef.current = true;
        setTimeout(() => { suppressClickRef.current = false; });
      }
      stop();
    },
    onPointerCancel: stop,
    onClickCapture: (e) => {
      if (suppressClickRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };

  const getItemProps = id => ({
    'data-reorder-id': id,
    'data-dragging': drag?.id === id || undefined,
    'data-drop': drag?.targetId === id && drag.id !== id ? (drag.after ? 'after' : 'before') : undefined,
  });

  return { containerProps, getItemProps };
}
