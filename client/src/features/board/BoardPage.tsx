import { useId, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowBackOutlined,
  AutoAwesomeOutlined,
  CheckCircleOutlined,
  DragIndicator,
  MoreVert,
  ReplayOutlined,
} from '@mui/icons-material';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import TodoLabels from '../../components/TodoLabels';
import type {
  CompleteSprintRequest,
  SprintSummary,
  Todo,
  TodoStatus,
  UpdateTodoRequest,
} from '../../types/api';
import { ApiError, fieldErrors as getFieldErrors } from '../../api/client';
import { useSprints } from '../../hooks/sprints/useSprints';
import { useSummarizeSprint } from '../../hooks/sprints/useSummarizeSprint';
import { useSprintBoard } from '../../hooks/sprints/useSprintBoard';
import { useSprintMutations } from '../../hooks/sprints/useSprintMutations';
import { useDeleteTodo } from '../../hooks/todos/useDeleteTodo';
import { useMoveTodo } from '../../hooks/todos/useMoveTodo';
import { useUpdateTodo } from '../../hooks/todos/useUpdateTodo';
import { toast } from '../../lib/toast';
import { pageHeaderButtonSx } from '../../components/layout/pageHeaderStyles';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorState from '../../components/ErrorState';
import TodoDetailsDialog from '../backlog/components/TodoDetailsDialog';
import CompleteSprintDialog from './CompleteSprintDialog';

const columns: { status: TodoStatus; label: string }[] = [
  { status: 'todo', label: 'To do' },
  { status: 'in_progress', label: 'In progress' },
  { status: 'in_review', label: 'In review' },
  { status: 'done', label: 'Done' },
];

const statusLabel = (status: TodoStatus) =>
  columns.find((column) => column.status === status)?.label ?? status;

function formatSprintDates(startDate: string | null, endDate: string | null) {
  const dateRange = startDate && endDate
    ? `${format(parseISO(startDate), 'MMM d')} – ${format(parseISO(endDate), 'MMM d')}`
    : startDate
      ? `Starts ${format(parseISO(startDate), 'MMM d')}`
      : endDate
        ? `Ends ${format(parseISO(endDate), 'MMM d')}`
        : 'No dates set';

  if (!endDate) return dateRange;
  const daysLeft = differenceInCalendarDays(parseISO(endDate), new Date());
  if (daysLeft > 0) return `${dateRange} · ${daysLeft} days left`;
  if (daysLeft === 0) return `${dateRange} · Ends today`;
  return `${dateRange} · ${Math.abs(daysLeft)} days overdue`;
}

interface BoardColumnProps {
  status: TodoStatus;
  label: string;
  todos: Todo[];
  children: React.ReactNode;
}

