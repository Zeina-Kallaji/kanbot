import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  LinearProgress,
  Skeleton,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { AddOutlined } from '@mui/icons-material';
import AiButton, { AiIconTile, AiSparkleIcon } from '../../components/AiButton';
import DialogHeader from '../../components/DialogHeader';
import { PointsBadge, PriorityBadge } from '../../components/TodoLabels';
import { formatPoints } from '../../lib/labels';
import { useMutation } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FormSelect, FormTextField } from '../../components/form/FormFields';
import { planSprint } from '../../api/ai';
import { useSprintMutations } from '../../hooks/sprints/useSprintMutations';
import { useSprints } from '../../hooks/sprints/useSprints';
import { useTodos } from '../../hooks/todos/useTodos';
import { nextSprintName } from '../../lib/sprintFormat';
import type { PlanSprintResponse, Todo } from '../../types/api';

const SPRINT_LENGTH_OPTIONS = [1, 2, 3, 4];

const parseCapacity = (value: string) => {
  const capacity = Number(value);
  return value.trim() !== '' && Number.isInteger(capacity) && capacity >= 1 && capacity <= 200
    ? capacity
    : null;
};

/** Same limits as POST /ai/plan-sprint. */
const planSprintSchema = z.object({
  capacity: z.string().refine((value) => parseCapacity(value) !== null, 'Capacity must be a whole number from 1 to 200.'),
  sprintLengthWeeks: z.enum(['1', '2', '3', '4']),
  focus: z.string().trim().max(300, 'Focus must be 300 characters or less'),
});

type PlanSprintForm = z.infer<typeof planSprintSchema>;

const SPRINT_LENGTH_SELECT = SPRINT_LENGTH_OPTIONS.map((weeks) => ({
  value: String(weeks),
  label: `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`,
}));

/** Backlog todos with the suggested ones first, in the suggested order. */
function orderBySuggestion(todos: Todo[], plan: PlanSprintResponse | null) {
  if (!plan) return [];
  const suggested = new Map(plan.todoIds.map((todoId, index) => [todoId, index]));
  return [...todos].sort((a, b) => {
    const aIndex = suggested.get(a.id);
    const bIndex = suggested.get(b.id);
    if (aIndex !== undefined && bIndex !== undefined) return aIndex - bIndex;
    if (aIndex !== undefined) return -1;
    if (bIndex !== undefined) return 1;
    return a.order - b.order;
  });
}

interface PlanSprintDialogProps {
  projectId: string;
  open: boolean;
  onClose: () => void;
  /** Called after the planned sprint was created. */
  onCreated: (sprintName: string, todoCount: number) => void;
}

/**
 * AI-3: ask for a sprint plan within a capacity, review the suggested todos
 * and goal, then create a planned sprint with the checked todos.
 */
