import { describe, expect, it } from 'vitest';
import { makeBoard, makeSprint, makeTodo } from '../../test/fixtures';
import { canMoveTo, nextStatuses, placeTodo } from './boardFlow';

describe('board workflow', () => {
  it('moves one column at a time, forward or back', () => {
    expect(nextStatuses('todo')).toEqual(['in_progress']);
    expect(nextStatuses('in_progress')).toEqual(['todo', 'in_review']);
    expect(nextStatuses('in_review')).toEqual(['in_progress', 'done']);
    expect(nextStatuses('done')).toEqual(['in_review']);
  });

  it('refuses to skip a column but allows reordering', () => {
    expect(canMoveTo('todo', 'in_review')).toBe(false);
    expect(canMoveTo('todo', 'done')).toBe(false);
    expect(canMoveTo('done', 'in_progress')).toBe(false);
    expect(canMoveTo('todo', 'todo')).toBe(true);
  });

  it('places a todo in another column, and twice gives the same result', () => {
    const moved = makeTodo({ id: 'a' });
    const { columns } = makeBoard(makeSprint(), [
      moved,
      makeTodo({ id: 'b', status: 'in_progress' }),
      makeTodo({ id: 'c', status: 'in_progress' }),
    ]);
    const placement = { todo: moved, status: 'in_progress', position: 1 } as const;
    const once = placeTodo(columns, placement);
    expect(once.todo).toEqual([]);
    expect(once.in_progress.map((todo) => todo.id)).toEqual(['b', 'a', 'c']);
    expect(once.in_progress[1].status).toBe('in_progress');
    expect(placeTodo(once, placement)).toEqual(once);
  });
});
