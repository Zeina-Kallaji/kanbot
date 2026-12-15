import { useDeferredValue, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import { useQueries } from '@tanstack/react-query';
import { Alert, Box, Button, Container, Paper, Stack, Typography } from '@mui/material';
import type {
  CreateSprintRequest,
  Sprint,
  StartSprintRequest,
  Todo,
  UpdateSprintRequest,
} from '../../types/api';
import { listTodos } from '../../api/todos';
import ConfirmDialog from '../../components/ConfirmDialog';
import { SprintPreview, TodoPreview } from '../../components/ConfirmPreviews';
import { BacklogSkeleton } from '../../components/Skeletons';
import { PointsBadge, PriorityBadge, TypeBadge } from '../../components/TodoLabels';
import { toast } from '../../lib/toast';
import { TODO_PRIORITIES, TODO_TYPES } from '../../types/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import ErrorState from '../../components/ErrorState';
import { useSprints } from '../../hooks/sprints/useSprints';
import { useSprintMutations } from '../../hooks/sprints/useSprintMutations';
import { useCreateTodo } from '../../hooks/todos/useCreateTodo';
import { useDeleteTodo } from '../../hooks/todos/useDeleteTodo';
import { todoKeys } from '../../hooks/todos/todoKeys';
import { useTodoDetails } from '../../hooks/todos/useTodoDetails';
import { useTodos } from '../../hooks/todos/useTodos';
import { useDndSensors } from '../../hooks/useDndSensors';
import { nextSprintName } from '../../lib/sprintFormat';
import { useAssistantActions } from '../ai/AssistantContext';
import BacklogHeader from './components/BacklogHeader';
import BacklogSection from './components/BacklogSection';
import BacklogToolbar from './components/BacklogToolbar';
import SprintDialog from './components/SprintDialog';
import SprintSection from './components/SprintSection';
import TodoDetailsDialog from './components/TodoDetailsDialog';
import { useBacklogDnd } from './useBacklogDnd';

type SprintDialogMode = 'create' | 'edit' | 'start';

const sumPoints = (todos: Todo[]) =>
  todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0);

function usePlannedSprintTodos(projectId: string, sprints: Sprint[]) {
  return useQueries({
    queries: sprints.map((sprint) => ({
      queryKey: todoKeys.list(projectId, { sprintId: sprint.id }),
      queryFn: () => listTodos(projectId, { sprintId: sprint.id }),
      enabled: Boolean(projectId),
    })),
  });
}

function sprintDeleteText(todoCount: number): string {
  if (todoCount === 0) return "It has no todos, so nothing else changes.";
  return todoCount === 1
    ? 'Its todo is safe. It goes back to the backlog.'
    : `Its ${todoCount} todos are safe. They go back to the backlog.`;
}

