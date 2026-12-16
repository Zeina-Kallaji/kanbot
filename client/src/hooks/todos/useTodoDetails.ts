import { useState } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from '../../lib/toast';
import {
  TODO_STATUSES,
  type SprintBoardResponse,
  type Todo,
  type TodoListResponse,
  type UpdateTodoRequest,
} from '../../types/api';
import { boardQueryPrefix } from './todoCache';
import { todoKeys } from './todoKeys';
import { useDeleteTodo } from './useDeleteTodo';
import { useUpdateTodo } from './useUpdateTodo';

/** Labels used by the project's todos that are already in the cache, A→Z. */
export function cachedProjectLabels(queryClient: QueryClient, projectId: string): string[] {
  const fromLists = queryClient
    .getQueriesData<TodoListResponse>({ queryKey: todoKeys.projectLists(projectId) })
    .flatMap(([, response]) => response?.todos ?? []);
  const fromBoards = queryClient
    .getQueriesData<SprintBoardResponse>({ queryKey: boardQueryPrefix })
    .flatMap(([, response]) =>
      response && response.sprint.projectId === projectId
        ? TODO_STATUSES.flatMap((status) => response.columns[status])
        : []
    );

  const labels = new Map<string, string>();
  for (const todo of [...fromLists, ...fromBoards]) {
    for (const label of todo.labels) {
      if (!labels.has(label.toLowerCase())) labels.set(label.toLowerCase(), label);
    }
  }
  return [...labels.values()].sort((a, b) => a.localeCompare(b));
}

/**
 * State and actions for the todo details dialog (BL-3, BL-4), shared by
 * the backlog and the board. Spread `dialogProps` into <TodoDetailsDialog />.
 */
export function useTodoDetails(projectId: string) {
  const queryClient = useQueryClient();
  const updateTodoMutation = useUpdateTodo();
  const deleteTodoMutation = useDeleteTodo();
  const [selected, setSelected] = useState<{ todo: Todo; labels: string[] } | null>(null);

  function open(todo: Todo) {
    setSelected({ todo, labels: cachedProjectLabels(queryClient, projectId) });
  }

  function close() {
    setSelected(null);
  }

  /** Rejects on failure so the dialog stays open and shows the errors. */
  async function save(data: UpdateTodoRequest) {
    if (!selected) return;
    await updateTodoMutation.mutateAsync({ projectId, todoId: selected.todo.id, data });
    toast.success(`${selected.todo.key} updated.`);
  }

  /** Optimistic: the dialog closes at once; the todo comes back if the request fails. */
  async function remove() {
    if (!selected) return;
    const { todo } = selected;
    close();
    try {
      await deleteTodoMutation.mutateAsync({ projectId, todoId: todo.id });
      toast.success(`${todo.key} deleted.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete todo.');
    }
  }

  return {
    open,
    close,
    dialogProps: {
      open: selected !== null,
      todo: selected?.todo ?? null,
      labelSuggestions: selected?.labels ?? [],
      onClose: close,
      onSave: save,
      onDelete: remove,
      isSaving: updateTodoMutation.isPending,
      isDeleting: deleteTodoMutation.isPending,
    },
  };
}
