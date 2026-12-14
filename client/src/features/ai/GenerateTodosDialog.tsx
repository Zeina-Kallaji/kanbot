import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { AddOutlined } from '@mui/icons-material';
import DialogHeader from '../../components/DialogHeader';
import { AiSparkleIcon } from '../../components/AiButton';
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

const paperFieldSx = { minWidth: 0, '& .MuiOutlinedInput-root': { backgroundColor: 'background.paper' } };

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
    onSuccess: (response) =>
      setDrafts(response.todos.map((draft, id) => ({ id, selected: true, draft }))),
  });

  const add = useMutation({
    mutationFn: (items: DraftItem[]) =>
      createTodos(projectId, {
        todos: items.map(({ draft }) => ({
          title: draft.title,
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

  return (
    <Dialog
      open={open}
      onClose={pending ? undefined : onClose}
      fullWidth
      maxWidth="md"
      fullScreen={fullScreen}
      slotProps={{
        paper: {
          sx: {
            display: 'flex',
            flexDirection: 'column',
            width: { xs: '100%', sm: 'calc(100vw - 48px)' },
            maxWidth: { xs: '100%', sm: 820 },
            height: { xs: '100dvh', sm: 'auto' },
            maxHeight: { xs: '100dvh', sm: 'calc(100% - 48px)' },
            m: { xs: 0, sm: 3 },
            borderRadius: { xs: 0, sm: '14px' },
            overflow: 'hidden',
          },
        },
      }}
    >
      <DialogHeader
        leading={<Box sx={{ width: 32, height: 32, borderRadius: '10px', display: 'grid', placeItems: 'center', bgcolor: 'custom.primarySoft' }}><AiSparkleIcon fontSize="small" /></Box>}
        title="Generate todos"
        subtitle="Describe a feature and review the drafts before adding them."
        onClose={onClose}
        disabled={pending}
      />
      <DialogContent sx={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', px: 3, pt: 1, pb: 3 }}>
        <Stack sx={{ width: '100%', maxWidth: 680, mx: 'auto', gap: '20px' }}>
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
          <FormTextField
            control={control}
            name="prompt"
            label="Describe a feature…"
            multiline
            minRows={2}
            fullWidth
            disabled={pending || drafts.length > 0}
            slotProps={{ htmlInput: { maxLength: 2000 } }}
            sx={{
              mt: '8px',
              '& .MuiOutlinedInput-root': { backgroundColor: 'background.paper' },
              '& .MuiOutlinedInput-notchedOutline legend': { height: '14px' },
            }}
          />
          <FormTextField
            control={control}
            name="count"
            label="Number of todos"
            type="number"
            slotProps={{ htmlInput: { min: 1, max: 10 } }}
            disabled={pending || drafts.length > 0}
            sx={{ width: 260, maxWidth: '100%', alignSelf: 'flex-start', ...paperFieldSx }}
          />
          {generate.isPending && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }} role="status">
              <CircularProgress size={20} />
              <Typography>Generating draft todos…</Typography>
            </Stack>
          )}
          {drafts.length > 0 && (
            <Stack sx={{ gap: '20px' }}>
              {drafts.map((item) => (
                <Box
                  key={item.id}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '40px minmax(0, 1fr) 40px' },
                    justifyContent: 'center',
                    alignItems: 'start',
                    p: { xs: '16px', sm: '20px' },
                    backgroundColor: 'custom.todoCard',
                    border: '1px solid',
                    borderColor: 'custom.todoCardBorder',
                    borderRadius: '14px',
                    opacity: item.selected ? 1 : 0.6,
                    transition: 'opacity 200ms ease, border-color 200ms ease',
                    '&:hover': { borderColor: 'secondary.main' },
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                    <Checkbox
                      checked={item.selected}
                      onChange={(event) => updateDraft(item.id, { selected: event.target.checked })}
                      slotProps={{ input: { 'aria-label': `Add ${item.draft.title}` } }}
                      sx={{ p: 0.5 }}
                    />
                    <Typography sx={{ display: { xs: 'block', sm: 'none' } }}>Include</Typography>
                  </Stack>
                  <Stack sx={{ gap: '12px', gridColumn: { xs: '1', sm: '2' }, width: '100%', maxWidth: 560, minWidth: 0, justifySelf: 'center' }}>
                    <TextField
                      size="small"
                      label="Title"
                      value={item.draft.title}
                      onChange={(event) => updateDraftFields(item.id, { title: event.target.value })}
                      sx={paperFieldSx}
                    />
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' },
                        gap: '12px',
                        '@media (max-width:359px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
                      }}
                    >
                      <FormControl size="small" fullWidth sx={paperFieldSx}>
                        <InputLabel>Type</InputLabel>
                        <Select
                          label="Type"
                          value={item.draft.type}
                          onChange={(event) => updateDraftFields(item.id, { type: event.target.value as TodoType })}
                        >
                          {TODO_TYPES.map((type) => (
                            <MenuItem key={type} value={type}>{type}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <FormControl size="small" fullWidth sx={paperFieldSx}>
                        <InputLabel>Priority</InputLabel>
                        <Select
                          label="Priority"
                          value={item.draft.priority}
                          onChange={(event) => updateDraftFields(item.id, { priority: event.target.value as TodoPriority })}
                        >
                          {TODO_PRIORITIES.map((priority) => (
                            <MenuItem key={priority} value={priority}>{priority}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <FormControl
                        size="small"
                        fullWidth
                        sx={{ ...paperFieldSx, gridColumn: { xs: '1 / -1', sm: 'auto' }, '@media (max-width:359px)': { gridColumn: 'auto' } }}
                      >
                        <InputLabel>Points</InputLabel>
                        <Select
                          label="Points"
                          value={item.draft.storyPoints ?? ''}
                          onChange={(event) => {
                            const value = String(event.target.value);
                            updateDraftFields(item.id, {
                              storyPoints: value === '' ? null : (Number(value) as StoryPoints),
                            });
                          }}
                        >
                          {STORY_POINTS.map((points) => (
                            <MenuItem key={points || 'none'} value={points}>
                              {points === '' ? 'None' : points}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Box>
                  </Stack>
                </Box>
              ))}
            </Stack>
          )}
          <Typography variant="caption" color="text.secondary">
            AI can make mistakes. Review before saving.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions
        sx={{
          flexShrink: 0,
          flexWrap: 'wrap',
          gap: 1,
          px: 3,
          py: '14px',
          pb: { xs: 'calc(14px + env(safe-area-inset-bottom))', sm: '14px' },
          borderTop: 1,
          borderColor: 'divider',
          backgroundColor: 'background.paper',
        }}
      >
        <Button onClick={onClose} disabled={pending}>Cancel</Button>
        {drafts.length === 0 ? (
          <Button
            variant="contained"
            onClick={() => void runGenerate()}
            disabled={prompt.trim().length < 3}
            loading={generate.isPending}
            loadingPosition="start"
            startIcon={<AiSparkleIcon sx={{ '--ai-from': '#fff', '--ai-to': '#fff' }} />}
          >
            Generate
          </Button>
        ) : (
          <Button
            variant="contained"
            onClick={() => add.mutate(selected)}
            disabled={selected.length === 0}
            loading={add.isPending}
            loadingPosition="start"
            startIcon={<AddOutlined />}
          >
            Add {selected.length} to backlog
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
