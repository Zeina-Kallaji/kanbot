import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  InputBase,
  MenuItem,
  Select,
  Skeleton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { AddOutlined, ReplayOutlined } from '@mui/icons-material';
import { AiIconTile, AiSparkleIcon } from '../../components/AiButton';
import DialogHeader from '../../components/DialogHeader';
import { PointsBadge, PriorityBadge, TypeBadge } from '../../components/TodoLabels';
import { formatPoints } from '../../lib/labels';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FormTextField } from '../../components/form/FormFields';
import { generateTodos } from '../../api/ai';
import { createTodos } from '../../api/todos';
import { projectKeys } from '../../hooks/projects/projectKeys';
import { todoKeys } from '../../hooks/todos/todoKeys';
import {
  TODO_PRIORITIES,
  TODO_TYPES,
  type DraftTodo,
  type StoryPoints,
  type TodoPriority,
  type TodoType,
} from '../../types/api';

const STORY_POINTS: (StoryPoints | '')[] = ['', 1, 2, 3, 5, 8, 13];

/** Same limits as POST /ai/generate-todos. */
const generateSchema = z.object({
  prompt: z.string().trim().min(3, 'Describe the feature in at least 3 characters.').max(2000, 'Keep the description under 2000 characters.'),
  count: z
    .string()
    .refine((value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 10, 'Choose 1 to 10 todos.'),
});

type GenerateForm = z.infer<typeof generateSchema>;

interface DraftItem {
  id: number;
  selected: boolean;
  draft: DraftTodo;
}

/** A select that looks like the badge it shows. */
const badgeSelectSx = {
  borderRadius: 999,
  '& .MuiSelect-select': { p: '4px !important', minHeight: '0 !important', display: 'flex' },
  '& .MuiSelect-icon': { display: 'none' },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'custom.borderStrong' },
} as const;

interface GenerateTodosDialogProps {
  projectId: string;
  open: boolean;
  onClose: () => void;
  /** Called after the selected drafts were saved to the backlog. */
  onAdded: (count: number) => void;
}

/**
 * AI-2: describe a feature, review the draft todos, and add the checked ones
 * to the backlog. Nothing is saved before "Add N to backlog".
 */
