import { useState } from 'react';
import {
  closestCenter,
  pointerWithin,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useMoveTodo } from '../../hooks/todos/useMoveTodo';
import { TODO_STATUSES, type Sprint, type Todo, type TodoStatus } from '../../types/api';

interface DropList {
  sprintId: string | null;
  status: TodoStatus | null;
}

/** List ids: "backlog", "<sprintId>" or "<sprintId>:<status>". */
export function parseListId(listId: string): DropList | null {
  if (listId === 'backlog') return { sprintId: null, status: null };
  const separator = listId.lastIndexOf(':');
  if (separator < 1) return { sprintId: listId, status: null };
  const status = listId.slice(separator + 1);
  if (!TODO_STATUSES.includes(status as TodoStatus)) return null;
  return { sprintId: listId.slice(0, separator), status: status as TodoStatus };
}

/** Prefer the list under the pointer; fall back to the closest one. */
export const pointerFirstCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  return pointerCollisions.length > 0 ? pointerCollisions : closestCenter(args);
};

interface UseBacklogDndOptions {
  projectId: string;
  /** Unfiltered backlog todos. */
  backlogTodos: Todo[];
  sprintTodosById: Map<string, Todo[]>;
  sprints: Sprint[];
  /** Reordering is disabled while search or filters are active (BL-6). */
  disabled: boolean;
  onError: (message: string, retry: () => void) => void;
  /** After a menu move to another list succeeded; `undo` puts the todo back. */
  onMoved: (todo: Todo, sprintId: string | null, undo: () => void) => void;
}

/**
 * Moving todos on the backlog page: between the backlog and sprints (BL-7),
 * reordering (BL-5) by drag and drop or by the row menu, all optimistic.
 */
export function useBacklogDnd({
  projectId,
  backlogTodos,
  sprintTodosById,
  sprints,
  disabled,
  onError,
  onMoved,
}: UseBacklogDndOptions) {
  const moveTodoMutation = useMoveTodo();
  const [activeDragTodo, setActiveDragTodo] = useState<Todo | null>(null);

  /** Todos sharing an order with `status` in a list (sprints order per status). */
  function listTodos(sprintId: string | null, status: TodoStatus) {
    return sprintId === null
      ? backlogTodos
      : (sprintTodosById.get(sprintId) ?? []).filter((item) => item.status === status);
  }

  /** Resolves to whether the server accepted the move. */
  async function move(
    todo: Todo,
    data: { sprintId: string | null; status?: TodoStatus; position: number },
    fallback: string
  ): Promise<boolean> {
    try {
      await moveTodoMutation.mutateAsync({ projectId, todoId: todo.id, data });
      return true;
    } catch (error) {
      onError(error instanceof Error ? error.message : fallback, () => void move(todo, data, fallback));
      return false;
    }
  }

  /** Row menu: move to a sprint (end of its list) or back to the backlog. */
  async function moveToList(todo: Todo, targetSprintId: string | null) {
    const targetSprint = sprints.find((sprint) => sprint.id === targetSprintId);
    const position =
      targetSprint?.status === 'active'
        ? targetSprint.stats.byStatus[todo.status]
        : listTodos(targetSprintId, todo.status).length;
    const moved = await move(todo, { sprintId: targetSprintId, status: todo.status, position }, 'Failed to move todo.');
    if (!moved) return;
    onMoved(todo, targetSprintId, () =>
      void move(todo, { sprintId: todo.sprintId, status: todo.status, position: todo.order }, 'Failed to move todo.')
    );
  }

  /** Row menu: move to top (0) or bottom (Number.MAX_SAFE_INTEGER) of its list. */
  function reorder(todo: Todo, position: number) {
    const others = listTodos(todo.sprintId, todo.status).filter((item) => item.id !== todo.id);
    const targetPosition = Math.min(position, others.length);
    void move(
      todo,
      { sprintId: todo.sprintId, status: todo.status, position: targetPosition },
      'Failed to reorder todo.'
    );
  }

  function onDragStart(event: DragStartEvent) {
    const todo = event.active.data.current?.todo;
    setActiveDragTodo(todo && typeof todo === 'object' ? (todo as Todo) : null);
  }

  function onDragCancel() {
    setActiveDragTodo(null);
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveDragTodo(null);
    const { active, over } = event;
    if (!over || disabled || active.id === over.id) return;

    const todo = active.data.current?.todo as Todo | undefined;
    const sourceListId = active.data.current?.listId;
    const targetListId =
      over.data.current?.listId ?? (typeof over.id === 'string' ? over.id : undefined);
    if (!todo || typeof sourceListId !== 'string' || typeof targetListId !== 'string') return;

    const target = parseListId(targetListId);
    if (!target) return;

    const withoutDragged = listTodos(target.sprintId, todo.status).filter(
      (item) => item.id !== todo.id
    );
    const overIndex = withoutDragged.findIndex((item) => item.id === String(over.id));
    const position =
      over.id === targetListId || overIndex < 0 ? withoutDragged.length : overIndex;
    if (sourceListId === targetListId && todo.order === position) return;

    void move(
      todo,
      {
        sprintId: target.sprintId,
        ...(target.status ? { status: target.status } : {}),
        position,
      },
      'Failed to move todo.'
    );
  }

  return {
    activeDragTodo,
    moveToList,
    reorder,
    dndContextProps: {
      collisionDetection: pointerFirstCollisionDetection,
      onDragStart,
      onDragCancel,
      onDragEnd,
    },
  };
}
