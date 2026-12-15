import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, Paper, Stack, Typography } from '@mui/material';
import { useSprintMutations } from '../../../hooks/sprints/useSprintMutations';
import { BOARD_COLUMNS, formatPoints } from '../../../lib/labels';
import type { Sprint } from '../../../types/api';
import SprintDialog from '../../backlog/components/SprintDialog';
import SprintSteps from '../../sprints/components/SprintSteps';

interface NoActiveSprintProps {
  projectId: string;
  sprints: Sprint[];
}

/**
 * The board page without an active sprint. When a planned sprint already has
 * todos it can be started right here; otherwise the steps lead to the backlog.
 */
export default function NoActiveSprint({ projectId, sprints }: NoActiveSprintProps) {
  const [startOpen, setStartOpen] = useState(false);
  const { start } = useSprintMutations();
  const nextSprint = sprints.find((sprint) => sprint.status === 'planned' && sprint.stats.totalTodos > 0);
  const backlogPath = `/projects/${projectId}/backlog`;

  if (!nextSprint) {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3, md: 4 } }}>
        <SprintSteps
          title="Start a sprint to open the board"
          action={
            <Button variant="contained" component={RouterLink} to={backlogPath}>
              Go to backlog
            </Button>
          }
        />
      </Container>
    );
  }

  const { totalTodos, totalPoints } = nextSprint.stats;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 3, md: 4 } }}>
      <Paper
        variant="outlined"
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { sm: 'center' },
          gap: 2,
          px: { xs: 2, sm: 3 },
          py: 2.5,
          mb: 2.5,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2">Up next</Typography>
          <Typography variant="h2" sx={{ overflowWrap: 'anywhere' }}>
            {nextSprint.name}
          </Typography>
          <Typography variant="body2">
            {totalTodos} {totalTodos === 1 ? 'todo' : 'todos'} · {formatPoints(totalPoints)}. Start it to open the board.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          <Button component={RouterLink} to={backlogPath}>
            Go to backlog
          </Button>
          <Button variant="contained" onClick={() => setStartOpen(true)}>
            Start sprint
          </Button>
        </Stack>
      </Paper>

      {/* The shape of the board that opens once the sprint starts. */}
      <Box
        aria-hidden="true"
        sx={{ display: { xs: 'none', sm: 'grid' }, gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1.5 }}
      >
        {BOARD_COLUMNS.map(({ status, label }) => (
          <Box
            key={status}
            sx={{ minHeight: 280, p: 2, border: '1px dashed', borderColor: 'custom.borderStrong', borderRadius: 1 }}
          >
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {label}
            </Typography>
          </Box>
        ))}
      </Box>

      {startOpen && (
        <SprintDialog
          mode="start"
          open
          sprint={nextSprint}
          isSaving={start.isPending}
          onClose={() => setStartOpen(false)}
          onSubmit={async (data) => {
            await start.mutateAsync({ projectId, sprintId: nextSprint.id, data });
          }}
        />
      )}
    </Container>
  );
}
