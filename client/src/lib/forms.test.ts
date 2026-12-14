import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { applyServerErrors } from './forms';

type Values = { title: string; dueDate: string };
const fields = ['title', 'dueDate'] as const;

describe('applyServerErrors', () => {
  it('puts each detail under its field and shows no banner', () => {
    const setError = vi.fn();
    const error = new ApiError(400, 'VALIDATION_ERROR', 'Invalid request', [
      { path: 'title', message: 'Title is required' },
    ]);

    expect(applyServerErrors<Values>(error, setError, fields)).toBeNull();
    expect(setError).toHaveBeenCalledWith('title', { type: 'server', message: 'Title is required' }, { shouldFocus: true });
  });

  it('shows the message when a detail has no matching field', () => {
    const setError = vi.fn();
    const error = new ApiError(400, 'VALIDATION_ERROR', 'Invalid request', [{ path: 'sprintId', message: 'Unknown sprint' }]);

    expect(applyServerErrors<Values>(error, setError, fields)).toBe('Invalid request');
    expect(setError).not.toHaveBeenCalled();
  });

  it('shows the message of other errors', () => {
    expect(applyServerErrors<Values>(new ApiError(409, 'CONFLICT', 'Key in use'), vi.fn(), fields)).toBe('Key in use');
    expect(applyServerErrors<Values>('boom', vi.fn(), fields, 'Failed.')).toBe('Failed.');
  });
});
