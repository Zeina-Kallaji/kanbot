import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '../api/client';

/**
 * Show a failed request's validation details under the matching form fields
 * (`error.details[].path`, e.g. "title"). Returns the message to show above
 * the form, or null when every problem was placed under a field.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
  fallback = 'Something went wrong. Please try again.'
): string | null {
  if (!(error instanceof ApiError)) {
    return error instanceof Error ? error.message : fallback;
  }

  let unplaced = false;
  for (const detail of error.details ?? []) {
    const field = fields.find((name) => name === detail.path);
    if (field) {
      setError(field, { type: 'server', message: detail.message }, { shouldFocus: true });
    } else {
      unplaced = true;
    }
  }

  const placedAny = (error.details?.length ?? 0) > 0 && !unplaced;
  return placedAny ? null : error.message;
}
