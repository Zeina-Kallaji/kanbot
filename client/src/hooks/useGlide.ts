import { useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Glides an element to its new place whenever its position in its list
 * changes (an item left, arrived or opened a slot), instead of jumping.
 * `offsetY` is how far the sortable list already shifts it. After `disabled`
 * ends, the first render only measures, so older layout changes never replay.
 */
export function useGlide(ref: RefObject<HTMLElement | null>, offsetY: number, disabled: boolean) {
  const previous = useRef<{ top: number; visualTop: number; disabled: boolean } | null>(null);

  // No dependency list: the position can change on any render.
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const top = node.offsetTop;
    const visualTop = top + offsetY;
    const before = previous.current;
    previous.current = { top, visualTop, disabled };

    if (!before || disabled || before.disabled || before.top === top) return;
    const distance = before.visualTop - visualTop;
    if (Math.abs(distance) < 1 || typeof node.animate !== 'function') return;
    // Additive, so a new glide blends into one that is still running.
    node.animate(
      [{ transform: `translateY(${distance}px)` }, { transform: 'translateY(0)' }],
      { duration: 220, easing: 'cubic-bezier(0.2, 0, 0, 1)', composite: 'add' }
    );
  });
}
