import { Fragment, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  DndContext,
  DragOverlay,
  type Announcements,
  type DragEndEvent,
  type DragMoveEvent,
} from '@dnd-kit/core';
import { Box, Button, Card, Container, Paper, Stack, Typography, useMediaQuery } from '@mui/material';
import { ArrowBackOutlined } from '@mui/icons-material';
import type { CompleteSprintRequest, Todo, TodoStatus } from '../../types/api';
import { useSprints } from '../../hooks/sprints/useSprints';
import { useSprintBoard } from '../../hooks/sprints/useSprintBoard';
import { useSprintMutations } from '../../hooks/sprints/useSprintMutations';
import { useSprintSummary } from '../../hooks/sprints/useSprintSummary';
import { useMoveTodo } from '../../hooks/todos/useMoveTodo';
import { useTodoDetails } from '../../hooks/todos/useTodoDetails';
import { useDndSensors } from '../../hooks/useDndSensors';
import { BOARD_COLUMNS, TODO_STATUS_LABELS } from '../../lib/labels';
import { toast } from '../../lib/toast';
import { BoardSkeleton } from '../../components/Skeletons';
import ErrorState from '../../components/ErrorState';
import TodoDetailsDialog from '../backlog/components/TodoDetailsDialog';
import CompleteSprintDialog from './CompleteSprintDialog';
import { DROPPING_CLASS, boardCollisionDetection, dropAnimation, getDropTarget } from './boardDnd';
import { canMoveTo, nextStatuses, placeTodo, type Placement } from './boardFlow';
import BoardColumn, { type ColumnDropState } from './components/BoardColumn';
import BoardTodoCard, { TodoCardContent } from './components/BoardTodoCard';
import SprintBoardHeader from './components/SprintBoardHeader';
import SprintSummaryDialog from './components/SprintSummaryDialog';

const todoKey = (data: unknown) =>
  (data as { todo?: Todo } | undefined)?.todo?.key ?? 'todo';
const isBlockedMove = (active: unknown, over: unknown) => {
  const from = (active as { todo?: Todo } | undefined)?.todo?.status;
  const to = (over as { status?: TodoStatus } | undefined)?.status;
  return Boolean(from && to && !canMoveTo(from, to));
};
const columnLabel = (data: unknown) => {
  const status = (data as { status?: TodoStatus } | undefined)?.status;
  return status ? TODO_STATUS_LABELS[status] : null;
};

/** Screen reader messages while dragging cards with the keyboard or pointer. */
const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${todoKey(active.data.current)}.`,
  onDragOver: ({ active, over }) => {
    const label = columnLabel(over?.data.current);
    if (isBlockedMove(active.data.current, over?.data.current)) {
      return `Over ${label}. Can't drop here: todos move one column at a time.`;
    }
    return label ? `Over ${label}.` : 'Not over a column.';
  },
  onDragEnd: ({ active, over }) => {
    const label = columnLabel(over?.data.current);
    if (isBlockedMove(active.data.current, over?.data.current)) return 'Not moved. Todos move one column at a time.';
    return label ? `Dropped ${todoKey(active.data.current)} in ${label}.` : 'Dropped. No change.';
  },
  onDragCancel: () => 'Move cancelled.',
};

