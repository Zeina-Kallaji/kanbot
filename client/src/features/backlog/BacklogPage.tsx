import { useDeferredValue, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import { useQueries } from '@tanstack/react-query';
import { Alert, Box, Container, Paper, Typography } from '@mui/material';
import type {
  CreateSprintRequest,
  Sprint,
  StartSprintRequest,
  Todo,
  TodoPriority,
  TodoType,
  UpdateSprintRequest,
} from '../../types/api';
import { listTodos } from '../../api/todos';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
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

export default function BacklogPage() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const assistantActions = useAssistantActions();

  // Search and filters (BL-6)
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState<TodoPriority | ''>('');
  const [type, setType] = useState<TodoType | ''>('');
  const deferredSearch = useDeferredValue(search);
  const filtersActive = Boolean(search.trim() || priority || type);

  // Dialog state
  const [pageError, setPageError] = useState<string | null>(null);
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
    onError: setPageError,
  });

  if (!projectId) {
    return <ErrorState message="Project ID is missing from the URL." />;
  }

  const isLoading =
    allTodosQuery.isLoading ||
    filteredTodosQuery.isLoading ||
    sprintsQuery.isLoading ||
    sprintTodosQueries.some((query) => query.isLoading);
  if (isLoading) {
    return <LoadingSpinner message="Loading backlog..." />;
  }

  const loadError =
    allTodosQuery.error ??
    filteredTodosQuery.error ??
    sprintsQuery.error ??
    sprintTodosQueries.find((query) => query.error)?.error;
  if (loadError) {
    return (
      <ErrorState
        title="Failed to load backlog"
        message={loadError.message}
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
    setPageError(null);
    try {
      await createTodoMutation.mutateAsync({ projectId, data: { title } });
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Failed to create todo.');
      throw error;
    }
  }

  // Optimistic: the row disappears at once and comes back if the request fails.
  function handleConfirmDeleteTodo() {
    if (!todoToDelete) return;
    const todo = todoToDelete;
    setTodoToDelete(null);
    setPageError(null);
    deleteTodoMutation.mutate(
      { todoId: todo.id, projectId },
      {
        onError: (error) =>
          setPageError(error instanceof Error ? error.message : 'Failed to delete todo.'),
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
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Failed to delete sprint.');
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
        {pageError && (
          <Alert severity="error" onClose={() => setPageError(null)} sx={{ mb: 2 }}>
            {pageError}
          </Alert>
        )}

        <BacklogToolbar
          search={search}
          priority={priority}
          type={type}
          isSearching={filteredTodosQuery.isPlaceholderData || (filtersActive && search !== deferredSearch)}
          onSearchChange={setSearch}
          onPriorityChange={setPriority}
          onTypeChange={setType}
          onGenerateTodos={assistantActions.openGenerateTodos}
          onPlanSprint={assistantActions.openPlanSprint}
          onCreateSprint={() => setSprintDialog({ mode: 'create', sprint: null })}
        />

        {filtersActive && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Clear search and filters to reorder or drag todos between lists.
          </Alert>
        )}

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
              onMove={dnd.moveToList}
              onReorder={dnd.reorder}
              onDelete={setTodoToDelete}
              onEdit={(item) => setSprintDialog({ mode: 'edit', sprint: item })}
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
            onMove={dnd.moveToList}
            onReorder={dnd.reorder}
            onDelete={setTodoToDelete}
            onGenerateTodos={assistantActions.openGenerateTodos}
          />

          <DragOverlay>
            {dnd.activeDragTodo ? (
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'background.paper' }}>
                <Typography sx={{ fontWeight: 600 }}>{dnd.activeDragTodo.title}</Typography>
              </Paper>
            ) : null}
          </DragOverlay>
        </DndContext>

        <TodoDetailsDialog
          {...todoDetails.dialogProps}
          sprints={sprintOptions.map(({ id, name }) => ({ id, name }))}
        />

        <ConfirmDialog
          open={Boolean(todoToDelete)}
          title="Delete todo?"
          description={`Delete "${todoToDelete?.title ?? ''}"? This action cannot be undone.`}
          confirmText="Delete todo"
          onClose={() => setTodoToDelete(null)}
          onConfirm={handleConfirmDeleteTodo}
        />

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

        <ConfirmDialog
          open={Boolean(sprintToDelete)}
          title="Delete sprint?"
          description={`Delete ${sprintToDelete?.name ?? ''}? Its todos will be moved back to the backlog.`}
          confirmText="Delete sprint"
          loading={sprintMutations.remove.isPending}
          onClose={() => setSprintToDelete(null)}
          onConfirm={() => void handleDeleteSprint()}
        />
      </Container>
    </Box>
  );
}
