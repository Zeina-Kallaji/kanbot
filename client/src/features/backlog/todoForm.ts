import { z } from 'zod';
import {
  STORY_POINTS,
  TODO_PRIORITIES,
  TODO_STATUSES,
  TODO_TYPES,
  type StoryPoints,
  type Todo,
  type UpdateTodoRequest,
} from '../../types/api';

/** Same limits as the server's updateTodoSchema. */
export const MAX_LABELS = 10;
export const MAX_LABEL_LENGTH = 30;

export const todoFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title must be 200 characters or less'),
  description: z.string().max(5000, 'Description must be 5000 characters or less'),
  type: z.enum(TODO_TYPES),
  status: z.enum(TODO_STATUSES),
  priority: z.enum(TODO_PRIORITIES),
  /** '' means no points; Select values are strings. */
  storyPoints: z.union([z.literal(''), z.enum(STORY_POINTS.map(String) as [string, ...string[]])]),
  labels: z
    .array(z.string().trim().min(1).max(MAX_LABEL_LENGTH, `Labels must be ${MAX_LABEL_LENGTH} characters or less`))
    .max(MAX_LABELS, `Use at most ${MAX_LABELS} labels`),
  /** '' means no due date; otherwise YYYY-MM-DD from <input type="date">. */
  dueDate: z.union([z.literal(''), z.iso.date('Use the format YYYY-MM-DD')]),
  /** '' means the backlog. */
  sprintId: z.string(),
});

export type TodoFormValues = z.infer<typeof todoFormSchema>;

/** Field names the server may report errors for. */
export const TODO_FORM_FIELDS = Object.keys(todoFormSchema.shape) as (keyof TodoFormValues)[];

export function todoToFormValues(todo: Todo): TodoFormValues {
  return {
    title: todo.title,
    description: todo.description,
    type: todo.type,
    status: todo.status,
    priority: todo.priority,
    storyPoints: todo.storyPoints === null ? '' : String(todo.storyPoints),
    labels: todo.labels,
    dueDate: todo.dueDate ?? '',
    sprintId: todo.sprintId ?? '',
  };
}

export function formValuesToUpdate(values: TodoFormValues): UpdateTodoRequest {
  return {
    title: values.title.trim(),
    description: values.description,
    type: values.type,
    status: values.status,
    priority: values.priority,
    storyPoints: values.storyPoints === '' ? null : (Number(values.storyPoints) as StoryPoints),
    labels: normalizeLabels(values.labels),
    dueDate: values.dueDate || null,
    sprintId: values.sprintId || null,
  };
}

/** Trim, drop empty ones and duplicates (case-insensitive), keep the first spelling. */
export function normalizeLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const label of labels) {
    const trimmed = label.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}
