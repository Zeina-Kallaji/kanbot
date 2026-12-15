import { Box, Paper, Stack, Typography } from '@mui/material';
import { finalSprintStats, formatSprintDates, formatSprintRemaining, sprintCompletion } from '../../../lib/sprintFormat';
import type { Sprint } from '../../../types/api';
import SprintStatusPill from './SprintStatusPill';

/** Name, dates and goal on one side, the four numbers on the other. */
export default function SprintOverview({ sprint }: { sprint: Sprint }) {
  const stats = finalSprintStats(sprint);
  const remaining = sprint.status === 'active' ? formatSprintRemaining(sprint.endDate) : null;
  const overdue = Boolean(remaining?.includes('overdue'));
  const carriedOver = sprint.completedStats?.carriedOver ?? 0;
  const metrics = [
    { label: 'Completed todos', value: stats.doneTodos, hint: `of ${stats.totalTodos}` },
    { label: 'Points done', value: stats.donePoints, hint: `of ${stats.totalPoints}` },
    { label: 'Carried over', value: carriedOver, hint: '' },
    { label: 'Completion', value: `${sprintCompletion(stats)}%`, hint: '' },
  ];

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-labelledby="sprint-name"
      sx={{
        p: 2.5,
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.6fr) minmax(0, 4fr)' },
        gap: 2.5,
        alignItems: 'center',
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
          <Typography id="sprint-name" component="h2" sx={{ fontSize: '1.25rem', fontWeight: 700, overflowWrap: 'anywhere' }}>
            {sprint.name}
          </Typography>
          <SprintStatusPill status={sprint.status} />
        </Stack>
        <Typography variant="body2" sx={{ mt: 0.25 }}>
          {formatSprintDates(sprint.startDate, sprint.endDate)}
          {remaining && (
            <Box component="span" sx={{ color: overdue ? 'custom.overdue' : 'inherit', fontWeight: overdue ? 500 : 400 }}>
              {' · '}
              {remaining}
            </Box>
          )}
        </Typography>
        {sprint.goal && <Typography sx={{ mt: 0.75, overflowWrap: 'anywhere' }}>{sprint.goal}</Typography>}
      </Box>
      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' },
          rowGap: 2,
        }}
      >
        {metrics.map(({ label, value, hint }) => (
          <Box key={label} sx={{ pl: 2, borderLeft: '1px solid', borderColor: 'divider' }}>
            <Typography component="dt" variant="body2">
              {label}
            </Typography>
            <Typography component="dd" sx={{ m: 0, fontSize: '1.25rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {value}
              {hint && (
                <Box component="span" sx={{ ml: 0.75, fontSize: '0.8125rem', fontWeight: 500, color: 'text.secondary' }}>
                  {hint}
                </Box>
              )}
            </Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
