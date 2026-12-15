import { useId, useState, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from '@mui/material';
import { CheckCircleOutlined, ExpandMoreRounded, PendingOutlined } from '@mui/icons-material';
import { AiSparkleIcon } from '../../components/AiButton';
import DialogHeader from '../../components/DialogHeader';
import { formatPoints } from '../../lib/labels';
import { formatSprintDates } from '../../lib/sprintFormat';
import type { CompleteSprintRequest, Sprint, Todo } from '../../types/api';

interface CompleteSprintDialogProps {
  open: boolean;
  sprint: Sprint;
  plannedSprints: Sprint[];
  unfinishedTodos: Todo[];
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (data: CompleteSprintRequest) => Promise<void>;
}

const countTodos = (count: number) => `${count} ${count === 1 ? 'todo' : 'todos'}`;

function StatBox({ tone, icon, label, todos, points }: { tone: 'success' | 'warning'; icon: ReactNode; label: string; todos: number; points: number }) {
  return (
    <Box sx={{ px: 1.75, py: 1.5, borderRadius: 1.25, bgcolor: `${tone}.light` }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', gap: 0.75, color: `${tone}.main`, '& .MuiSvgIcon-root': { fontSize: 16 } }}
      >
        {icon}
        <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'inherit' }}>{label}</Typography>
      </Stack>
      <Typography sx={{ fontSize: '1.125rem', fontWeight: 700, mt: 0.25 }}>
        {countTodos(todos)}{' '}
        <Box component="span" sx={{ fontSize: '0.8125rem', fontWeight: 500, color: 'text.secondary' }}>
          · {formatPoints(points)}
        </Box>
      </Typography>
    </Box>
  );
}

/** A whole-row choice: the label covers the card, so anywhere is clickable. */
function ChoiceCard({ checked, control, title, hint }: { checked: boolean; control: ReactNode; title: ReactNode; hint: string }) {
  return (
    <Stack
      component="label"
      direction="row"
      sx={{
        alignItems: 'flex-start',
        gap: 1,
        pl: 1,
        pr: 1.75,
        py: 1.25,
        border: '1px solid',
        borderColor: checked ? 'primary.main' : 'divider',
        bgcolor: checked ? 'custom.primarySoft' : 'transparent',
        borderRadius: 1.25,
        cursor: 'pointer',
        '&:hover': { borderColor: checked ? 'primary.main' : 'custom.borderStrong' },
      }}
    >
      {control}
      <Box sx={{ minWidth: 0, pt: '3px' }}>
        <Typography sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.75, overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {hint}
        </Typography>
      </Box>
    </Stack>
  );
}

/** Finish the active sprint (SPR-5): what was done, where the rest goes, AI summary. */
export default function CompleteSprintDialog({
  open,
  sprint,
  plannedSprints,
  unfinishedTodos,
  isSaving,
  onClose,
  onSubmit,
}: CompleteSprintDialogProps) {
  const legendId = useId();
  const listId = useId();
  const [moveUnfinishedTo, setMoveUnfinishedTo] = useState('backlog');
  const [generateAiSummary, setGenerateAiSummary] = useState(true);
  const [showUnfinished, setShowUnfinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { doneTodos, totalTodos, donePoints, totalPoints } = sprint.stats;
  const unfinishedCount = totalTodos - doneTodos;
  const unfinishedPoints = totalPoints - donePoints;

  async function handleSubmit() {
    setError(null);
    try {
      await onSubmit({ moveUnfinishedTo, generateAiSummary });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to complete the sprint.');
    }
  }

  return (
    <Dialog open={open} onClose={isSaving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogHeader
        title={`Complete ${sprint.name}`}
        subtitle={[formatSprintDates(sprint.startDate, sprint.endDate), sprint.goal].filter(Boolean).join(' · ')}
        onClose={onClose}
        disabled={isSaving}
      />
      <DialogContent>
        <Stack spacing={2.5}>
          {error && <Alert severity="error">{error}</Alert>}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
            <StatBox tone="success" icon={<CheckCircleOutlined />} label="Done" todos={doneTodos} points={donePoints} />
            {unfinishedCount > 0 && (
              <StatBox
                tone="warning"
                icon={<PendingOutlined />}
                label="Unfinished"
                todos={unfinishedCount}
                points={unfinishedPoints}
              />
            )}
          </Box>

          {unfinishedCount === 0 ? (
            <Typography>Every todo is done. Nice work!</Typography>
          ) : (
            <Box>
              <Typography id={legendId} sx={{ fontSize: '0.8125rem', fontWeight: 500, mb: 1 }}>
                Move the {unfinishedCount === 1 ? 'unfinished todo' : `${unfinishedCount} unfinished todos`} to
              </Typography>
              <RadioGroup
                aria-labelledby={legendId}
                value={moveUnfinishedTo}
                onChange={(event) => setMoveUnfinishedTo(event.target.value)}
                sx={{ gap: 1 }}
              >
                <ChoiceCard
                  checked={moveUnfinishedTo === 'backlog'}
                  control={<Radio value="backlog" size="small" disabled={isSaving} sx={{ p: 0.5 }} />}
                  title="Backlog"
                  hint="Plan them again later"
                />
                {plannedSprints.map((planned) => (
                  <ChoiceCard
                    key={planned.id}
                    checked={moveUnfinishedTo === planned.id}
                    control={<Radio value={planned.id} size="small" disabled={isSaving} sx={{ p: 0.5 }} />}
                    title={planned.name}
                    hint={
                      planned.stats.totalTodos === 0
                        ? 'This sprint is still empty'
                        : `Joins ${countTodos(planned.stats.totalTodos)} already there (${formatPoints(planned.stats.totalPoints + unfinishedPoints)} in total)`
                    }
                  />
                ))}
              </RadioGroup>
              <Button
                size="small"
                aria-expanded={showUnfinished}
                aria-controls={listId}
                onClick={() => setShowUnfinished((value) => !value)}
                endIcon={
                  <ExpandMoreRounded sx={{ transform: showUnfinished ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                }
                sx={{ mt: 1, ml: -1, color: 'primary.main' }}
              >
                {showUnfinished ? 'Hide unfinished todos' : 'Show unfinished todos'}
              </Button>
              <Collapse in={showUnfinished} id={listId} unmountOnExit>
                <Stack component="ul" sx={{ listStyle: 'none', m: 0, mt: 0.5, p: 0 }}>
                  {unfinishedTodos.map((todo) => (
                    <Stack key={todo.id} component="li" direction="row" sx={{ gap: 1.5, py: 0.5 }}>
                      <Typography variant="body2" color="textSecondary" sx={{ minWidth: 52 }}>
                        {todo.key}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'text.primary', minWidth: 0, overflowWrap: 'anywhere' }}>
                        {todo.title}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Collapse>
            </Box>
          )}

          <ChoiceCard
            checked={generateAiSummary}
            control={
              <Checkbox
                size="small"
                checked={generateAiSummary}
                onChange={(event) => setGenerateAiSummary(event.target.checked)}
                disabled={isSaving}
                sx={{ p: 0.5 }}
              />
            }
            title={
              <>
                <AiSparkleIcon sx={{ fontSize: 16 }} />
                Write an AI summary
              </>
            }
            hint="Opens when the sprint closes and stays on the Sprints page."
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={() => void handleSubmit()} loading={isSaving}>
          Complete sprint
        </Button>
      </DialogActions>
    </Dialog>
  );
}
