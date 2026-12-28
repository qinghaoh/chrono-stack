import { useEffect, useEffectEvent } from 'react';

/**
 * Close a pop-up when the user clicks or moves the focus outside `rootRef`, or presses Esc.
 * With Esc, a focus inside the pop-up goes back to the button that opened it.
 */
export function useDismiss(rootRef, open, onClose) {
  const handleEvent = useEffectEvent((e) => {
    const root = rootRef.current;
    if (e.type !== 'keydown') {
      if (!root.contains(e.target)) onClose();
    } else if (e.key === 'Escape') {
      if (root.contains(document.activeElement)) root.querySelector('[aria-expanded]').focus();
      onClose();
    }
  });

  useEffect(() => {
    if (!open) return undefined;
    const listener = e => handleEvent(e);
    const types = ['pointerdown', 'focusin', 'keydown'];
    types.forEach(type => document.addEventListener(type, listener));
    return () => types.forEach(type => document.removeEventListener(type, listener));
  }, [open]);
}
