import type { SprintStatus, TodoPriority, TodoStatus, TodoType } from '../types/api';
import { TODO_STATUSES } from '../types/api';

export const TODO_STATUS_LABELS: Record<TodoStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
};

/** Palette color of each status dot. */
export const STATUS_COLORS: Record<TodoStatus, string> = {
  todo: 'text.disabled',
  in_progress: 'primary.main',
  in_review: 'warning.main',
  done: 'success.main',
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

export const TYPE_LABELS: Record<TodoType, string> = {
  story: 'Story',
  task: 'Task',
  bug: 'Bug',
};

export const PRIORITY_LABELS: Record<TodoPriority, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

/** "1 pt", "5 pts". */
export function formatPoints(points: number | null | undefined): string {
  const value = points ?? 0;
  return `${value} ${value === 1 ? 'pt' : 'pts'}`;
}
