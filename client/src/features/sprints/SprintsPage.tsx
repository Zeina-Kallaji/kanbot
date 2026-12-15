import { Link as RouterLink, useParams } from 'react-router-dom';
import { Alert, Box, Button, Container, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { CalendarMonthOutlined, ReplayOutlined } from '@mui/icons-material';
import { AiSparkleIcon } from '../../components/AiButton';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import { SprintsSkeleton } from '../../components/Skeletons';
import { useSprintBoard } from '../../hooks/sprints/useSprintBoard';
import { useSprintSummary } from '../../hooks/sprints/useSprintSummary';
import { useSprints } from '../../hooks/sprints/useSprints';
import { useTodoDetails } from '../../hooks/todos/useTodoDetails';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import type { SprintStatus } from '../../types/api';
import TodoDetailsDialog from '../backlog/components/TodoDetailsDialog';
import SprintOverview from './components/SprintOverview';
import SprintSummaryContent from './components/SprintSummaryContent';
import SprintTabs from './components/SprintTabs';
import SprintTodoGroups from './components/SprintTodoGroups';

/** Upcoming first, then the active sprint, then the finished ones. */
const STATUS_ORDER: Record<SprintStatus, number> = { planned: 0, active: 1, completed: 2 };

/** Every sprint with its numbers, todos and AI summary (SPR-6). */
export default function SprintsPage() {
  const { projectId = '', sprintId } = useParams<{ projectId: string; sprintId?: string }>();
  useDocumentTitle('Sprints');

  const sprintsQuery = useSprints(projectId);
  const sprints = [...(sprintsQuery.data?.sprints ?? [])].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
  const selectedSprint =
    sprints.find((sprint) => sprint.id === sprintId) ??
    sprints.find((sprint) => sprint.status === 'active') ??
    sprints[0] ??
    null;

  const boardQuery = useSprintBoard(selectedSprint?.id ?? '');
  const board = boardQuery.data?.sprint.id === selectedSprint?.id ? boardQuery.data : undefined;
  const currentSprint = board?.sprint ?? selectedSprint;
  const summary = useSprintSummary(projectId, currentSprint);
  const todoDetails = useTodoDetails(projectId);

  if (!projectId) {
    return <ErrorState message="Project ID is missing from the URL." />;
  }
  if (sprintsQuery.isLoading) {
    return <SprintsSkeleton />;
  }
  if (sprintsQuery.error) {
    return (
      <ErrorState
        title="Couldn't load the sprints"
        message={sprintsQuery.error.message}
        showProjectsLink
        onRetry={() => void sprintsQuery.refetch()}
      />
    );
  }
  if (!currentSprint) {
    return (
      <EmptyState
        icon={<CalendarMonthOutlined />}
        title="No sprints yet"
        description="Create a sprint from the backlog, and its progress and summary show up here."
        action={
          <Button variant="contained" component={RouterLink} to={`/projects/${projectId}/backlog`}>
            Go to backlog
          </Button>
        }
      />
    );
  }

  const hasSummary = Boolean(summary.summary?.content);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 2.5 } }}>
      <Stack sx={{ gap: 2 }}>
        <SprintTabs sprints={sprints} selectedId={currentSprint.id} projectId={projectId} />
        <SprintOverview sprint={currentSprint} />

        {boardQuery.error ? (
          <ErrorState
            title="Couldn't load this sprint's todos"
            message={boardQuery.error.message}
            onRetry={() => void boardQuery.refetch()}
          />
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.55fr) minmax(0, 1fr)' },
              gap: 2,
              alignItems: 'start',
            }}
          >
            <SprintTodoGroups columns={board?.columns} onOpen={todoDetails.open} />

            <Paper variant="outlined" component="section" aria-labelledby="sprint-summary">
              <Stack
                direction="row"
                sx={{ alignItems: 'center', gap: 1, minHeight: 48, pl: 2, pr: 1, borderBottom: '1px solid', borderColor: 'divider' }}
              >
                <AiSparkleIcon sx={{ fontSize: 18 }} />
                <Typography id="sprint-summary" component="h3" sx={{ flex: 1, fontSize: '0.9375rem', fontWeight: 600 }}>
                  AI summary
                </Typography>
                {hasSummary && (
                  <Button
                    size="small"
                    startIcon={<ReplayOutlined />}
                    onClick={summary.generate}
                    loading={summary.isPending}
                    loadingPosition="start"
                    sx={{ color: 'primary.main' }}
                  >
                    Regenerate
                  </Button>
                )}
              </Stack>
              <Stack sx={{ p: 2, gap: 2 }}>
                {summary.error && (
                  <Alert
                    severity="error"
                    action={
                      <Button color="inherit" size="small" onClick={summary.generate}>
                        Try again
                      </Button>
                    }
                  >
                    {summary.error}
                  </Alert>
                )}
                {summary.isPending ? (
                  <Box role="status" aria-label="Writing the sprint summary">
                    {[92, 100, 70, 96, 60].map((width) => (
                      <Skeleton key={width} variant="text" width={`${width}%`} />
                    ))}
                  </Box>
                ) : hasSummary ? (
                  <SprintSummaryContent summary={summary.summary} />
                ) : (
                  <Stack sx={{ alignItems: 'flex-start', gap: 1.5 }}>
                    <Typography color="textSecondary">
                      No summary yet. The assistant can write what was finished, what is left and what to do next.
                    </Typography>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<AiSparkleIcon />}
                      onClick={summary.generate}
                      sx={{ color: 'primary.main' }}
                    >
                      Write summary
                    </Button>
                  </Stack>
                )}
              </Stack>
            </Paper>
          </Box>
        )}
      </Stack>

      <TodoDetailsDialog
        {...todoDetails.dialogProps}
        sprints={sprints.filter((sprint) => sprint.status !== 'completed').map(({ id, name }) => ({ id, name }))}
      />
    </Container>
  );
}
