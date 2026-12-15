import { TODO_STATUSES, type SprintBoardResponse, type Todo, type TodoStatus } from '../../types/api';

export type BoardColumns = SprintBoardResponse['columns'];

/** A todo placed at `position` in a column (counted without the todo itself). */
export interface Placement {
  todo: Todo;
  status: TodoStatus;
  position: number;
}

/**
 * Workflow rule: a todo moves one column at a time, forward or back.
 * Staying in the same column (reordering) is always allowed.
 */
export function canMoveTo(from: TodoStatus, to: TodoStatus): boolean {
  return Math.abs(TODO_STATUSES.indexOf(from) - TODO_STATUSES.indexOf(to)) <= 1;
}

/** The columns a todo can move to from `status`, in workflow order. */
export function nextStatuses(status: TodoStatus): TodoStatus[] {
  return TODO_STATUSES.filter((target) => target !== status && canMoveTo(status, target));
}

/** The columns with the todo moved. Placing it where it already is changes nothing. */
export function placeTodo(columns: BoardColumns, { todo, status, position }: Placement): BoardColumns {
  const next = Object.fromEntries(
    TODO_STATUSES.map((key) => [key, columns[key].filter((item) => item.id !== todo.id)])
  ) as BoardColumns;
  next[status].splice(position, 0, { ...todo, status });
  return next;
}
