import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedValue } from './useDebouncedValue';

describe('useDebouncedValue', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('changes only after the value has been still for 300ms', () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value), {
      initialProps: { value: '' },
    });

    rerender({ value: 'l' });
    act(() => void vi.advanceTimersByTime(299));
    rerender({ value: 'lo' });
    act(() => void vi.advanceTimersByTime(299));
    expect(result.current).toBe('');

    act(() => void vi.advanceTimersByTime(1));
    expect(result.current).toBe('lo');
  });
});
