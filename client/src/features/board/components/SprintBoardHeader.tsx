import { Box, Button, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import { CheckCircleOutlined } from '@mui/icons-material';
import AiButton from '../../../components/AiButton';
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
  const overdue = Boolean(remaining?.includes('overdue'));

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, bgcolor: 'custom.panel' }}>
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
            <Typography variant="h2" sx={{ overflowWrap: 'anywhere' }}>
              {sprint.name}
            </Typography>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2">{formatSprintDates(sprint.startDate, sprint.endDate)}</Typography>
              {remaining && (
                <Box
                  component="span"
                  sx={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    px: 1,
                    lineHeight: '22px',
                    borderRadius: 999,
                    bgcolor: overdue ? 'error.light' : 'custom.primarySoft',
                    color: overdue ? 'error.main' : 'primary.main',
                  }}
                >
                  {remaining}
                </Box>
              )}
            </Stack>
          </Stack>
          {sprint.goal && (
            <Typography variant="body2" sx={{ mt: 0.75, overflowWrap: 'anywhere' }}>
              <Box component="span" sx={{ color: 'text.primary', fontWeight: 500 }}>Goal:</Box> {sprint.goal}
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
          <AiButton onClick={onSummarize} loading={isSummarizing} loadingPosition="start">
            {isSummarizing ? 'Summarizing' : hasSummary ? 'View summary' : 'Summarize'}
          </AiButton>
          {sprint.status === 'active' && (
            <Button variant="contained" startIcon={<CheckCircleOutlined />} onClick={onComplete}>
              Complete sprint
            </Button>
          )}
        </Stack>
      </Stack>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { sm: 'center' }, mt: 2 }}
      >
        <LinearProgress
          variant="determinate"
          value={progress}
          aria-label="Sprint progress"
          // No flex on phones: in a column it would collapse the bar's height.
          sx={{ flex: { sm: 1 }, height: 8, borderRadius: 4 }}
        />
        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: { sm: 'nowrap' } }}>
          <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>{Math.round(progress)}%</Box>
          {' · '}
          {stats.donePoints} / {stats.totalPoints} pts · {stats.doneTodos} / {stats.totalTodos} todos done
        </Typography>
      </Stack>
    </Paper>
  );
}
