import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { makeBoard, makeSprint, makeTodo } from '../../test/fixtures';
import type { SprintBoardResponse } from '../../types/api';
import { sprintKeys } from '../sprints/sprintKeys';
import { matchesFilters, updateCachedBoards } from './todoCache';

describe('matchesFilters', () => {
  const todo = makeTodo({
    key: 'KAN-7',
    title: 'Fix login',
    labels: ['auth'],
    priority: 'high',
    sprintId: null,
  });

  it('matches the backlog and rejects other sprints', () => {
    expect(matchesFilters(todo, { sprintId: 'backlog' })).toBe(true);
    expect(matchesFilters(todo, { sprintId: 'sprint-1' })).toBe(false);
  });

  it('searches key, title and labels, case-insensitively', () => {
    expect(matchesFilters(todo, { search: 'kan-7' })).toBe(true);
    expect(matchesFilters(todo, { search: 'LOGIN' })).toBe(true);
    expect(matchesFilters(todo, { search: 'auth' })).toBe(true);
    expect(matchesFilters(todo, { search: 'board' })).toBe(false);
  });

  it('applies priority, type and status', () => {
    expect(matchesFilters(todo, { priority: 'high', type: 'task', status: 'todo' })).toBe(true);
    expect(matchesFilters(todo, { priority: 'low' })).toBe(false);
  });
});

describe('updateCachedBoards', () => {
  it('moves a card between columns and recomputes the sprint stats', () => {
    const queryClient = new QueryClient();
    const sprint = makeSprint({ id: 'sprint-1', status: 'active' });
    const a = makeTodo({ id: 'a', sprintId: 'sprint-1', status: 'todo', storyPoints: 3 });
    const b = makeTodo({ id: 'b', sprintId: 'sprint-1', status: 'done', storyPoints: 5 });
    queryClient.setQueryData(sprintKeys.board('sprint-1'), makeBoard(sprint, [a, b]));

    updateCachedBoards(queryClient, 'a', { todo: { ...a, status: 'done' }, position: 0 });

    const board = queryClient.getQueryData<SprintBoardResponse>(sprintKeys.board('sprint-1'));
    expect(board?.columns.todo).toEqual([]);
    expect(board?.columns.done.map((todo) => [todo.id, todo.order])).toEqual([
      ['a', 0],
      ['b', 1],
    ]);
    expect(board?.sprint.stats).toMatchObject({ totalTodos: 2, doneTodos: 2, totalPoints: 8, donePoints: 8 });
  });

  it('removes a card that leaves the sprint', () => {
    const queryClient = new QueryClient();
    const a = makeTodo({ id: 'a', sprintId: 'sprint-1' });
    queryClient.setQueryData(sprintKeys.board('sprint-1'), makeBoard(makeSprint(), [a]));

    updateCachedBoards(queryClient, 'a', { todo: { ...a, sprintId: null }, position: 0 });

    const board = queryClient.getQueryData<SprintBoardResponse>(sprintKeys.board('sprint-1'));
    expect(board?.columns.todo).toEqual([]);
    expect(board?.sprint.stats.totalTodos).toBe(0);
  });
});
