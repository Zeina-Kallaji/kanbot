import type { SprintStatus, TodoStatus } from '../types/api';
import { TODO_STATUSES } from '../types/api';

export const TODO_STATUS_LABELS: Record<TodoStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
};

/** Board columns, in workflow order. */
export const BOARD_COLUMNS = TODO_STATUSES.map((status) => ({
  status,
  label: TODO_STATUS_LABELS[status],
}));

export const SPRINT_STATUS_LABELS: Record<SprintStatus, string> = {
  planned: 'Planned',
  active: 'Active',
  completed: 'Completed',
};
