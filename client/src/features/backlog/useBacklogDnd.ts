import { useState } from 'react';
import type { DragEndEvent, DragMoveEvent, DragStartEvent } from '@dnd-kit/core';
import { useMoveTodo } from '../../hooks/todos/useMoveTodo';
import type { Sprint, Todo, TodoStatus } from '../../types/api';
import {
  backlogCollisionDetection,
  getDropPlacement,
  listIdOf,
  measureAtRest,
  placeInLists,
  type BacklogLists,
  type BacklogPlacement,
} from './backlogDnd';

/** How a section reacts to the drag. */
export interface SectionDrag {
  isDragging: boolean;
  isOver: boolean;
  /** The gap waiting for a todo from another list. */
  slot: { index: number; height: number } | null;
  /** Whether layout changes should glide right now. */
  glide: boolean;
}

const byOrder = (a: Todo, b: Todo) => a.order - b.order;

interface UseBacklogDndOptions {
  projectId: string;
  /** Unfiltered backlog todos. */
  backlogTodos: Todo[];
  sprintTodosById: Map<string, Todo[]>;
  sprints: Sprint[];
  /** Reordering is disabled while search or filters are active (BL-6). */
  disabled: boolean;
  reduceMotion: boolean;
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
  reduceMotion,
  onError,
  onMoved,
}: UseBacklogDndOptions) {
  const moveTodoMutation = useMoveTodo();
  const [activeDragTodo, setActiveDragTodo] = useState<Todo | null>(null);
  const [overListId, setOverListId] = useState<string | null>(null);
  /** Where the dragged todo would land right now. */
  const [target, setTarget] = useState<(BacklogPlacement & { height: number }) | null>(null);
  /** A drop being saved: shown at once, so the dropped row glides straight to its new place. */
  const [pendingMove, setPendingMove] = useState<BacklogPlacement | null>(null);
  const [landedId, setLandedId] = useState<string | null>(null);

  const savedLists: BacklogLists = new Map([
    ['backlog', [...backlogTodos].sort(byOrder)],
    ...[...sprintTodosById].map(([id, todos]) => [id, [...todos].sort(byOrder)] as const),
  ]);
  const lists = pendingMove ? placeInLists(savedLists, pendingMove) : savedLists;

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
    setLandedId(todo.id);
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

  function resetDrag() {
    setActiveDragTodo(null);
    setOverListId(null);
    setTarget(null);
  }

  function onDragStart(event: DragStartEvent) {
    const todo = event.active.data.current?.todo;
    setLandedId(null);
    setActiveDragTodo(todo && typeof todo === 'object' ? (todo as Todo) : null);
  }

  function onDragMove(event: DragMoveEvent) {
    setOverListId((event.over?.data.current?.listId as string | undefined) ?? null);
    const next = getDropPlacement(lists, event);
    const height = event.active.rect.current.initial?.height ?? 48;
    // Same place, same state: no render on every pixel.
    setTarget((current) =>
      next && current?.listId === next.listId && current.position === next.position
        ? current
        : next && { ...next, height }
    );
  }

  async function onDragEnd({ over }: DragEndEvent) {
    resetDrag();
    if (!over || !target || disabled) return;
    // What the open slot showed is what gets saved.
    const { todo, listId, position } = target;
    const placement: BacklogPlacement = { todo, listId, position };
    setPendingMove(placement);
    await move(todo, { sprintId: listId === 'backlog' ? null : listId, position }, 'Failed to move todo.');
    // The cache has the result by now. Keep a newer move, if there is one.
    setPendingMove((current) => (current === placement ? null : current));
  }

  function sectionDrag(listId: string): SectionDrag {
    const opensSlot = target !== null && target.listId === listId && listIdOf(target.todo) !== listId;
    return {
      isDragging: activeDragTodo !== null,
      isOver: overListId === listId,
      slot: opensSlot
        ? {
            index: (placeInLists(lists, target).get(listId) ?? []).findIndex((item) => item.id === target.todo.id),
            height: target.height,
          }
        : null,
      glide: !reduceMotion && (activeDragTodo !== null || pendingMove !== null),
    };
  }

  return {
    activeDragTodo,
    landedId,
    lists,
    sectionDrag,
    moveToList,
    reorder,
    dndContextProps: {
      collisionDetection: backlogCollisionDetection,
      measuring: { draggable: { measure: measureAtRest } },
      onDragStart,
      onDragMove,
      onDragOver: onDragMove,
      onDragCancel: resetDrag,
      onDragEnd: (event: DragEndEvent) => void onDragEnd(event),
    },
  };
}
