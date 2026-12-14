import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateTodo } from '../../api/todos';
import { projectKeys } from '../projects/projectKeys';
import { sprintKeys } from '../sprints/sprintKeys';
import { todoKeys } from './todoKeys';
import { boardQueryPrefix } from './todoCache';

import type { UpdateTodoRequest } from '../../types/api';

interface UpdateTodoVariables {
  todoId: string;
  projectId: string;
  data: UpdateTodoRequest;
}

export function useUpdateTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ todoId, data }: UpdateTodoVariables) =>
      updateTodo(todoId, data),

    onSuccess: async (_, { projectId, todoId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: todoKeys.projectLists(projectId) }),
        queryClient.invalidateQueries({ queryKey: boardQueryPrefix }),
        queryClient.invalidateQueries({ queryKey: sprintKeys.list(projectId) }),
        queryClient.invalidateQueries({ queryKey: todoKeys.detail(todoId) }),
        queryClient.invalidateQueries({ queryKey: projectKeys.all }),
      ]);
    },
  });
}