function BoardColumn({ status, label, todos, children }: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${status}`,
    data: { status, isColumn: true },
  });
  const points = todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0);

  return (
    <Paper
      ref={setNodeRef}
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        p: { xs: 1.5, sm: 2 },
        minWidth: 0,
        scrollSnapAlign: 'start',
        outline: isOver ? '2px solid' : 'none',
        outlineColor: 'primary.main',
        bgcolor: isOver ? 'custom.primarySoft' : 'background.paper',
        transition: 'background-color 120ms ease, outline-color 120ms ease',
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography variant="subtitle2" component="h2" sx={{ fontWeight: 700 }}>
          {label}
        </Typography>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            {points} pts
          </Typography>
          <Chip size="small" label={todos.length} aria-label={`${todos.length} todos`} />
        </Stack>
      </Stack>
      <SortableContext
        id={status}
        items={todos.map((todo) => todo.id)}
        strategy={verticalListSortingStrategy}
      >
        {children}
      </SortableContext>
    </Paper>
  );
}

interface TodoCardContentProps {
  todo: Todo;
  onOpen?: () => void;
  menu?: React.ReactNode;
}

function TodoCardContent({ todo, onOpen, menu }: TodoCardContentProps) {
  return (
    <CardContent sx={{ p: '12px !important', display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
      <DragIndicator aria-hidden="true" sx={{ color: 'text.disabled', flexShrink: 0, mt: 0.25 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">
          {todo.key}
        </Typography>
        {onOpen ? (
          <ButtonBase
            onClick={onOpen}
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
            sx={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              borderRadius: 0.5,
              my: 0.5,
              '&:hover .todo-title': { textDecoration: 'underline' },
              '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' },
            }}
          >
            <Typography className="todo-title" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
              {todo.title}
            </Typography>
          </ButtonBase>
        ) : (
          <Typography sx={{ my: 0.5, fontWeight: 600, overflowWrap: 'anywhere' }}>
            {todo.title}
          </Typography>
        )}
        <Stack direction="row" spacing={0.6} sx={{ flexWrap: 'wrap', gap: 1.75 }}>
          <TodoLabels type={todo.type} priority={todo.priority} />
          <Chip size="small" label={`${todo.storyPoints ?? 0} pts`} variant="outlined" />
        </Stack>
      </Box>
      {menu}
    </CardContent>
  );
}

interface BoardTodoCardProps {
  todo: Todo;
  onOpen: () => void;
  onMoveToStatus: (status: TodoStatus) => void;
}

function BoardTodoCard({ todo, onOpen, onMoveToStatus }: BoardTodoCardProps) {
  const menuId = useId();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: todo.id,
    data: { todo, status: todo.status },
  });

  const closeMenu = () => setAnchorEl(null);

  return (
    <Card
      ref={setNodeRef}
      variant="outlined"
      {...attributes}
      {...listeners}
      aria-roledescription="draggable todo"
      aria-label={`${todo.key}: ${todo.title}. Press space to pick up and move.`}
      sx={{
        minWidth: 0,
        flexShrink: 0,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'manipulation',
        opacity: isDragging ? 0.4 : 1,
        transform: CSS.Transform.toString(transform),
        transition,
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
      }}
    >
      <TodoCardContent
        todo={todo}
        onOpen={onOpen}
        menu={
          <>
            <IconButton
              size="small"
              aria-label={`Actions for ${todo.key}`}
              aria-controls={anchorEl ? menuId : undefined}
              aria-haspopup="true"
              aria-expanded={anchorEl ? 'true' : undefined}
              onPointerDown={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
              onClick={(event) => setAnchorEl(event.currentTarget)}
              sx={{ mt: -0.5, mr: -0.5 }}
            >
              <MoreVert fontSize="small" />
            </IconButton>
            <Menu
              id={menuId}
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={closeMenu}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <MenuItem
                onClick={() => {
                  closeMenu();
                  onOpen();
                }}
              >
                <ListItemText>Open details</ListItemText>
              </MenuItem>
              {columns
                .filter((column) => column.status !== todo.status)
                .map((column) => (
                  <MenuItem
                    key={column.status}
                    onClick={() => {
                      closeMenu();
                      onMoveToStatus(column.status);
                    }}
                  >
                    <ListItemText>Move to {column.label}</ListItemText>
                  </MenuItem>
                ))}
            </Menu>
          </>
        }
      />
    </Card>
  );
}

export default function BoardPage() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const sprintsQuery = useSprints(projectId);
  const summarizeMutation = useSummarizeSprint();
  const sprints = sprintsQuery.data?.sprints ?? [];
  const activeSprint = sprints.find((sprint) => sprint.status === 'active') ?? null;
  const boardQuery = useSprintBoard(activeSprint?.id ?? '');
  const mutations = useSprintMutations();
  const moveTodoMutation = useMoveTodo();
  const updateTodoMutation = useUpdateTodo();
  const deleteTodoMutation = useDeleteTodo();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // Touch: press-and-hold to drag so swiping still scrolls the board/page.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
  const [activeDragTodo, setActiveDragTodo] = useState<Todo | null>(null);
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [summaryPending, setSummaryPending] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryResult, setSummaryResult] = useState<{
    sprintId: string;
    summary: SprintSummary;
  } | null>(null);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsFieldErrors, setDetailsFieldErrors] =
    useState<Record<string, string>>({});

  if (!projectId) {
    return <ErrorState message="Project ID is missing from the URL." />;
  }
  if (sprintsQuery.isLoading) {
    return <LoadingSpinner message="Loading sprint..." />;
  }
  if (sprintsQuery.error) {
    return (
      <ErrorState
        title="Failed to load sprint"
        message={sprintsQuery.error.message}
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
          <Typography color="text.secondary" sx={{ mb: 2 }}>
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
    return <LoadingSpinner message="Loading sprint board..." />;
  }
  if (boardQuery.error) {
    return (
      <ErrorState
        title="Failed to load sprint board"
        message={boardQuery.error.message}
        onRetry={() => void boardQuery.refetch()}
      />
    );
  }
  if (!boardQuery.data) {
    return <ErrorState message="Sprint board data is unavailable." />;
  }

  const sprint = boardQuery.data.sprint;
  const board = boardQuery.data.columns;
  const isActiveSprint = sprint.status === 'active';
  const progress =
    sprint.stats.totalPoints > 0
      ? (sprint.stats.donePoints / sprint.stats.totalPoints) * 100
      : sprint.stats.totalTodos > 0
        ? (sprint.stats.doneTodos / sprint.stats.totalTodos) * 100
        : 0;
  const plannedSprints = sprints.filter((item) => item.status === 'planned');
  const currentSummary =
    summaryResult?.sprintId === sprint.id
      ? summaryResult.summary
      : sprint.summary?.source === 'ai'
        ? sprint.summary
        : null;

  async function handleUpdateTodo(data: UpdateTodoRequest) {
    if (!selectedTodo) return;
    setDetailsError(null);
    setDetailsFieldErrors({});
    try {
      await updateTodoMutation.mutateAsync({
        projectId,
        todoId: selectedTodo.id,
        data,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setDetailsFieldErrors(getFieldErrors(error));
        setDetailsError(error.details?.length ? null : error.message);
      } else {
        setDetailsError(
          error instanceof Error ? error.message : 'Failed to update todo.'
        );
      }
      throw error;
    }
  }

  async function handleCompleteSprint(data: CompleteSprintRequest) {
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

  async function handleSummarizeSprint(regenerate = false) {
    setSummaryError(null);
    if (currentSummary && !regenerate) {
      setSummaryDialogOpen(true);
      return;
    }

    setSummaryDialogOpen(true);
    setSummaryPending(true);
    try {
      const response = await summarizeMutation.mutateAsync({
        projectId,
        sprintId: sprint.id,
      });
      setSummaryResult({ sprintId: sprint.id, summary: response.summary });
    } catch (error) {
      setSummaryError(
        error instanceof Error ? error.message : 'Unable to summarize this sprint.'
      );
    } finally {
      setSummaryPending(false);
    }
  }

  function closeDetails() {
    setSelectedTodo(null);
    setDetailsError(null);
    setDetailsFieldErrors({});
  }

  async function handleDeleteTodo() {
    if (!selectedTodo) return;
    const todo = selectedTodo;
    closeDetails();
    try {
      await deleteTodoMutation.mutateAsync({ projectId, todoId: todo.id });
      toast.success(`${todo.key} deleted.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete todo.');
    }
  }

  async function moveTodo(todo: Todo, status: TodoStatus, position: number) {
    setBoardError(null);
    try {
      await moveTodoMutation.mutateAsync({
        projectId,
        todoId: todo.id,
        data: { sprintId: sprint.id, status, position },
      });
    } catch (error) {
      setBoardError(error instanceof Error ? error.message : 'Failed to move todo.');
    }
  }

  function handleMoveToStatus(todo: Todo, status: TodoStatus) {
    const position = board[status].filter((item) => item.id !== todo.id).length;
    void moveTodo(todo, status, position);
    toast.success(`${todo.key} moved to ${statusLabel(status)}.`);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragTodo(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const todo = active.data.current?.todo as Todo | undefined;
    const targetStatus = over.data.current?.status as TodoStatus | undefined;
    if (!todo || !targetStatus || !board[targetStatus]) return;

    const targetColumn = board[targetStatus].filter((item) => item.id !== todo.id);
    const overIndex = over.data.current?.isColumn
      ? -1
      : targetColumn.findIndex((item) => item.id === over.id);
    let position = overIndex < 0 ? targetColumn.length : overIndex;

    if (targetStatus === todo.status) {
      const oldIndex = board[targetStatus].findIndex((item) => item.id === todo.id);
      const newIndex = board[targetStatus].findIndex((item) => item.id === over.id);
      if (newIndex < 0 || newIndex === oldIndex) return;
      position = newIndex;
    }

    void moveTodo(todo, targetStatus, position);
  }

  const todoSprints = sprints.filter(
    (item) => item.status === 'planned' || item.status === 'active'
  );

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 3, md: 4 }, minWidth: 0 }}>
      <Stack spacing={2.5}>
        <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { sm: 'flex-start' }, justifyContent: 'space-between' }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={{ xs: 0.25, sm: 1.5 }}
                sx={{ alignItems: { sm: 'baseline' }, minWidth: 0 }}
              >
                <Typography variant="h6" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                  {sprint.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatSprintDates(sprint.startDate, sprint.endDate)}
                </Typography>
              </Stack>
              {sprint.goal && (
                <Typography variant="body2" sx={{ mt: 0.25, color: 'text.primary', overflowWrap: 'anywhere' }}>
                  Goal: {sprint.goal}
                </Typography>
              )}
            </Box>
            <Stack
              direction="row"
              sx={{
                flexShrink: 0,
                flexWrap: 'wrap',
                gap: 1,
                alignSelf: { xs: 'stretch', sm: 'auto' },
                '& > .MuiButton-root': { flex: { xs: '1 1 auto', sm: '0 0 auto' } },
              }}
            >
              <Button
                variant="outlined"
                size="small"
                startIcon={<AutoAwesomeOutlined />}
                onClick={() => void handleSummarizeSprint()}
                disabled={summaryPending}
                sx={{
                  minHeight: { xs: 40, sm: 42 },
                  px: 2,
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {summaryPending
                  ? 'Summarizing…'
                  : currentSummary
                    ? 'View summary'
                    : 'Summarize'}
              </Button>
              {isActiveSprint && (
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<CheckCircleOutlined />}
                  onClick={() => setCompleteDialogOpen(true)}
                  sx={{ ...pageHeaderButtonSx, whiteSpace: 'nowrap', color: 'common.white' }}
                >
                  Complete sprint
                </Button>
              )}
            </Stack>
          </Stack>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { sm: 'center' }, mt: 1.5 }}
          >
            <LinearProgress
              variant="determinate"
              value={progress}
              aria-label="Sprint progress"
              sx={{ flex: 1, height: 8, borderRadius: 4 }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: { sm: 'nowrap' } }}>
              {sprint.stats.donePoints} / {sprint.stats.totalPoints} pts
              {' · '}
              {sprint.stats.doneTodos} / {sprint.stats.totalTodos} todos done
            </Typography>
          </Stack>
        </Paper>

        {boardError && (
          <Alert severity="error" onClose={() => setBoardError(null)}>
            {boardError}
          </Alert>
        )}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={(event) => {
            const todo = event.active.data.current?.todo;
            setActiveDragTodo(todo && typeof todo === 'object' ? (todo as Todo) : null);
          }}
          onDragCancel={() => setActiveDragTodo(null)}
          onDragEnd={handleDragEnd}
          accessibility={{
            announcements: {
              onDragStart: ({ active }) =>
                `Picked up ${(active.data.current?.todo as Todo | undefined)?.key ?? 'todo'}.`,
              onDragOver: ({ over }) =>
                over?.data.current?.status
                  ? `Over ${statusLabel(over.data.current.status as TodoStatus)}.`
                  : 'Not over a column.',
              onDragEnd: ({ active, over }) =>
                over?.data.current?.status
                  ? `Dropped ${(active.data.current?.todo as Todo | undefined)?.key ?? 'todo'} in ${statusLabel(over.data.current.status as TodoStatus)}.`
                  : 'Dropped. No change.',
              onDragCancel: () => 'Move cancelled.',
            },
          }}
        >
          <Box
            tabIndex={0}
            role="region"
            aria-label="Sprint board columns"
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(1, minmax(0, 1fr))',
                sm: 'repeat(2, minmax(0, 1fr))',
                lg: 'repeat(4, minmax(0, 1fr))',
              },
              gridAutoRows: '1fr',
              gap: 1.5,
              alignItems: 'stretch',
              minWidth: 0,
            }}
          >
            {columns.map(({ status, label }) => (
              <BoardColumn
                key={status}
                status={status}
                label={label}
                todos={board[status]}
              >
                <Stack spacing={2} sx={{ flex: 1, minHeight: 200 }}>
                  {board[status].map((todo) => (
                    <BoardTodoCard
                      key={todo.id}
                      todo={todo}
                      onOpen={() => setSelectedTodo(todo)}
                      onMoveToStatus={(target) => handleMoveToStatus(todo, target)}
                    />
                  ))}
                  {board[status].length === 0 && (
                    <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
                      No todos
                    </Typography>
                  )}
                </Stack>
              </BoardColumn>
            ))}
          </Box>
          <DragOverlay>
            {activeDragTodo ? (
              <Card
                variant="outlined"
                sx={{ cursor: 'grabbing', boxShadow: 6, transform: 'rotate(2deg)' }}
              >
                <TodoCardContent todo={activeDragTodo} />
              </Card>
            ) : null}
          </DragOverlay>
        </DndContext>
      </Stack>

      <TodoDetailsDialog
        open={Boolean(selectedTodo)}
        todo={selectedTodo}
        sprints={todoSprints.map(({ id, name }) => ({ id, name }))}
        onClose={closeDetails}
        onSave={handleUpdateTodo}
        onDelete={handleDeleteTodo}
        isSaving={updateTodoMutation.isPending}
        isDeleting={deleteTodoMutation.isPending}
        fieldErrors={detailsFieldErrors}
        serverError={detailsError}
      />
      <CompleteSprintDialog
        open={isActiveSprint && completeDialogOpen}
        sprint={sprint}
        plannedSprints={plannedSprints}
        isSaving={mutations.complete.isPending}
        onClose={() => setCompleteDialogOpen(false)}
        onSubmit={handleCompleteSprint}
      />
      <Dialog
        open={summaryDialogOpen}
        onClose={() => setSummaryDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>{sprint.name} summary</DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ pt: 1 }}>
            {summaryPending && (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <CircularProgress size={20} />
                <Typography color="text.secondary">Generating sprint summary…</Typography>
              </Stack>
            )}
            {summaryError && (
              <Alert
                severity="error"
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => void handleSummarizeSprint(true)}
                  >
                    Try again
                  </Button>
                }
              >
                {summaryError}
              </Alert>
            )}
            {currentSummary && (
              <>
                <Typography variant="caption" color="text.secondary">
                  Generated {new Date(currentSummary.generatedAt).toLocaleString()}
                  {currentSummary.source === 'mock' ? ' · Mock AI' : ''}
                </Typography>
                <Box sx={{ '& p': { my: 1 }, '& ul, & ol': { pl: 3 } }}>
                  <ReactMarkdown>{currentSummary.content}</ReactMarkdown>
                </Box>
              </>
            )}
            <Typography variant="caption" color="text.secondary">
              AI can make mistakes. Review before sharing or acting on this summary.
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
          <Button
            startIcon={summaryPending ? <CircularProgress size={16} /> : <ReplayOutlined />}
            onClick={() => void handleSummarizeSprint(true)}
            disabled={summaryPending}
          >
            Regenerate
          </Button>
          <Button onClick={() => setSummaryDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
