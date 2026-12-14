import { Box, Button, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import { AutoAwesomeOutlined, CheckCircleOutlined } from '@mui/icons-material';
import { pageHeaderButtonSx } from '../../../components/layout/pageHeaderStyles';
import { formatSprintDates, formatSprintRemaining } from '../../../lib/sprintFormat';
import type { Sprint } from '../../../types/api';

interface SprintBoardHeaderProps {
  sprint: Sprint;
  hasSummary: boolean;
  isSummarizing: boolean;
  onSummarize: () => void;
  onComplete: () => void;
}

/** Sprint name, dates, goal, actions and progress above the board (SPR-4). */
export default function SprintBoardHeader({
  sprint,
  hasSummary,
  isSummarizing,
  onSummarize,
  onComplete,
}: SprintBoardHeaderProps) {
  const { stats } = sprint;
  const progress =
    stats.totalPoints > 0
      ? (stats.donePoints / stats.totalPoints) * 100
      : stats.totalTodos > 0
        ? (stats.doneTodos / stats.totalTodos) * 100
        : 0;
  const remaining = formatSprintRemaining(sprint.endDate);

  return (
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
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
              {sprint.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {formatSprintDates(sprint.startDate, sprint.endDate)}
              {remaining ? ` · ${remaining}` : ''}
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
            onClick={onSummarize}
            disabled={isSummarizing}
            sx={{
              minHeight: { xs: 40, sm: 42 },
              px: 2,
              borderRadius: '8px',
              fontSize: '0.875rem',
              whiteSpace: 'nowrap',
            }}
          >
            {isSummarizing ? 'Summarizing…' : hasSummary ? 'View summary' : 'Summarize'}
          </Button>
          {sprint.status === 'active' && (
            <Button
              variant="contained"
              size="small"
              startIcon={<CheckCircleOutlined />}
              onClick={onComplete}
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
          {stats.donePoints} / {stats.totalPoints} pts · {stats.doneTodos} / {stats.totalTodos} todos done
        </Typography>
      </Stack>
    </Paper>
  );
}
