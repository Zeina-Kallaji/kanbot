import { z } from 'zod';
import type {
  CreateProjectRequest,
  ProjectWithStats,
  UpdateProjectRequest,
} from '../../types/api';

/** Same rules as the server; an empty key lets the server generate one. */
export const projectFormSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required.').max(80, 'Name must be 80 characters or less'),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .refine((key) => key === '' || /^[A-Z]{2,6}$/.test(key), 'Key must contain 2–6 English letters.'),
  description: z.string().trim().max(500, 'Description must be 500 characters or less'),
});

export type ProjectFormInput = z.input<typeof projectFormSchema>;
export type ProjectFormValues = z.output<typeof projectFormSchema>;

export const PROJECT_FORM_FIELDS: (keyof ProjectFormInput)[] = ['name', 'key', 'description'];

export function projectFormDefaults(project: ProjectWithStats | null): ProjectFormInput {
  return {
    name: project?.name ?? '',
    key: project?.key ?? '',
    description: project?.description ?? '',
  };
}

/** The key the server gives a project without one (same rule as POST /projects). */
export function suggestProjectKey(name: string): string {
  const words = name.toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(Boolean);
  const key = words.length > 1 ? words.map((word) => word[0]).join('').slice(0, 4) : (words[0] ?? '').slice(0, 3);
  return key.length >= 2 ? key : 'PRJ';
}

/** The key is sent only when the user entered one. */
export function toProjectRequest(values: ProjectFormValues): CreateProjectRequest & UpdateProjectRequest {
  return {
    name: values.name,
    description: values.description,
    ...(values.key ? { key: values.key } : {}),
  };
}
