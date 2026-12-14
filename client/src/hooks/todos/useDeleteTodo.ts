import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteTodo } from '../../api/todos';
import type { TodoListResponse } from '../../types/api';
import { projectKeys } from '../projects/projectKeys';
import { sprintKeys } from '../sprints/sprintKeys';
import { todoKeys } from './todoKeys';
import {
  boardQueryPrefix,
  restoreSnapshot,
  snapshotTodoCaches,
  updateCachedBoards,
} from './todoCache';

interface DeleteTodoVariables {
  todoId: string;
  projectId: string;
}

/** Deletes a todo optimistically: it disappears at once and comes back if the request fails. */
export function useDeleteTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ todoId }: DeleteTodoVariables) => deleteTodo(todoId),

    onMutate: async ({ projectId, todoId }) => {
      const snapshot = await snapshotTodoCaches(queryClient, projectId);
      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: todoKeys.projectLists(projectId) },
        (current) =>
          current && { todos: current.todos.filter((todo) => todo.id !== todoId) }
      );
      updateCachedBoards(queryClient, todoId);
      return { snapshot };
    },

    onError: (_error, _variables, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },

    onSuccess: (_, { todoId }) => {
      queryClient.removeQueries({ queryKey: todoKeys.detail(todoId) });
    },

    onSettled: (_data, _error, { projectId }) => {
      void queryClient.invalidateQueries({ queryKey: todoKeys.projectLists(projectId) });
      void queryClient.invalidateQueries({ queryKey: boardQueryPrefix });
      void queryClient.invalidateQueries({ queryKey: sprintKeys.list(projectId) });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}
