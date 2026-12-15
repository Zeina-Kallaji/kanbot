import { closestCenter, getClientRect, type Active, type CollisionDetection, type Over } from '@dnd-kit/core';
import type { Todo } from '../../types/api';

/** The todos of every list on the page by list id ("backlog" or a sprint id), in display order. */
export type BacklogLists = Map<string, Todo[]>;

/** A todo placed at `position` in a list, counted without the todo itself. */
export interface BacklogPlacement {
  todo: Todo;
  listId: string;
  position: number;
}

export const listIdOf = (todo: Todo) => todo.sprintId ?? 'backlog';

/** Sprints order their todos per status; the backlog has one order for all. */
const sharesOrder = (listId: string, a: Todo, b: Todo) => listId === 'backlog' || a.status === b.status;

/** The lists with the todo moved. Placing it where it already is changes nothing. */
export function placeInLists(lists: BacklogLists, { todo, listId, position }: BacklogPlacement): BacklogLists {
  const next: BacklogLists = new Map(
    [...lists].map(([id, todos]) => [id, todos.filter((item) => item.id !== todo.id)])
  );
  const target = next.get(listId) ?? [];
  const ordered = target.filter((item) => sharesOrder(listId, item, todo));
  ordered.splice(position, 0, { ...todo, sprintId: listId === 'backlog' ? null : listId });
  next.set(
    listId,
    [
      ...target.filter((item) => !sharesOrder(listId, item, todo)),
      ...ordered.map((item, order) => ({ ...item, order })),
    ].sort((a, b) => a.order - b.order)
  );
  return next;
}

/** Turns a row index (counted without the todo) into the position the API expects. */
export function toPosition(lists: BacklogLists, todo: Todo, listId: string, index: number): number {
  return (lists.get(listId) ?? [])
    .filter((item) => item.id !== todo.id)
    .slice(0, index)
    .filter((item) => sharesOrder(listId, item, todo)).length;
}

/**
 * With a pointer, only the section under it counts, measured live because an
 * open slot pushes the sections below it. Inside the todo's own list, the
 * closest row wins. The keyboard has no pointer, so it uses the closest target.
 */
export const backlogCollisionDetection: CollisionDetection = (args) => {
  const { active, pointerCoordinates: pointer, droppableContainers } = args;
  const sections = droppableContainers.filter(({ data }) => data.current?.isList);
  const rows = droppableContainers.filter(({ data }) => !data.current?.isList);

  if (!pointer) {
    // A section itself is a target only when it has no rows to aim at.
    const emptySections = sections.filter(
      (section) => !rows.some((row) => row.data.current?.listId === section.data.current?.listId)
    );
    return closestCenter({ ...args, droppableContainers: [...rows, ...emptySections] });
  }

  const section = sections.find(({ node }) => {
    const rect = node.current?.getBoundingClientRect();
    return (
      rect && pointer.x >= rect.left && pointer.x <= rect.right && pointer.y >= rect.top && pointer.y <= rect.bottom
    );
  });
  if (!section) return [];
  const listId = section.data.current?.listId;
  if (section.data.current?.collapsed || listId !== active.data.current?.listId) return [{ id: section.id }];
  return closestCenter({
    ...args,
    droppableContainers: rows.filter(({ data }) => data.current?.listId === listId),
  });
};

/** How many rows of a list sit above `y`, ignoring rows that are still gliding. */
function rowsAbove(listId: string, y: number): number {
  const list = document.querySelector<HTMLElement>(`[data-drop-list="${listId}"]`);
  if (!list) return 0;
  const top = list.getBoundingClientRect().top;
  return [...list.querySelectorAll<HTMLElement>('[data-todo-row]')].filter(
    (row) => top + row.offsetTop + row.offsetHeight / 2 < y
  ).length;
}

/** Where the dragged todo would land, or null when that changes nothing. */
export function getDropPlacement(
  lists: BacklogLists,
  { active, over, activatorEvent }: { active: Active; over: Over | null; activatorEvent: Event }
): BacklogPlacement | null {
  const todo = active.data.current?.todo as Todo | undefined;
  const listId = over?.data.current?.listId as string | undefined;
  if (!todo || !over || !listId) return null;
  const todos = lists.get(listId) ?? [];
  const overIndex = todos.findIndex((item) => item.id === over.id);

  let index = overIndex < 0 ? todos.length : overIndex;
  if (listId === listIdOf(todo)) {
    if (overIndex < 0 || over.id === active.id) return null;
  } else if (!over.data.current?.collapsed && !(activatorEvent instanceof KeyboardEvent)) {
    const rect = active.rect.current.translated;
    if (rect) index = rowsAbove(listId, rect.top + rect.height / 2);
  }
  return { todo, listId, position: toPosition(lists, todo, listId, index) };
}

/** A row's final place, even while its section is still gliding there. */
export function measureAtRest(node: HTMLElement) {
  const rect = getClientRect(node, { ignoreTransform: true });
  const section = node.closest('[data-drop-section]');
  const transform = section ? getComputedStyle(section).transform : 'none';
  if (!transform || transform === 'none') return rect;
  const shift = new DOMMatrixReadOnly(transform).m42;
  return { ...rect, top: rect.top - shift, bottom: rect.bottom - shift };
}
