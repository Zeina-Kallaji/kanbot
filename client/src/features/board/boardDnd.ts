import {
  closestCorners,
  defaultDropAnimationSideEffects,
  pointerWithin,
  type Active,
  type CollisionDetection,
  type DropAnimation,
  type Over,
} from '@dnd-kit/core';
import type { Todo, TodoStatus } from '../../types/api';
import { canMoveTo, type BoardColumns, type Placement } from './boardFlow';

/** Added to the drag overlay while it glides into place. */
export const DROPPING_CLASS = 'board-card-dropping';

/** The card settles into its slot; the real card shows up when it lands. */
export const dropAnimation: DropAnimation = {
  duration: 240,
  easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
  sideEffects: defaultDropAnimationSideEffects({
    className: { dragOverlay: DROPPING_CLASS },
    styles: { active: { opacity: '0' } },
  }),
};

/**
 * With a pointer, only the column under it counts: a card released over a
 * blocked column (or outside the board) never lands in a neighbour.
 * The keyboard has no pointer, so it uses the closest target.
 */
export const boardCollisionDetection: CollisionDetection = (args) => {
  if (!args.pointerCoordinates) return closestCorners(args);

  const columns = args.droppableContainers.filter(({ data }) => data.current?.isColumn);
  const overColumn = pointerWithin({ ...args, droppableContainers: columns });
  const column = columns.find(({ id }) => id === overColumn[0]?.id);
  if (!column) return [];

  const cards = args.droppableContainers.filter(
    ({ data }) => !data.current?.isColumn && data.current?.status === column.data.current?.status
  );
  const overCards = closestCorners({ ...args, droppableContainers: cards });
  return overCards.length > 0 ? overCards : overColumn;
};

/** Where the dragged todo would land, whether or not the workflow allows it. */
export function getDropTarget(
  columns: BoardColumns,
  { active, over }: { active: Active; over: Over | null }
): (Placement & { allowed: boolean }) | null {
  const todo = active.data.current?.todo as Todo | undefined;
  const status = over?.data.current?.status as TodoStatus | undefined;
  if (!todo || !over || !status) return null;

  const allowed = canMoveTo(todo.status, status);
  const overIndex = columns[status].findIndex((item) => item.id === over.id);
  let position = overIndex < 0 ? columns[status].length : overIndex;
  if (status === todo.status) {
    // Over the column itself: the end, counted without the todo.
    if (overIndex < 0) position -= 1;
  } else if (overIndex >= 0) {
    // Past the middle of a card: land after it.
    const top = active.rect.current.translated?.top ?? over.rect.top;
    if (top > over.rect.top + over.rect.height / 2) position += 1;
  }
  return { todo, status, position, allowed };
}
