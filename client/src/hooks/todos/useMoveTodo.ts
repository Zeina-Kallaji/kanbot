import { useMutation, useQueryClient } from '@tanstack/react-query';
import { moveTodo } from '../../api/todos';
import type { MoveTodoRequest, Todo, TodoListResponse } from '../../types/api';
import { projectKeys } from '../projects/projectKeys';
import { sprintKeys } from '../sprints/sprintKeys';
import { todoKeys } from './todoKeys';
import {
  boardQueryPrefix,
  findCachedTodo,
  getListFilters,
  matchesFilters,
  restoreSnapshot,
  snapshotTodoCaches,
  updateCachedBoards,
} from './todoCache';

interface MoveTodoVariables {
  projectId: string;
  todoId: string;
  data: MoveTodoRequest;
}

export function useMoveTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ todoId, data }: MoveTodoVariables) =>
      moveTodo(todoId, data),
    onMutate: async ({ projectId, todoId, data }) => {
      const snapshot = await snapshotTodoCaches(queryClient, projectId);
      const sourceTodo = findCachedTodo(queryClient, projectId, todoId);
      if (!sourceTodo) return { snapshot };

      const movedTodo: Todo = {
        ...sourceTodo,
        sprintId: data.sprintId ?? null,
        status: data.status ?? sourceTodo.status,
        order: data.position,
      };

      // Todo lists (backlog, planned sprints, filtered views).
      const lists = queryClient.getQueriesData<TodoListResponse>({
        queryKey: todoKeys.projectLists(projectId),
      });
      for (const [cachedKey, response] of lists) {
        if (!response) continue;
        const remaining = response.todos.filter((todo) => todo.id !== todoId);
        if (!matchesFilters(movedTodo, getListFilters(cachedKey))) {
          queryClient.setQueryData<TodoListResponse>(cachedKey, { todos: remaining });
          continue;
        }

        const sameOrderedList = (todo: Todo) =>
          todo.sprintId === movedTodo.sprintId &&
          (movedTodo.sprintId === null || todo.status === movedTodo.status);
        const orderedTarget = remaining
          .filter(sameOrderedList)
          .sort((a, b) => a.order - b.order);
        const position = Math.min(data.position, orderedTarget.length);
        orderedTarget.splice(position, 0, movedTodo);
        const orders = new Map(orderedTarget.map((todo, index) => [todo.id, index]));
        const updated = remaining.map((todo) => {
          const order = orders.get(todo.id);
          return order === undefined ? todo : { ...todo, order };
        });
        updated.push(movedTodo);
        queryClient.setQueryData<TodoListResponse>(cachedKey, { todos: updated });
      }

      // Sprint boards: the card moves (and progress updates) right away.
      updateCachedBoards(queryClient, todoId, { todo: movedTodo, position: data.position });

      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },
    onSettled: (_data, _error, { projectId }) => {
      void queryClient.invalidateQueries({ queryKey: todoKeys.projectLists(projectId) });
      void queryClient.invalidateQueries({ queryKey: boardQueryPrefix });
      void queryClient.invalidateQueries({ queryKey: sprintKeys.list(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
    },
  });
}
