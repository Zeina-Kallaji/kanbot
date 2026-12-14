import { http, HttpResponse } from 'msw';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeTodo } from '../../test/fixtures';
import { renderHookWithClient } from '../../test/render';
import { API, server } from '../../test/server';
import type { TodoListResponse } from '../../types/api';
import { todoKeys } from './todoKeys';
import { useMoveTodo } from './useMoveTodo';

const backlogKey = todoKeys.list('project-1', { sprintId: 'backlog' });
const sprintKey = todoKeys.list('project-1', { sprintId: 'sprint-1' });

function setup() {
  const backlog = ['a', 'b', 'c'].map((id, order) => makeTodo({ id, order }));
  const sprintTodo = makeTodo({ id: 's', sprintId: 'sprint-1', order: 0 });
  const rendered = renderHookWithClient(() => useMoveTodo());
  rendered.queryClient.setQueryData<TodoListResponse>(backlogKey, { todos: backlog });
  rendered.queryClient.setQueryData<TodoListResponse>(sprintKey, { todos: [sprintTodo] });
  return rendered;
}

const orderOf = (data: TodoListResponse | undefined) =>
  [...(data?.todos ?? [])].sort((x, y) => x.order - y.order).map((todo) => todo.id);

describe('useMoveTodo', () => {
  it('reorders the backlog before the server answers', async () => {
    let release: () => void = () => undefined;
    server.use(
      http.post(`${API}/todos/:id/move`, async () => {
        await new Promise<void>((resolve) => (release = resolve));
        return HttpResponse.json({ todo: makeTodo({ id: 'c' }) });
      }),
      http.get(`${API}/*`, () => HttpResponse.json({ todos: [] }))
    );
    const { result, queryClient } = setup();

    act(() => {
      result.current.mutate({ projectId: 'project-1', todoId: 'c', data: { sprintId: null, position: 0 } });
    });

    await waitFor(() => expect(orderOf(queryClient.getQueryData(backlogKey))).toEqual(['c', 'a', 'b']));
    release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('moves a todo from the backlog into a sprint list', async () => {
    let release: () => void = () => undefined;
    server.use(
      http.post(`${API}/todos/:id/move`, async () => {
        await new Promise<void>((resolve) => (release = resolve));
        return HttpResponse.json({ todo: makeTodo({ id: 'a' }) });
      }),
      http.get(`${API}/*`, () => HttpResponse.json({ todos: [] }))
    );
    const { result, queryClient } = setup();

    act(() => {
      result.current.mutate({ projectId: 'project-1', todoId: 'a', data: { sprintId: 'sprint-1', position: 1 } });
    });

    await waitFor(() => expect(orderOf(queryClient.getQueryData(sprintKey))).toEqual(['s', 'a']));
    expect(orderOf(queryClient.getQueryData(backlogKey))).toEqual(['b', 'c']);
    release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('puts everything back when the server refuses the move', async () => {
    server.use(
      http.post(`${API}/todos/:id/move`, () =>
        HttpResponse.json({ error: { code: 'CONFLICT', message: 'Sprint is completed' } }, { status: 409 })
      ),
      // Refetches after the failure fail too, so only the rollback can restore the order.
      http.get(`${API}/*`, () => HttpResponse.error())
    );
    const { result, queryClient } = setup();

    act(() => {
      result.current.mutate({ projectId: 'project-1', todoId: 'a', data: { sprintId: 'sprint-1', position: 0 } });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(orderOf(queryClient.getQueryData(backlogKey))).toEqual(['a', 'b', 'c']);
    expect(orderOf(queryClient.getQueryData(sprintKey))).toEqual(['s']);
    expect(result.current.error?.message).toBe('Sprint is completed');
  });
});
