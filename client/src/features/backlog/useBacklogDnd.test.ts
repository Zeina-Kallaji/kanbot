import { describe, expect, it } from 'vitest';
import { parseListId } from './useBacklogDnd';

describe('parseListId', () => {
  it('reads the backlog, a sprint, and a sprint status column', () => {
    expect(parseListId('backlog')).toEqual({ sprintId: null, status: null });
    expect(parseListId('sprint-1')).toEqual({ sprintId: 'sprint-1', status: null });
    expect(parseListId('sprint-1:in_review')).toEqual({ sprintId: 'sprint-1', status: 'in_review' });
  });

  it('rejects an unknown status', () => {
    expect(parseListId('sprint-1:archived')).toBeNull();
  });

  it('keeps colons inside a sprint id', () => {
    expect(parseListId('a:b:done')).toEqual({ sprintId: 'a:b', status: 'done' });
  });
});
