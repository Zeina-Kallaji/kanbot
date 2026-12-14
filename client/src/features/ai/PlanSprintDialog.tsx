import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { AddOutlined, AutoAwesomeOutlined, CloseOutlined } from '@mui/icons-material';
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

const fieldSx = {
  overflow: 'visible',
  '& .MuiOutlinedInput-root': {
    overflow: 'visible',
    borderRadius: 1,
    '& .MuiOutlinedInput-notchedOutline': { overflow: 'visible', borderColor: 'divider' },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'text.secondary' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'primary.main', borderWidth: 2 },
  },
  '& .MuiInputLabel-root': { overflow: 'visible', color: 'text.secondary' },
  '& .MuiInputLabel-root.Mui-focused': { color: 'primary.main' },
};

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

  return (
    <Dialog
      open={open}
      onClose={pending ? undefined : onClose}
      fullWidth
      maxWidth="lg"
      slotProps={{ paper: { sx: { width: 'min(980px, calc(100vw - 32px))', maxWidth: 'none', borderRadius: 2 } } }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: { xs: 2, sm: 3 },
          py: 2,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'primary.main' }}>
          <AutoAwesomeOutlined fontSize="small" />
          <Typography component="span" variant="h2" color="text.primary">
            Plan sprint with AI
          </Typography>
        </Stack>
        <IconButton aria-label="Close sprint planner" onClick={onClose} disabled={pending} size="small">
          <CloseOutlined />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, pb: 2.5 }}>
        <Stack spacing={2.5}>
          {requestError && (
            <Alert
              severity="error"
              action={
                (
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => (createSprint.error ? handleCreate() : void handleSuggest())}
                  >
                    Try again
                  </Button>
                )
              }
            >
              {requestError.message}
            </Alert>
          )}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                sm: 'repeat(2, minmax(0, 1fr))',
                lg: 'minmax(150px, 0.9fr) minmax(145px, 0.8fr) minmax(220px, 2fr) auto',
              },
              gap: 1.5,
              alignItems: 'end',
              overflow: 'visible',
              pt: 2,
            }}
          >
            <FormTextField
              control={control}
              name="capacity"
              label="Capacity (story points)"
              type="number"
              required
              fullWidth
              slotProps={{ htmlInput: { min: 1, max: 200, step: 1 } }}
              disabled={pending}
              sx={fieldSx}
            />
            <Box sx={fieldSx}>
              <FormSelect
                control={control}
                name="sprintLengthWeeks"
                label="Sprint Length"
                options={SPRINT_LENGTH_SELECT}
                disabled={pending}
              />
            </Box>
            <FormTextField
              control={control}
              name="focus"
              label="Focus / goal (optional)"
              fullWidth
              slotProps={{ htmlInput: { maxLength: 300 } }}
              disabled={pending}
              sx={fieldSx}
            />
            <Button
              variant="contained"
              onClick={() => void handleSuggest()}
              disabled={pending}
              startIcon={suggest.isPending ? <CircularProgress size={16} /> : <AutoAwesomeOutlined />}
              sx={{ minHeight: 40, whiteSpace: 'nowrap' }}
            >
              Suggest plan
            </Button>
          </Box>

          {plan && (
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <Divider />
              <TextField
                label="Suggested sprint goal"
                value={goal}
                fullWidth
                onChange={(event) => setGoal(event.target.value)}
                disabled={createSprint.isPending}
              />
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.6fr) minmax(260px, 1fr)' },
                  gap: 2,
                  alignItems: 'stretch',
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, color: 'primary.dark', fontWeight: 600 }}>
                    Selected backlog todos
                  </Typography>
                  {backlogQuery.isLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                      <CircularProgress size={22} />
                    </Box>
                  ) : backlogQuery.error ? (
                    <Alert severity="error">{backlogQuery.error.message}</Alert>
                  ) : orderedTodos.length === 0 ? (
                    <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper' }}>
                      <Typography variant="body2" color="text.secondary">
                        The backlog is empty.
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={{ maxHeight: { xs: 240, sm: 320 }, overflowY: 'auto', border: 1, borderColor: 'divider', borderRadius: 1 }}>
                      {orderedTodos.map((todo, index) => (
                        <Stack
                          key={todo.id}
                          direction="row"
                          spacing={1}
                          sx={{
                            minHeight: 44,
                            px: 1,
                            alignItems: 'center',
                            borderBottom: index < orderedTodos.length - 1 ? 1 : 0,
                            borderColor: 'divider',
                          }}
                        >
                          <Checkbox
                            size="small"
                            checked={selectedIds.includes(todo.id)}
                            onChange={() => toggle(todo.id)}
                            disabled={createSprint.isPending}
                            slotProps={{ input: { 'aria-label': `Include ${todo.title}` } }}
                            sx={{ p: 0.5, color: 'primary.main' }}
                          />
                          <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                            {todo.key}
                          </Typography>
                          <Typography variant="body2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                            {todo.title}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ flexShrink: 0, px: 0.75, py: 0.25, borderRadius: 1, bgcolor: 'secondary.soft', color: 'text.secondary' }}
                          >
                            {todo.storyPoints ?? 0} pts
                          </Typography>
                        </Stack>
                      ))}
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={1.5}
                        sx={{ px: 1.5, py: 1.25, alignItems: { xs: 'stretch', sm: 'center' }, bgcolor: 'background.default' }}
                      >
                        <Typography variant="body2" sx={{ flexShrink: 0, fontWeight: 600 }}>
                          Total
                        </Typography>
                        <LinearProgress
                          variant="determinate"
                          aria-label="Selected points compared to capacity"
                          value={capacity ? Math.min((selectedPoints / capacity) * 100, 100) : 0}
                          sx={{
                            flex: 1,
                            height: 6,
                            borderRadius: 3,
                            bgcolor: 'action.hover',
                            '& .MuiLinearProgress-bar': {
                              borderRadius: 3,
                              bgcolor: overCapacity ? 'error.main' : 'primary.main',
                            },
                          }}
                        />
                        <Typography variant="body2" sx={{ flexShrink: 0, fontWeight: 600 }}>
                          {selectedPoints} / {capacity ?? 0} pts
                        </Typography>
                      </Stack>
                    </Box>
                  )}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, color: 'primary.dark', fontWeight: 600 }}>
                    Why this plan?
                  </Typography>
                  <Box
                    sx={{
                      height: { xs: 'auto', md: 'calc(100% - 28px)' },
                      minHeight: 180,
                      p: 2,
                      border: 1,
                      borderColor: 'primary.light',
                      borderRadius: 1,
                      bgcolor: 'primary.soft',
                    }}
                  >
                    <Typography variant="body2" color="text.primary" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                      {plan.reasoning}
                    </Typography>
                  </Box>
                </Box>
              </Box>
              {overCapacity && (
                <Alert severity="warning">
                  Selected todos exceed the sprint capacity. Remove todos before creating the sprint.
                </Alert>
              )}
              <Typography variant="caption" color="text.secondary">
                AI can make mistakes. Review before saving.
              </Typography>
            </Stack>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, borderTop: 1, borderColor: 'divider', flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onClose} disabled={pending} sx={{ flex: { xs: 1, sm: 'initial' } }}>
          Cancel
        </Button>
        {plan && (
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={createSprint.isPending || selectedIds.length === 0 || capacity === null || overCapacity}
            startIcon={createSprint.isPending ? <CircularProgress size={16} /> : <AddOutlined />}
            sx={{ flex: { xs: 1, sm: 'initial' }, bgcolor: 'primary.main' }}
          >
            Create sprint with {selectedIds.length} todos
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