export default function BoardPage() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  useDocumentTitle('Active sprint');
  const navigate = useNavigate();
  const sprintsQuery = useSprints(projectId);
  const sprints = sprintsQuery.data?.sprints ?? [];
  const activeSprint = sprints.find((sprint) => sprint.status === 'active') ?? null;
  const boardQuery = useSprintBoard(activeSprint?.id ?? '');
  const sprint = boardQuery.data?.sprint ?? null;
  const mutations = useSprintMutations();
  const moveTodoMutation = useMoveTodo();
  const todoDetails = useTodoDetails(projectId);
  const summary = useSprintSummary(projectId, sprint);
  const sensors = useDndSensors();
  const [activeDragTodo, setActiveDragTodo] = useState<Todo | null>(null);
  /** Slot under the dragged card, when it is over another column. */
  const [dropSlot, setDropSlot] = useState<{ status: TodoStatus; position: number; height: number } | null>(null);
  const [overStatus, setOverStatus] = useState<TodoStatus | null>(null);
  /** A move being saved: shown at once, so the dropped card glides straight to its new place. */
  const [pendingMove, setPendingMove] = useState<Placement | null>(null);
  const [landedId, setLandedId] = useState<string | null>(null);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);

  if (!projectId) {
    return <ErrorState message="Project ID is missing from the URL." />;
  }
  if (sprintsQuery.isLoading) {
    return <BoardSkeleton />;
  }
  if (sprintsQuery.error) {
    return (
      <ErrorState
        title="Couldn't load the sprint"
        message={sprintsQuery.error.message}
        showProjectsLink
        onRetry={() => void sprintsQuery.refetch()}
      />
    );
  }
  if (!activeSprint) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 4 }, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ mb: 1, fontWeight: 700 }}>
            No active sprint
          </Typography>
          <Typography color="textSecondary" sx={{ mb: 2 }}>
            Plan and start a sprint from the backlog to use the board.
          </Typography>
          <Button
            variant="contained"
            startIcon={<ArrowBackOutlined />}
            onClick={() => navigate(`/projects/${projectId}/backlog`)}
          >
            Go to backlog
          </Button>
        </Paper>
      </Container>
    );
  }
  if (boardQuery.isLoading) {
    return <BoardSkeleton />;
  }
  if (boardQuery.error) {
    return (
      <ErrorState
        title="Couldn't load the board"
        message={boardQuery.error.message}
        showProjectsLink
        onRetry={() => void boardQuery.refetch()}
      />
    );
  }
  if (!boardQuery.data || !sprint) {
    return <ErrorState message="Sprint board data is unavailable." />;
  }

  const board = pendingMove
    ? placeTodo(boardQuery.data.columns, pendingMove)
    : boardQuery.data.columns;
  const plannedSprints = sprints.filter((item) => item.status === 'planned');
  const todoSprints = sprints
    .filter((item) => item.status === 'planned' || item.status === 'active')
    .map(({ id, name }) => ({ id, name }));

  async function handleCompleteSprint(data: CompleteSprintRequest) {
    if (!sprint) return;
    const response = await mutations.complete.mutateAsync({
      projectId,
      sprintId: sprint.id,
      data,
    });
    setCompleteDialogOpen(false);
    if (response.summaryError) {
      toast.error(response.summaryError);
    }
    navigate(
      data.generateAiSummary
        ? `/projects/${projectId}/sprints/${sprint.id}`
        : `/projects/${projectId}/backlog`
    );
  }

  function handleSummarize() {
    setSummaryDialogOpen(true);
    if (!summary.summary) summary.generate();
  }

  /** Resolves to whether the server accepted the move. */
  async function moveTodo(todo: Todo, status: TodoStatus, position: number): Promise<boolean> {
    if (!sprint) return false;
    const placement: Placement = { todo, status, position };
    setPendingMove(placement);
    setLandedId(todo.id);
    try {
      await moveTodoMutation.mutateAsync({
        projectId,
        todoId: todo.id,
        data: { sprintId: sprint.id, status, position },
      });
      return true;
    } catch (error) {
      // The card is already back in its old column.
      toast.error(`Couldn't move ${todo.key}`, {
        description: error instanceof Error ? error.message : undefined,
        action: { label: 'Retry', onClick: () => void moveTodo(todo, status, position) },
      });
      return false;
    } finally {
      // The cache has the result by now. Keep a newer move, if there is one.
      setPendingMove((current) => (current === placement ? null : current));
    }
  }

  async function handleMoveToStatus(todo: Todo, status: TodoStatus) {
    const position = board[status].filter((item) => item.id !== todo.id).length;
    const previousPosition = board[todo.status].findIndex((item) => item.id === todo.id);
    if (!(await moveTodo(todo, status, position))) return;
    toast.success(`${todo.key} moved to ${TODO_STATUS_LABELS[status]}.`, {
      action: { label: 'Undo', onClick: () => void moveTodo(todo, todo.status, Math.max(previousPosition, 0)) },
    });
  }

  function resetDrag() {
    setActiveDragTodo(null);
    setDropSlot(null);
    setOverStatus(null);
  }

  function handleDragMove(event: DragMoveEvent) {
    const target = getDropTarget(board, event);
    setOverStatus(target?.status ?? null);
    if (!target?.allowed || target.status === target.todo.status) {
      setDropSlot(null);
      return;
    }
    const { status, position } = target;
    const height = event.active.rect.current.initial?.height ?? 120;
    // Same slot, same state: no render on every pixel.
    setDropSlot((slot) =>
      slot?.status === status && slot.position === position ? slot : { status, position, height }
    );
  }

  function handleDragEnd(event: DragEndEvent) {
    resetDrag();
    const target = getDropTarget(board, event);
    if (!target) return;
    const { todo, status, position, allowed } = target;

    if (!allowed) {
      const options = nextStatuses(todo.status).map((next) => TODO_STATUS_LABELS[next]).join(' or ');
      toast.info('Todos move one column at a time.', {
        description: `${todo.key} can go to ${options} next.`,
      });
      return;
    }
    if (status === todo.status && board[status][position]?.id === todo.id) return;

    void moveTodo(todo, status, position);
  }

  function columnDropState(status: TodoStatus): ColumnDropState {
    if (!activeDragTodo) return 'idle';
    if (!canMoveTo(activeDragTodo.status, status)) return 'blocked';
    return overStatus === status ? 'over' : 'available';
  }

  const overBlocked = Boolean(
    activeDragTodo && overStatus && !canMoveTo(activeDragTodo.status, overStatus)
  );

  const slot = dropSlot && (
    <Box
      aria-hidden="true"
      data-testid="drop-slot"
      sx={{
        height: dropSlot.height,
        flexShrink: 0,
        border: '2px dashed',
        borderColor: 'primary.main',
        borderRadius: 1.5,
        '@keyframes board-slot-in': { from: { opacity: 0, transform: 'scale(.96)' } },
        animation: 'board-slot-in 180ms ease-out',
      }}
    />
  );

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 3, md: 4 }, minWidth: 0 }}>
      <Stack spacing={2.5}>
        <SprintBoardHeader
          sprint={sprint}
          hasSummary={Boolean(summary.summary)}
          isSummarizing={summary.isPending}
          onSummarize={handleSummarize}
          onComplete={() => setCompleteDialogOpen(true)}
        />

        <DndContext
          sensors={sensors}
          collisionDetection={boardCollisionDetection}
          onDragStart={(event) => {
            const todo = event.active.data.current?.todo;
            setLandedId(null);
            setActiveDragTodo(todo && typeof todo === 'object' ? (todo as Todo) : null);
          }}
          onDragMove={handleDragMove}
          onDragOver={handleDragMove}
          onDragCancel={resetDrag}
          onDragEnd={handleDragEnd}
          accessibility={{ announcements }}
        >
          <Box
            tabIndex={0}
            role="region"
            aria-label="Sprint board columns"
            sx={{
              display: 'grid',
              // Phones and tablets: swipe between columns. Desktop: all four side by side.
              gridAutoFlow: { xs: 'column', lg: 'row' },
              gridAutoColumns: { xs: 'minmax(280px, 82%)', sm: 'minmax(300px, 46%)' },
              gridTemplateColumns: { lg: 'repeat(4, minmax(0, 1fr))' },
              overflowX: { xs: 'auto', lg: 'visible' },
              scrollSnapType: { xs: 'x mandatory', lg: 'none' },
              scrollPaddingInline: 12,
              gap: 1.5,
              // Every column is as tall as the longest one.
              alignItems: 'stretch',
              minWidth: 0,
              pb: { xs: 1, lg: 0 },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'custom.focus', outlineOffset: 4, borderRadius: 1 },
            }}
          >
            {BOARD_COLUMNS.map(({ status, label }) => (
              <BoardColumn key={status} status={status} label={label} todos={board[status]} dropState={columnDropState(status)}>
                <Stack spacing={1.25} sx={{ minHeight: 120 }}>
                  {board[status].map((todo, index) => (
                    <Fragment key={todo.id}>
                      {dropSlot?.status === status && dropSlot.position === index && slot}
                      <BoardTodoCard
                        todo={todo}
                        justLanded={landedId === todo.id}
                        reduceMotion={reduceMotion}
                        onOpen={() => todoDetails.open(todo)}
                        onMoveToStatus={(target) => void handleMoveToStatus(todo, target)}
                      />
                    </Fragment>
                  ))}
                  {dropSlot?.status === status && dropSlot.position >= board[status].length && slot}
                  {board[status].length === 0 && dropSlot?.status !== status && (
                    <Box
                      sx={{
                        border: '1px dashed',
                        borderColor: 'custom.borderStrong',
                        borderRadius: 1.5,
                        py: 3,
                        px: 2,
                        textAlign: 'center',
                      }}
                    >
                      <Typography variant="body2">Drop a todo here</Typography>
                    </Box>
                  )}
                </Stack>
              </BoardColumn>
            ))}
          </Box>
          <DragOverlay dropAnimation={reduceMotion ? null : dropAnimation}>
            {activeDragTodo ? (
              // Plain wrapper: dnd-kit measures it, and a tilted card would land off target.
              <Box>
                <Card
                  variant="outlined"
                  sx={{
                    cursor: overBlocked ? 'not-allowed' : 'grabbing',
                    boxShadow: '0 16px 32px -8px rgba(16,24,40,.3)',
                    // Lifts off the board, and straightens up again while it lands.
                    transform: overBlocked ? 'scale(.98)' : 'rotate(2deg) scale(1.03)',
                    opacity: overBlocked ? 0.75 : 1,
                    transition: 'transform 180ms ease, box-shadow 180ms ease, opacity 180ms ease',
                    '@keyframes board-card-lift': { from: { transform: 'none', boxShadow: 'none' } },
                    animation: 'board-card-lift 180ms ease-out',
                    [`.${DROPPING_CLASS} &`]: { transform: 'none', boxShadow: 'none', opacity: 1 },
                    '@media (prefers-reduced-motion: reduce)': { transform: 'none' },
                  }}
                >
                  <TodoCardContent todo={activeDragTodo} />
                </Card>
              </Box>
            ) : null}
          </DragOverlay>
        </DndContext>
      </Stack>

      <TodoDetailsDialog {...todoDetails.dialogProps} sprints={todoSprints} />
      <CompleteSprintDialog
        open={sprint.status === 'active' && completeDialogOpen}
        sprint={sprint}
        plannedSprints={plannedSprints}
        unfinishedTodos={[...board.todo, ...board.in_progress, ...board.in_review]}
        isSaving={mutations.complete.isPending}
        onClose={() => setCompleteDialogOpen(false)}
        onSubmit={handleCompleteSprint}
      />
      <SprintSummaryDialog
        open={summaryDialogOpen}
        sprint={sprint}
        summary={summary.summary}
        isPending={summary.isPending}
        error={summary.error}
        onRegenerate={summary.generate}
        onClose={() => setSummaryDialogOpen(false)}
      />
    </Container>
  );
}