export default function PlanSprintDialog({ projectId, open, onClose, onCreated }: PlanSprintDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const { control, handleSubmit } = useForm<PlanSprintForm>({
    resolver: zodResolver(planSprintSchema),
    defaultValues: { capacity: '21', sprintLengthWeeks: '2', focus: '' },
  });
  const capacityText = useWatch({ control, name: 'capacity' });
  const [plan, setPlan] = useState<PlanSprintResponse | null>(null);
  const [goal, setGoal] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const sprintsQuery = useSprints(projectId, open);
  const backlogQuery = useTodos(projectId, { sprintId: 'backlog' }, open);
  const backlogTodos = useMemo(() => backlogQuery.data?.todos ?? [], [backlogQuery.data?.todos]);
  const { create: createSprint } = useSprintMutations();

  const suggest = useMutation({
    mutationFn: (values: PlanSprintForm) =>
      planSprint(projectId, {
        capacity: Number(values.capacity),
        sprintLengthWeeks: Number(values.sprintLengthWeeks),
        ...(values.focus ? { focus: values.focus } : {}),
      }),
    onSuccess: (response) => {
      setPlan(response);
      setGoal(response.goal);
      setSelectedIds(response.todoIds);
    },
  });

  const capacity = parseCapacity(capacityText);
  const orderedTodos = useMemo(() => orderBySuggestion(backlogTodos, plan), [backlogTodos, plan]);
  const selectedPoints = backlogTodos
    .filter((todo) => selectedIds.includes(todo.id))
    .reduce((total, todo) => total + (todo.storyPoints ?? 0), 0);
  const overCapacity = capacity !== null && selectedPoints > capacity;
  // The latest finished sprint is a realistic guide for the capacity.
  const lastSprint = (sprintsQuery.data?.sprints ?? [])
    .filter((sprint) => sprint.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))[0];
  const pending = suggest.isPending || createSprint.isPending;
  const requestError = createSprint.error ?? suggest.error;

  const handleSuggest = handleSubmit((values) => {
    createSprint.reset();
    suggest.mutate(values);
  });

  function handleCreate() {
    if (!plan || pending) return;
    const name = nextSprintName(sprintsQuery.data?.sprints ?? []);
    createSprint.mutate(
      { projectId, data: { name, goal: goal.trim(), todoIds: selectedIds } },
      {
        onSuccess: () => {
          onCreated(name, selectedIds.length);
          onClose();
        },
      }
    );
  }

  function toggle(todoId: string) {
    setSelectedIds((current) =>
      current.includes(todoId) ? current.filter((id) => id !== todoId) : [...current, todoId]
    );
  }

  const roomLeft = capacity === null ? null : capacity - selectedPoints;
  const showPlan = Boolean(plan) || suggest.isPending;

  return (
    <Dialog
      open={open}
      onClose={pending ? undefined : onClose}
      fullWidth
      fullScreen={fullScreen}
      // Starts as a small form and grows once there is a plan to review.
      maxWidth={showPlan ? 'lg' : 'xs'}
    >
      <DialogHeader
        leading={<AiIconTile />}
        title="Plan sprint with AI"
        subtitle="Set the capacity. The assistant picks backlog todos that fit."
        onClose={onClose}
        disabled={pending}
      />
      <DialogContent
        sx={{
          p: 0,
          mt: -2,
          display: showPlan ? { xs: 'block', md: 'grid' } : 'block',
          gridTemplateColumns: 'minmax(240px, 280px) minmax(0, 1fr) minmax(220px, 290px)',
          alignItems: 'stretch',
        }}
      >
        <Stack
          component="form"
          noValidate
          onSubmit={handleSuggest}
          spacing={2}
          sx={{
            p: 3,
            ...(showPlan && {
              bgcolor: 'custom.surfaceSecondary',
              borderRight: { md: '1px solid' },
              borderBottom: { xs: '1px solid', md: 0 },
              borderColor: { xs: 'divider', md: 'divider' },
            }),
          }}
        >
          <FormTextField
            control={control}
            name="capacity"
            label="Capacity (story points)"
            type="number"
            required
            fullWidth
            helperText={lastSprint ? `${lastSprint.name} finished ${formatPoints((lastSprint.completedStats ?? lastSprint.stats).donePoints)}.` : undefined}
            slotProps={{ htmlInput: { min: 1, max: 200, step: 1 } }}
            disabled={pending}
          />
          <FormSelect
            control={control}
            name="sprintLengthWeeks"
            label="Length"
            options={SPRINT_LENGTH_SELECT}
            disabled={pending}
          />
          <FormTextField
            control={control}
            name="focus"
            label="Focus (optional)"
            placeholder="e.g. Finish the AI features first"
            multiline
            minRows={2}
            fullWidth
            slotProps={{ htmlInput: { maxLength: 300 } }}
            disabled={pending}
          />
          {showPlan && (
            <AiButton type="submit" loading={suggest.isPending} loadingPosition="start" disabled={createSprint.isPending}>
              Suggest again
            </AiButton>
          )}
          {!showPlan && suggest.error && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => void handleSuggest()}>
                  Try again
                </Button>
              }
            >
              {suggest.error.message}
            </Alert>
          )}
        </Stack>

        {showPlan && (
          <>
            <Stack spacing={2} sx={{ p: 3, minWidth: 0 }}>
              {requestError && (
                <Alert
                  severity="error"
                  action={
                    <Button
                      color="inherit"
                      size="small"
                      onClick={() => (createSprint.error ? handleCreate() : void handleSuggest())}
                    >
                      Try again
                    </Button>
                  }
                >
                  {requestError.message}
                </Alert>
              )}
              {suggest.isPending || backlogQuery.isLoading ? (
                <Stack role="status" aria-label="Planning the sprint" spacing={1}>
                  {[0, 1, 2, 3, 4].map((row) => (
                    <Skeleton key={row} variant="rounded" height={44} />
                  ))}
                </Stack>
              ) : backlogQuery.error ? (
                <Alert severity="error">{backlogQuery.error.message}</Alert>
              ) : orderedTodos.length === 0 ? (
                <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center' }}>
                  The backlog is empty. Add some todos, then plan the sprint.
                </Typography>
              ) : (
                <>
                  <TextField
                    label="Sprint goal"
                    value={goal}
                    fullWidth
                    onChange={(event) => setGoal(event.target.value)}
                    disabled={createSprint.isPending}
                    slotProps={{ htmlInput: { maxLength: 300 } }}
                  />
                  <Box>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
                      <Typography component="h3" sx={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                        Suggested todos
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {selectedIds.length} of {orderedTodos.length} selected
                      </Typography>
                    </Stack>
                    <Stack direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
                      <LinearProgress
                        variant="determinate"
                        color={overCapacity ? 'error' : 'primary'}
                        aria-label="Selected points compared to capacity"
                        value={capacity ? Math.min((selectedPoints / capacity) * 100, 100) : 0}
                        sx={{ flex: 1, height: 8 }}
                      />
                      <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                        {selectedPoints} / {capacity ?? 0} pts
                      </Typography>
                    </Stack>
                    <Typography
                      role="status"
                      variant="caption"
                      sx={{ display: 'block', mt: 0.5, color: overCapacity ? 'error.main' : 'text.secondary' }}
                    >
                      {roomLeft === null
                        ? 'Enter a capacity from 1 to 200.'
                        : overCapacity
                          ? `${formatPoints(-roomLeft)} over capacity. Unselect some todos to continue.`
                          : roomLeft === 0
                            ? 'Exactly full'
                            : `${formatPoints(roomLeft)} of room left`}
                    </Typography>
                  </Box>
                  <Stack
                    component="ul"
                    sx={{
                      listStyle: 'none',
                      m: 0,
                      p: 0,
                      maxHeight: { md: 340 },
                      overflowY: { md: 'auto' },
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: '10px',
                    }}
                  >
                    {orderedTodos.map((todo, index) => {
                      const checked = selectedIds.includes(todo.id);
                      return (
                        <Stack
                          key={todo.id}
                          component="li"
                          direction="row"
                          sx={{ borderTop: index ? '1px solid' : 0, borderColor: 'divider' }}
                        >
                          <Stack
                            component="label"
                            direction="row"
                            sx={{
                              flex: 1,
                              minWidth: 0,
                              alignItems: 'center',
                              gap: 1,
                              minHeight: 46,
                              px: 1,
                              py: 0.5,
                              cursor: 'pointer',
                              '&:hover': { bgcolor: 'action.hover' },
                            }}
                          >
                            <Checkbox
                              size="small"
                              checked={checked}
                              onChange={() => toggle(todo.id)}
                              disabled={createSprint.isPending}
                              slotProps={{ input: { 'aria-label': `Include ${todo.title}` } }}
                              sx={{ p: 0.5 }}
                            />
                            <Typography
                              variant="caption"
                              color="textSecondary"
                              sx={{ minWidth: 50, fontWeight: 500, display: { xs: 'none', sm: 'block' } }}
                            >
                              {todo.key}
                            </Typography>
                            <Typography
                              sx={{ flex: 1, minWidth: 0, fontWeight: 500, lineHeight: 1.35, overflowWrap: 'anywhere', color: checked ? 'text.primary' : 'text.secondary' }}
                            >
                              {todo.title}
                            </Typography>
                            <PriorityBadge priority={todo.priority} />
                            <PointsBadge points={todo.storyPoints} />
                          </Stack>
                        </Stack>
                      );
                    })}
                  </Stack>
                </>
              )}
            </Stack>

            <Stack
              component="aside"
              aria-label="Why this plan"
              spacing={1.25}
              sx={{
                p: 3,
                borderLeft: { md: '1px solid' },
                borderTop: { xs: '1px solid', md: 0 },
                borderColor: { xs: 'divider', md: 'divider' },
              }}
            >
              <Typography component="h3" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.9375rem', fontWeight: 600 }}>
                <AiSparkleIcon sx={{ fontSize: 18 }} />
                Why this plan
              </Typography>
              {plan && !suggest.isPending ? (
                <Typography variant="body2" sx={{ color: 'text.primary', lineHeight: 1.6, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                  {plan.reasoning}
                </Typography>
              ) : (
                <Box aria-hidden="true">
                  {[95, 80, 90, 60].map((width) => (
                    <Skeleton key={width} variant="text" width={`${width}%`} />
                  ))}
                </Box>
              )}
              <Typography variant="caption" color="textSecondary">
                AI can make mistakes. Nothing is saved until you create the sprint.
              </Typography>
            </Stack>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        {showPlan ? (
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={!plan || suggest.isPending || selectedIds.length === 0 || capacity === null || overCapacity}
            loading={createSprint.isPending}
            loadingPosition="start"
            startIcon={<AddOutlined />}
          >
            Create sprint with {selectedIds.length} {selectedIds.length === 1 ? 'todo' : 'todos'}
          </Button>
        ) : (
          <Button
            variant="contained"
            onClick={() => void handleSuggest()}
            startIcon={<AiSparkleIcon sx={{ '--ai-from': 'currentColor', '--ai-to': 'currentColor' }} />}
          >
            Suggest a plan
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
