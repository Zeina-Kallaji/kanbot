import { useState } from 'react';
import { ApiError, fieldErrors as getFieldErrors } from '../../api/client';
import { toast } from '../../lib/toast';
import type { Todo, UpdateTodoRequest } from '../../types/api';
import { useDeleteTodo } from './useDeleteTodo';
import { useUpdateTodo } from './useUpdateTodo';

/**
 * State and actions for the todo details dialog (BL-3, BL-4), shared by
 * the backlog and the board. Spread `dialogProps` into <TodoDetailsDialog />.
 */
export function useTodoDetails(projectId: string) {
  const updateTodoMutation = useUpdateTodo();
  const deleteTodoMutation = useDeleteTodo();
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function open(todo: Todo) {
    setSelectedTodo(todo);
    setServerError(null);
    setFieldErrors({});
  }

  function close() {
    setSelectedTodo(null);
    setServerError(null);
    setFieldErrors({});
  }

  /** Throws on failure so the dialog stays open; errors appear under the fields. */
  async function save(data: UpdateTodoRequest) {
    if (!selectedTodo) return;
    setServerError(null);
    setFieldErrors({});
    try {
      await updateTodoMutation.mutateAsync({ projectId, todoId: selectedTodo.id, data });
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(getFieldErrors(error));
        setServerError(error.details?.length ? null : error.message);
      } else {
        setServerError(error instanceof Error ? error.message : 'Failed to update todo.');
      }
      throw error;
    }
  }

  /** Optimistic: the dialog closes at once; the todo comes back if the request fails. */
  async function remove() {
    if (!selectedTodo) return;
    const todo = selectedTodo;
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
      open: selectedTodo !== null,
      todo: selectedTodo,
      onClose: close,
      onSave: save,
      onDelete: remove,
      isSaving: updateTodoMutation.isPending,
      isDeleting: deleteTodoMutation.isPending,
      fieldErrors,
      serverError,
    },
  };
}
