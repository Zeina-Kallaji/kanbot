import {
  Alert,
  Box,
  ButtonBase,
  Button,
  Chip,
  CircularProgress,
  Container,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { AutoAwesomeOutlined, ReplayOutlined } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import ErrorState from '../../components/ErrorState';
import LoadingSpinner from '../../components/LoadingSpinner';
import TodoLabels from '../../components/TodoLabels';
import { useSprintBoard } from '../../hooks/sprints/useSprintBoard';
import { useSprintSummary } from '../../hooks/sprints/useSprintSummary';
import { useSprints } from '../../hooks/sprints/useSprints';
import { SPRINT_STATUS_LABELS, TODO_STATUS_LABELS } from '../../lib/labels';
import { formatSprintDates } from '../../lib/sprintFormat';
import type { Sprint } from '../../types/api';
import { TODO_STATUSES } from '../../types/api';
import SprintSummaryContent from './components/SprintSummaryContent';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

function buildStats(sprint: Sprint) {
  const totalTodos = sprint.stats.totalTodos;
  const doneTodos = sprint.stats.doneTodos;
  const totalPoints = sprint.stats.totalPoints;
  const donePoints = sprint.stats.donePoints;
  const carriedOver = sprint.completedStats?.carriedOver ?? 0;
  const completion = totalTodos > 0 ? Math.round((doneTodos / totalTodos) * 100) : 0;

  return {
    totalTodos,
    doneTodos,
    totalPoints,
    donePoints,
    carriedOver,
    completion,
  };
}

export default function SprintsPage() {
  const navigate = useNavigate();
  const { projectId = '', sprintId } = useParams<{ projectId: string; sprintId?: string }>();
  useDocumentTitle('Sprints');

  const sprintsQuery = useSprints(projectId);
  const sprints = sprintsQuery.data?.sprints ?? [];

  const selectedSprint = sprintId
    ? sprints.find((sprint) => sprint.id === sprintId) ?? sprints[0] ?? null
    : sprints[0] ?? null;

  const boardQuery = useSprintBoard(selectedSprint?.id ?? '');
  const currentSprint =
    selectedSprint && boardQuery.data?.sprint.id === selectedSprint.id
      ? boardQuery.data.sprint
      : selectedSprint;
  const summary = useSprintSummary(projectId, currentSprint);

  const handleSelectSprint = (nextSprint: Sprint) => {
    navigate(`/projects/${projectId}/sprints/${nextSprint.id}`);
  };

  if (!projectId) {
    return <ErrorState message="Project ID is missing from the URL." />;
  }

  if (sprintsQuery.isLoading) {
    return <LoadingSpinner message="Loading sprints..." />;
  }

  if (sprintsQuery.error) {
    return (
      <ErrorState
        title="Failed to load sprints"
        message={sprintsQuery.error.message}
        onRetry={() => void sprintsQuery.refetch()}
      />
    );
  }

  if (!sprints.length) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 4 }, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
            No sprints yet
          </Typography>
          <Typography color="text.secondary">
            Create a sprint from the backlog to start tracking delivery history.
          </Typography>
        </Paper>
      </Container>
    );
  }

  if (!currentSprint) return null;

  const selectedSprintId = currentSprint.id;
  const stats = buildStats(currentSprint);
  const hasAiSummary = Boolean(summary.summary?.content);
  const boardColumns = boardQuery.data?.columns;
  const flatTodoList = boardColumns
    ? TODO_STATUSES.flatMap((status) => boardColumns[status].map((todo) => ({ ...todo, status })))
    : [];

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 3 } }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '360px minmax(0, 1fr)' }, gap: { xs: 2, md: 3 } }}>
        <Paper variant="outlined" sx={{ p: 2, height: 'fit-content' }}>
          <Typography variant="h2" sx={{ fontSize: '1.5rem', fontWeight: 700, mb: 2 }}>
            All sprints
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
              gap: 1.5,
              minWidth: 0,
            }}
          >
            {sprints.map((sprint) => {
              const sprintStats = buildStats(sprint);
              const isSelected = sprint.id === selectedSprintId;

              return (
                <Paper
                  key={sprint.id}
                  component={ButtonBase}
                  variant={isSelected ? 'elevation' : 'outlined'}
                  onClick={() => handleSelectSprint(sprint)}
                  aria-current={isSelected ? 'true' : undefined}
                  sx={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' },
                    p: 1.75,
                    borderColor: isSelected ? 'primary.main' : 'divider',
                    backgroundColor: isSelected ? 'action.hover' : 'background.paper',
                    cursor: 'pointer',
                    transition: 'all 150ms ease',
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
                    <Typography variant="h6" sx={{ fontSize: '1.05rem', fontWeight: 700 }}>
                      {sprint.name}
                    </Typography>
                    <Chip
                      label={SPRINT_STATUS_LABELS[sprint.status]}
                      size="small"
                      color={sprint.status === 'active' ? 'primary' : undefined}
                      sx={{
                        ...(sprint.status === 'planned' && {
                          backgroundColor: 'custom.sprintSelected',
                          color: 'common.white',
                        }),
                        ...(sprint.status === 'completed' && {
                          backgroundColor: 'custom.sprintMuted',
                          color: 'text.primary',
                        }),
                      }}
                    />
                  </Box>

                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {formatSprintDates(sprint.startDate, sprint.endDate)}
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    {sprintStats.donePoints}/{sprintStats.totalPoints} pts
                  </Typography>
                </Paper>
              );
            })}
          </Box>
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 2, flexWrap: 'wrap' }}>
            <Box>
              <Typography variant="h2" sx={{ fontSize: '1.5rem', fontWeight: 700, mb: 0.5 }}>
                {currentSprint.name}
              </Typography>
              <Typography color="text.secondary">
                {formatSprintDates(currentSprint.startDate, currentSprint.endDate)}
              </Typography>
            </Box>
            <Chip
              label={SPRINT_STATUS_LABELS[currentSprint.status]}
              color={currentSprint.status === 'active' ? 'primary' : undefined}
              sx={{
                ...(currentSprint.status === 'planned' && {
                  backgroundColor: (theme) =>
                    theme.palette.mode === 'dark'
                      ? theme.palette.primary.main
                      : theme.palette.primary.light,
                  color: (theme) =>
                    theme.palette.mode === 'dark'
                      ? theme.palette.primary.contrastText
                      : theme.palette.common.white,
                }),
                ...(currentSprint.status === 'completed' && {
                  backgroundColor: 'custom.todoCard',
                  color: 'text.primary',
                }),
              }}
            />
          </Box>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Completed todos', value: `${stats.doneTodos}` },
              { label: 'Points done', value: `${stats.donePoints}/${stats.totalPoints}` },
              { label: 'Carried over', value: String(stats.carriedOver) },
              { label: 'Completion %', value: `${stats.completion}%` },
            ].map((item) => (
              <Grid key={item.label} size={{ xs: 6, lg: 3 }}>
                <Paper variant="outlined" sx={{ p: { xs: 1.25, sm: 2 }, textAlign: 'center', height: '100%', backgroundColor: 'custom.sectionHeader' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {item.label}
                  </Typography>
                  <Typography variant="h2" sx={{ fontWeight: 700 }}>
                    {item.value}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
              Sprint details
            </Typography>

            {currentSprint.goal && (
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                {currentSprint.goal}
              </Typography>
            )}

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                    Todo list
                  </Typography>
                  <Stack spacing={1}>
                    {flatTodoList.length > 0 ? (
                      flatTodoList.map((todo) => (
                        <Box
                          key={todo.id}
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            flexWrap: 'nowrap',
                            gap: 1,
                            p: 1,
                            borderRadius: 1,
                            border: '1px solid',
                            borderColor: 'divider',
                          }}
                        >
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {todo.key}
                            </Typography>
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ overflowWrap: 'anywhere' }}
                            >
                              {todo.title}
                            </Typography>
                            <TodoLabels type={todo.type} priority={todo.priority} />
                          </Box>
                          <Chip
                            label={TODO_STATUS_LABELS[todo.status]}
                            size="small"
                            variant="outlined"
                            sx={{ flexShrink: 0, mt: 0.25 }}
                          />
                        </Box>
                      ))
                    ) : (
                      <Typography color="text.secondary">No todos in this sprint.</Typography>
                    )}
                  </Stack>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 1.5,
                      mb: 1.5,
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      AI summary
                    </Typography>
                    <Button
                      variant="outlined"
                      color="primary"
                      size="small"
                      startIcon={
                        summary.isPending ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : hasAiSummary ? (
                          <ReplayOutlined />
                        ) : (
                          <AutoAwesomeOutlined />
                        )
                      }
                      disabled={summary.isPending}
                      onClick={summary.generate}
                    >
                      {summary.isPending
                        ? hasAiSummary
                          ? 'Regenerating...'
                          : 'Generating...'
                        : hasAiSummary
                          ? 'Regenerate'
                          : 'Generate Summary'}
                    </Button>
                  </Box>

                  {summary.error && (
                    <Alert
                      severity="error"
                      sx={{ mb: 1.5 }}
                      action={
                        <Button color="inherit" size="small" onClick={summary.generate}>
                          Try again
                        </Button>
                      }
                    >
                      {summary.error}
                    </Alert>
                  )}

                  <SprintSummaryContent summary={summary.summary} />
                </Paper>
              </Grid>
            </Grid>
          </Box>

          {boardQuery.isLoading && (
            <Box sx={{ py: 2 }}>
              <LoadingSpinner message="Loading sprint details..." />
            </Box>
          )}

          {boardQuery.error && (
            <ErrorState
              title="Failed to load sprint details"
              message={boardQuery.error.message}
              onRetry={() => void boardQuery.refetch()}
            />
          )}
        </Paper>
      </Box>
    </Container>
  );
}
