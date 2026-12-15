import { defaultDropAnimationSideEffects, type DropAnimation } from '@dnd-kit/core';

/** Added to the drag overlay while it glides into place. */
export const DROPPING_CLASS = 'drag-overlay-dropping';

/** The dragged item settles into its slot; the real one shows up when it lands. */
export const dropAnimation: DropAnimation = {
  duration: 240,
  easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
  sideEffects: defaultDropAnimationSideEffects({
    className: { dragOverlay: DROPPING_CLASS },
    styles: { active: { opacity: '0' } },
  }),
};
