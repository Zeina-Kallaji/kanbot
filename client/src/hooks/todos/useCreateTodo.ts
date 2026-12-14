
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createTodo } from '../../api/todos';
import { todoKeys } from './todoKeys';
import { projectKeys } from '../projects/projectKeys';

import type { CreateTodoRequest } from '../../types/api';

interface CreateTodoVariables {
  projectId: string;
  data: CreateTodoRequest;
}
export function useCreateTodo() {
  const queryClient = useQueryClient();

  return useMutation({
   mutationFn: ({ projectId, data }: CreateTodoVariables) =>
  createTodo(projectId, data),
   
    onSuccess: async (_, variables) => {
  await queryClient.invalidateQueries({
    queryKey: todoKeys.projectLists(variables.projectId),
  });

  await queryClient.invalidateQueries({
    queryKey: projectKeys.all,
  });
},
  });
}
