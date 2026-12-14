import { z } from 'zod';
import type {
  CreateSprintRequest,
  Sprint,
  StartSprintRequest,
  UpdateSprintRequest,
} from '../../types/api';

export type SprintFormMode = 'create' | 'edit' | 'start';

const optionalDate = z.union([z.literal(''), z.iso.date('Use the format YYYY-MM-DD')]);

/** Same rules as the server: name ≤ 80, goal ≤ 300, end date on or after start. */
export function sprintFormSchema(mode: SprintFormMode) {
  return z
    .object({
      name:
        mode === 'edit'
          ? z.string().trim().min(1, 'Name is required').max(80, 'Name must be 80 characters or less')
          : z.string().trim().max(80, 'Name must be 80 characters or less'),
      goal: z.string().trim().max(300, 'Goal must be 300 characters or less'),
      startDate: mode === 'start' ? z.iso.date('Start date is required') : optionalDate,
      endDate: mode === 'start' ? z.iso.date('End date is required') : optionalDate,
    })
    .refine((values) => !values.startDate || !values.endDate || values.endDate >= values.startDate, {
      message: 'End date must be on or after the start date.',
      path: ['endDate'],
    });
}

export type SprintFormValues = z.infer<ReturnType<typeof sprintFormSchema>>;

export const SPRINT_FORM_FIELDS: (keyof SprintFormValues)[] = ['name', 'goal', 'startDate', 'endDate'];

/** YYYY-MM-DD in local time. */
export function localDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateOnly: string, days: number): string {
  const date = new Date(`${dateOnly}T00:00:00`);
  date.setDate(date.getDate() + days);
  return localDate(date);
}

/** Starting a sprint proposes today → today + 14 days (SPR-3). */
export function sprintFormDefaults(
  mode: SprintFormMode,
  sprint: Sprint | null | undefined,
  today = localDate(new Date())
): SprintFormValues {
  return {
    name: sprint?.name ?? '',
    goal: sprint?.goal ?? '',
    startDate: mode === 'start' ? today : (sprint?.startDate ?? ''),
    endDate: mode === 'start' ? addDays(today, 14) : (sprint?.endDate ?? ''),
  };
}

export function toCreateSprintRequest(values: SprintFormValues): CreateSprintRequest {
  return {
    // Without a name the parent picks the next "Sprint N".
    ...(values.name.trim() ? { name: values.name.trim() } : {}),
    goal: values.goal.trim(),
    startDate: values.startDate || null,
    endDate: values.endDate || null,
  };
}

export function toUpdateSprintRequest(values: SprintFormValues): UpdateSprintRequest {
  return {
    name: values.name.trim(),
    goal: values.goal.trim(),
    startDate: values.startDate || null,
    endDate: values.endDate || null,
  };
}

export function toStartSprintRequest(values: SprintFormValues): StartSprintRequest {
  return { startDate: values.startDate, endDate: values.endDate };
}