export default function GenerateTodosDialog({ projectId, open, onClose, onAdded }: GenerateTodosDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const queryClient = useQueryClient();
  const { control, handleSubmit } = useForm<GenerateForm>({
    resolver: zodResolver(generateSchema),
    defaultValues: { prompt: '', count: '5' },
  });
  const prompt = useWatch({ control, name: 'prompt' });
  const [drafts, setDrafts] = useState<DraftItem[]>([]);

  const generate = useMutation({
    mutationFn: (values: GenerateForm) =>
      generateTodos(projectId, { prompt: values.prompt, count: Number(values.count) }),
    onSuccess: (response) => {
      add.reset();
      setDrafts(response.todos.map((draft, id) => ({ id, selected: true, draft })));
    },
  });

  const add = useMutation({
    mutationFn: (items: DraftItem[]) =>
      createTodos(projectId, {
        todos: items.map(({ draft }) => ({
          title: draft.title.trim(),
          description: draft.description,
          type: draft.type,
          priority: draft.priority,
          storyPoints: draft.storyPoints,
        })),
      }),
    onSuccess: async (_, items) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: todoKeys.projectLists(projectId) }),
        queryClient.invalidateQueries({ queryKey: projectKeys.lists() }),
      ]);
      onAdded(items.length);
      onClose();
    },
  });

  const pending = generate.isPending || add.isPending;
  const runGenerate = handleSubmit((values) => generate.mutate(values));
  const error = add.error ?? generate.error;
  const selected = drafts.filter((item) => item.selected);

  function updateDraft(id: number, patch: Partial<DraftItem>) {
    setDrafts((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function updateDraftFields(id: number, patch: Partial<DraftTodo>) {
    setDrafts((current) =>
      current.map((item) => (item.id === id ? { ...item, draft: { ...item.draft, ...patch } } : item))
    );
  }

  const selectedPoints = selected.reduce((total, { draft }) => total + (draft.storyPoints ?? 0), 0);
  const hasDrafts = drafts.length > 0;

  return (
    <Dialog open={open} onClose={pending ? undefined : onClose} fullWidth maxWidth="md" fullScreen={fullScreen}>
      <DialogHeader
        leading={<AiIconTile />}
        title="Generate todos"
        subtitle="Describe a feature. Review and edit the drafts before they reach the backlog."
        onClose={onClose}
        disabled={pending}
      />
      <DialogContent>
        <Stack spacing={2.5}>
          {error && (
            <Alert
              severity="error"
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => (add.error ? add.mutate(selected) : void runGenerate())}
                >
                  Try again
                </Button>
              }
            >
              {error.message}
            </Alert>
          )}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) 130px' },
              gap: 2,
              alignItems: 'start',
            }}
          >
            <FormTextField
              control={control}
              name="prompt"
              label="What should the team build?"
              placeholder="e.g. A profile page where people can change their name and photo"
              autoFocus
              multiline
              minRows={2}
              maxRows={6}
              fullWidth
              disabled={pending}
              slotProps={{ htmlInput: { maxLength: 2000 } }}
            />
            <FormTextField
              control={control}
              name="count"
              label="How many"
              type="number"
              fullWidth
              slotProps={{ htmlInput: { min: 1, max: 10 } }}
              disabled={pending}
            />
          </Box>

          {generate.isPending && (
            <Stack role="status" aria-label="Writing draft todos" spacing={1}>
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} variant="rounded" height={68} />
              ))}
            </Stack>
          )}

          {hasDrafts && !generate.isPending && (
            <Box>
              <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 1, pl: '9px', pr: 0.5 }}>
                <Checkbox
                  size="small"
                  checked={selected.length === drafts.length}
                  indeterminate={selected.length > 0 && selected.length < drafts.length}
                  onChange={(event) => {
                    const { checked } = event.target;
                    setDrafts((current) => current.map((item) => ({ ...item, selected: checked })));
                  }}
                  disabled={pending}
                  slotProps={{ input: { 'aria-label': 'Select all drafts' } }}
                  sx={{ p: 0.5 }}
                />
                <Typography sx={{ fontWeight: 600 }}>
                  {drafts.length} {drafts.length === 1 ? 'draft' : 'drafts'}
                </Typography>
                <Typography variant="body2" color="textSecondary" role="status" sx={{ flex: 1 }}>
                  {selected.length} selected · {formatPoints(selectedPoints)}
                </Typography>
                <Typography variant="caption" color="textSecondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                  Click a title or badge to change it
                </Typography>
              </Stack>
              <Stack component="ul" sx={{ listStyle: 'none', m: 0, p: 0, border: '1px solid', borderColor: 'divider', borderRadius: '10px' }}>
                {drafts.map((item, index) => (
                  <Box
                    key={item.id}
                    component="li"
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: 'auto minmax(0, 1fr)', sm: 'auto minmax(0, 1fr) auto' },
                      columnGap: 1,
                      alignItems: 'start',
                      p: 1,
                      borderTop: index ? '1px solid' : 0,
                      borderColor: 'divider',
                    }}
                  >
                    <Checkbox
                      size="small"
                      checked={item.selected}
                      onChange={(event) => updateDraft(item.id, { selected: event.target.checked })}
                      disabled={pending}
                      slotProps={{ input: { 'aria-label': `Add ${item.draft.title}` } }}
                      sx={{ p: 0.5, mt: '3px' }}
                    />
                    <Box sx={{ minWidth: 0, opacity: item.selected ? 1 : 0.6 }}>
                      <InputBase
                        fullWidth
                        multiline
                        value={item.draft.title}
                        onChange={(event) => updateDraftFields(item.id, { title: event.target.value.replace(/\n/g, ' ') })}
                        disabled={pending}
                        inputProps={{ 'aria-label': 'Draft title', maxLength: 200 }}
                        sx={{
                          px: 1,
                          py: '5px',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          lineHeight: 1.4,
                          border: '1px solid transparent',
                          borderRadius: '8px',
                          '&:hover': { borderColor: 'custom.borderStrong' },
                          '&.Mui-focused': {
                            borderColor: 'primary.main',
                            bgcolor: 'background.paper',
                            boxShadow: (t) => `0 0 0 3px ${t.palette.custom.focusRing}`,
                          },
                        }}
                      />
                      {item.draft.description && (
                        <Typography variant="body2" color="textSecondary" sx={{ px: 1, pb: 0.5, overflowWrap: 'anywhere' }}>
                          {item.draft.description}
                        </Typography>
                      )}
                    </Box>
                    <Stack
                      direction="row"
                      sx={{ gridColumn: { xs: '2', sm: 'auto' }, alignItems: 'center', pl: { xs: 0.5, sm: 0 }, opacity: item.selected ? 1 : 0.6 }}
                    >
                      <Select
                        value={item.draft.type}
                        onChange={(event) => updateDraftFields(item.id, { type: event.target.value as TodoType })}
                        renderValue={(type) => <TypeBadge type={type} />}
                        disabled={pending}
                        SelectDisplayProps={{ 'aria-label': `Type of ${item.draft.title}` }}
                        sx={badgeSelectSx}
                      >
                        {TODO_TYPES.map((type) => (
                          <MenuItem key={type} value={type}><TypeBadge type={type} /></MenuItem>
                        ))}
                      </Select>
                      <Select
                        value={item.draft.priority}
                        onChange={(event) => updateDraftFields(item.id, { priority: event.target.value as TodoPriority })}
                        renderValue={(priority) => <PriorityBadge priority={priority} />}
                        disabled={pending}
                        SelectDisplayProps={{ 'aria-label': `Priority of ${item.draft.title}` }}
                        sx={badgeSelectSx}
                      >
                        {TODO_PRIORITIES.map((priority) => (
                          <MenuItem key={priority} value={priority}><PriorityBadge priority={priority} /></MenuItem>
                        ))}
                      </Select>
                      <Select
                        displayEmpty
                        value={item.draft.storyPoints ?? ''}
                        onChange={(event) => {
                          const value = String(event.target.value);
                          updateDraftFields(item.id, { storyPoints: value === '' ? null : (Number(value) as StoryPoints) });
                        }}
                        renderValue={(points) => <PointsBadge points={points ? Number(points) : null} />}
                        disabled={pending}
                        SelectDisplayProps={{ 'aria-label': `Points of ${item.draft.title}` }}
                        sx={badgeSelectSx}
                      >
                        {STORY_POINTS.map((points) => (
                          <MenuItem key={points || 'none'} value={points}>
                            {points === '' ? 'No points' : formatPoints(points)}
                          </MenuItem>
                        ))}
                      </Select>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        {hasDrafts && (
          <Typography variant="caption" color="textSecondary" sx={{ flex: { xs: '1 0 100%', sm: 1 } }}>
            AI can make mistakes. Drafts you don't select are discarded.
          </Typography>
        )}
        <Button variant="outlined" color="inherit" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        {hasDrafts && (
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<ReplayOutlined />}
            onClick={() => void runGenerate()}
            disabled={prompt.trim().length < 3 || add.isPending}
            loading={generate.isPending}
            loadingPosition="start"
          >
            Generate again
          </Button>
        )}
        {hasDrafts ? (
          <Button
            variant="contained"
            onClick={() => add.mutate(selected)}
            disabled={selected.length === 0 || generate.isPending || selected.some(({ draft }) => !draft.title.trim())}
            loading={add.isPending}
            loadingPosition="start"
            startIcon={<AddOutlined />}
          >
            Add {selected.length} to backlog
          </Button>
        ) : (
          <Button
            variant="contained"
            onClick={() => void runGenerate()}
            disabled={prompt.trim().length < 3}
            loading={generate.isPending}
            loadingPosition="start"
            startIcon={<AiSparkleIcon sx={{ '--ai-from': 'currentColor', '--ai-to': 'currentColor' }} />}
          >
            Generate
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
