import { useQuery } from '@tanstack/react-query';

import { listTodos } from '../../api/todos';
import { todoKeys } from './todoKeys';

import type { TodoListQuery } from '../../types/api';

export function useTodos(
  projectId: string,
  filters: TodoListQuery = {},
  enabled = true
) {
  return useQuery({
    queryKey: todoKeys.list(projectId, filters),
    queryFn: () => listTodos(projectId, filters),
    enabled: Boolean(projectId) && enabled,
    // Keep showing the previous results of the same project while a new
    // search/filter loads, instead of replacing the page with a spinner.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === projectId ? previous : undefined,
  });
}
