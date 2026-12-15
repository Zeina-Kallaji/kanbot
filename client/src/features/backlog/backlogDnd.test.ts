import type { Active, Over } from '@dnd-kit/core';
import { describe, expect, it } from 'vitest';
import type { Todo } from '../../types/api';
import { getDropPlacement, placeInLists, toPosition, type BacklogLists } from './backlogDnd';

const todo = (id: string, order: number, changes: Partial<Todo> = {}) =>
  ({ id, key: id, order, status: 'todo', sprintId: null, ...changes }) as Todo;

const a = todo('a', 0);
const b = todo('b', 1);
const c = todo('c', 2);
const s1 = todo('s1', 0, { sprintId: 'sprint' });
const s2 = todo('s2', 1, { sprintId: 'sprint' });
const lists: BacklogLists = new Map([
  ['backlog', [a, b, c]],
  ['sprint', [s1, s2]],
]);
const ids = (result: BacklogLists, listId: string) => result.get(listId)?.map((item) => item.id);

const drag = (item: Todo, overId: string, listId: string, data = {}) => ({
  active: {
    id: item.id,
    data: { current: { todo: item } },
    rect: { current: { initial: null, translated: null } },
  } as unknown as Active,
  over: { id: overId, data: { current: { listId, ...data } } } as unknown as Over,
  activatorEvent: new Event('mousedown'),
});

describe('placeInLists', () => {
  it('moves a todo to another list and renumbers it', () => {
    const result = placeInLists(lists, { todo: b, listId: 'sprint', position: 1 });
    expect(ids(result, 'backlog')).toEqual(['a', 'c']);
    expect(ids(result, 'sprint')).toEqual(['s1', 'b', 's2']);
    expect(result.get('sprint')?.map((item) => item.order)).toEqual([0, 1, 2]);
    expect(result.get('sprint')?.[1].sprintId).toBe('sprint');
  });

  it('changes nothing when applied twice', () => {
    const placement = { todo: a, listId: 'backlog', position: 2 };
    const once = placeInLists(lists, placement);
    expect(ids(once, 'backlog')).toEqual(['b', 'c', 'a']);
    expect(placeInLists(once, placement)).toEqual(once);
  });
});

describe('toPosition', () => {
  it('counts only todos with the same status inside a sprint', () => {
    const done = todo('done', 0, { sprintId: 'sprint', status: 'done' });
    const mixed: BacklogLists = new Map([['sprint', [s1, done, s2]]]);
    expect(toPosition(mixed, a, 'sprint', 3)).toBe(2);
    expect(toPosition(mixed, a, 'sprint', 2)).toBe(1);
  });
});

describe('getDropPlacement', () => {
  it('moves a todo one row down in its own list', () => {
    expect(getDropPlacement(lists, drag(a, 'b', 'backlog'))).toMatchObject({ listId: 'backlog', position: 1 });
  });

  it('returns null over the todo itself', () => {
    expect(getDropPlacement(lists, drag(a, 'a', 'backlog'))).toBeNull();
  });

  it('adds to the end of a collapsed section', () => {
    expect(getDropPlacement(lists, drag(a, 'section:sprint', 'sprint', { collapsed: true }))).toMatchObject({
      listId: 'sprint',
      position: 2,
    });
  });
});