export default function BacklogPage() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const assistantActions = useAssistantActions();

  useDocumentTitle('Backlog');

  // Search and filters (BL-6), kept in the URL so the view can be shared: ?q=&priority=&type=
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const priorityParam = searchParams.get('priority');
  const typeParam = searchParams.get('type');
  const priority = TODO_PRIORITIES.find((value) => value === priorityParam) ?? '';
  const type = TODO_TYPES.find((value) => value === typeParam) ?? '';
  const updateParams = (change: (params: URLSearchParams) => void) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        change(next);
        return next;
      },
      { replace: true }
    );
  const setParam = (key: string, value: string) =>
    updateParams((params) => (value ? params.set(key, value) : params.delete(key)));
  const clearFilters = () => updateParams((params) => ['q', 'priority', 'type'].forEach((key) => params.delete(key)));
  const deferredSearch = useDeferredValue(search);
  const filtersActive = Boolean(search.trim() || priority || type);

  // Dialog state
  const [todoToDelete, setTodoToDelete] = useState<Todo | null>(null);
  const [sprintDialog, setSprintDialog] = useState<{ mode: SprintDialogMode; sprint: Sprint | null } | null>(null);
  const [sprintToDelete, setSprintToDelete] = useState<Sprint | null>(null);

  // Data
  const allTodosQuery = useTodos(projectId, { sprintId: 'backlog' });
  const filteredTodosQuery = useTodos(projectId, {
    sprintId: 'backlog',
    search: deferredSearch || undefined,
    priority: priority || undefined,
    type: type || undefined,
  });
  const sprintsQuery = useSprints(projectId);
  const allSprints = sprintsQuery.data?.sprints ?? [];
  const plannedSprints = allSprints.filter((sprint) => sprint.status === 'planned');
  const sprintOptions = allSprints.filter(
    (sprint) => sprint.status === 'planned' || sprint.status === 'active'
  );
  const sprintTodosQueries = usePlannedSprintTodos(projectId, plannedSprints);
  const sprintTodosById = new Map(
    plannedSprints.map((sprint, index) => [sprint.id, sprintTodosQueries[index]?.data?.todos ?? []])
  );
  const allTodos = allTodosQuery.data?.todos ?? [];
  const visibleTodos = filteredTodosQuery.data?.todos ?? [];

  // Mutations
  const createTodoMutation = useCreateTodo();
  const deleteTodoMutation = useDeleteTodo();
  const sprintMutations = useSprintMutations();
  const todoDetails = useTodoDetails(projectId);
  const sensors = useDndSensors();
  const dnd = useBacklogDnd({
    projectId,
    backlogTodos: allTodos,
    sprintTodosById,
    sprints: allSprints,
    disabled: filtersActive,
    onError: (message, retry) => toast.error(message, { action: { label: 'Retry', onClick: retry } }),
    onMoved: (todo, sprintId, undo) => {
      const target = sprintId ? (allSprints.find((sprint) => sprint.id === sprintId)?.name ?? 'the sprint') : 'the backlog';
      toast.success(`${todo.key} moved to ${target}.`, { action: { label: 'Undo', onClick: undo } });
    },
  });

  if (!projectId) {
    return <ErrorState message="Project ID is missing from the URL." />;
  }

  const isLoading =
    allTodosQuery.isLoading ||
    filteredTodosQuery.isLoading ||
    sprintsQuery.isLoading ||
    sprintTodosQueries.some((query) => query.isLoading);

  const loadError =
    allTodosQuery.error ??
    filteredTodosQuery.error ??
    sprintsQuery.error ??
    sprintTodosQueries.find((query) => query.error)?.error;
  if (loadError) {
    return (
      <ErrorState
        title="Couldn't load the backlog"
        message={loadError.message}
        showProjectsLink
        onRetry={() => {
          void allTodosQuery.refetch();
          void filteredTodosQuery.refetch();
          void sprintsQuery.refetch();
          sprintTodosQueries.forEach((query) => void query.refetch());
        }}
      />
    );
  }

  const totalPoints = sumPoints(allTodos);

  async function handleCreateTodo(title: string) {
    try {
      await createTodoMutation.mutateAsync({ projectId, data: { title } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create todo.');
      throw error;
    }
  }

  // Optimistic: the row disappears at once and comes back if the request fails.
  function handleConfirmDeleteTodo() {
    if (!todoToDelete) return;
    const todo = todoToDelete;
    setTodoToDelete(null);
    deleteTodoMutation.mutate(
      { todoId: todo.id, projectId },
      {
        onSuccess: () => toast.success(`${todo.key} deleted.`),
        onError: (error) => toast.error(error instanceof Error ? error.message : 'Failed to delete todo.'),
      }
    );
  }

  const closeSprintDialog = () => setSprintDialog(null);

  async function handleCreateSprint(data: CreateSprintRequest) {
    await sprintMutations.create.mutateAsync({
      projectId,
      data: { ...data, name: data.name?.trim() || nextSprintName(allSprints) },
    });
  }

  async function handleEditSprint(data: UpdateSprintRequest) {
    if (!sprintDialog?.sprint) return;
    await sprintMutations.update.mutateAsync({ projectId, sprintId: sprintDialog.sprint.id, data });
  }

  async function handleStartSprint(data: StartSprintRequest) {
    if (!sprintDialog?.sprint) return;
    await sprintMutations.start.mutateAsync({ projectId, sprintId: sprintDialog.sprint.id, data });
    navigate(`/projects/${projectId}/board`);
  }

  async function handleDeleteSprint() {
    if (!sprintToDelete) return;
    try {
      await sprintMutations.remove.mutateAsync({ projectId, sprintId: sprintToDelete.id });
      toast.success(`${sprintToDelete.name} deleted.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete sprint.');
    } finally {
      setSprintToDelete(null);
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <BacklogHeader
        totalTasks={allTodos.length}
        totalPoints={totalPoints}
        onAskAI={assistantActions.openAssistant}
      />

      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3, md: 4 } }}>
        <BacklogToolbar
          search={search}
          priority={priority}
          type={type}
          isSearching={filteredTodosQuery.isPlaceholderData || (filtersActive && search !== deferredSearch)}
          onSearchChange={(value) => setParam('q', value)}
          onPriorityChange={(value) => setParam('priority', value)}
          onTypeChange={(value) => setParam('type', value)}
          onGenerateTodos={assistantActions.openGenerateTodos}
          onPlanSprint={assistantActions.openPlanSprint}
          onCreateSprint={() => setSprintDialog({ mode: 'create', sprint: null })}
        />

        {filtersActive && !isLoading && (
          <Alert
            severity="info"
            sx={{ mb: 2 }}
            action={
              <Button size="small" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          >
            <span role="status">
              {visibleTodos.length} of {allTodos.length} backlog todos match. Clear the filters to drag and reorder.
            </span>
          </Alert>
        )}

        {isLoading ? (
          <BacklogSkeleton />
        ) : (
        <DndContext sensors={sensors} {...dnd.dndContextProps}>
          {plannedSprints.map((sprint) => (
            <SprintSection
              key={sprint.id}
              sprint={sprint}
              todos={sprintTodosById.get(sprint.id) ?? []}
              activeSprintExists={allSprints.some((item) => item.status === 'active')}
              isDraggable={!filtersActive}
              sprints={sprintOptions}
              onTodoClick={todoDetails.open}
              onMove={(todo, sprintId) => void dnd.moveToList(todo, sprintId)}
              onReorder={dnd.reorder}
              onDelete={setTodoToDelete}
              onEdit={(item) => setSprintDialog({ mode: 'edit', sprint: item })}
              onDeleteSprint={setSprintToDelete}
              onStart={(item) => setSprintDialog({ mode: 'start', sprint: item })}
            />
          ))}

          <BacklogSection
            allTodos={allTodos}
            visibleTodos={visibleTodos}
            totalPoints={totalPoints}
            isDraggable={!filtersActive}
            sprints={sprintOptions}
            isCreating={createTodoMutation.isPending}
            onCreate={handleCreateTodo}
            onTodoClick={todoDetails.open}
            onMove={(todo, sprintId) => void dnd.moveToList(todo, sprintId)}
            onReorder={dnd.reorder}
            onDelete={setTodoToDelete}
            onGenerateTodos={assistantActions.openGenerateTodos}
          />

          <DragOverlay>
            {dnd.activeDragTodo ? (
              <Paper
                variant="outlined"
                sx={{
                  px: 2,
                  height: 48,
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'grabbing',
                  bgcolor: 'background.paper',
                  boxShadow: '0 16px 32px -8px rgba(16,24,40,.3)',
                }}
              >
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, width: '100%', minWidth: 0 }}>
                  <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 500 }}>
                    {dnd.activeDragTodo.key}
                  </Typography>
                  <Typography noWrap sx={{ fontWeight: 500, flex: 1, minWidth: 0 }}>
                    {dnd.activeDragTodo.title}
                  </Typography>
                  <TypeBadge type={dnd.activeDragTodo.type} />
                  <PriorityBadge priority={dnd.activeDragTodo.priority} />
                  <PointsBadge points={dnd.activeDragTodo.storyPoints} />
                </Stack>
              </Paper>
            ) : null}
          </DragOverlay>
        </DndContext>
        )}

        <TodoDetailsDialog
          {...todoDetails.dialogProps}
          sprints={sprintOptions.map(({ id, name }) => ({ id, name }))}
        />

        {todoToDelete && (
          <ConfirmDialog
            open
            title="Delete this todo?"
            description="It will be gone for good. You can't undo this."
            preview={<TodoPreview todo={todoToDelete} />}
            confirmText="Delete todo"
            onClose={() => setTodoToDelete(null)}
            onConfirm={handleConfirmDeleteTodo}
          />
        )}

        {sprintDialog?.mode === 'create' && (
          <SprintDialog
            mode="create"
            open
            isSaving={sprintMutations.create.isPending}
            onClose={closeSprintDialog}
            onSubmit={handleCreateSprint}
          />
        )}
        {sprintDialog?.mode === 'edit' && sprintDialog.sprint && (
          <SprintDialog
            mode="edit"
            open
            sprint={sprintDialog.sprint}
            isSaving={sprintMutations.update.isPending}
            onClose={closeSprintDialog}
            onDelete={() => {
              setSprintToDelete(sprintDialog.sprint);
              closeSprintDialog();
            }}
            onSubmit={handleEditSprint}
          />
        )}
        {sprintDialog?.mode === 'start' && sprintDialog.sprint && (
          <SprintDialog
            mode="start"
            open
            sprint={sprintDialog.sprint}
            isSaving={sprintMutations.start.isPending}
            onClose={closeSprintDialog}
            onSubmit={handleStartSprint}
          />
        )}

        {sprintToDelete && (
          <ConfirmDialog
            open
            title={`Delete ${sprintToDelete.name}?`}
            description={sprintDeleteText(sprintTodosById.get(sprintToDelete.id)?.length ?? 0)}
            preview={
              <SprintPreview
                name={sprintToDelete.name}
                todoKeys={(sprintTodosById.get(sprintToDelete.id) ?? []).map((todo) => todo.key)}
              />
            }
            confirmText="Delete sprint"
            loading={sprintMutations.remove.isPending}
            onClose={() => setSprintToDelete(null)}
            onConfirm={() => void handleDeleteSprint()}
          />
        )}
      </Container>
    </Box>
  );
}
