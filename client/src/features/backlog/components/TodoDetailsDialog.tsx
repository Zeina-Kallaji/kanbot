import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { DeleteOutlineRounded } from '@mui/icons-material';
import { formatDistanceToNow, parseISO } from 'date-fns';
import ConfirmDialog from '../../../components/ConfirmDialog';
import { TodoPreview, UnsavedTodoPreview } from '../../../components/ConfirmPreviews';
import DialogHeader from '../../../components/DialogHeader';
import { PriorityIcon, TypeBadge, TypeIcon } from '../../../components/TodoLabels';
import { FormChipsField, FormSelect, FormTextField } from '../../../components/form/FormFields';
import { applyServerErrors } from '../../../lib/forms';
import { PRIORITY_LABELS, STATUS_COLORS, TODO_STATUS_LABELS, TYPE_LABELS } from '../../../lib/labels';
import {
  STORY_POINTS,
  TODO_PRIORITIES,
  TODO_STATUSES,
  TODO_TYPES,
  type Todo,
  type UpdateTodoRequest,
} from '../../../types/api';
import { canMoveTo } from '../../board/boardFlow';
import {
  MAX_LABEL_LENGTH,
  TODO_FORM_FIELDS,
  formValuesToUpdate,
  todoFormSchema,
  todoToFormValues,
  type TodoFormValues,
} from '../todoForm';

interface SprintOption {
  id: string;
  name: string;
}

interface TodoDetailsDialogProps {
  open: boolean;
  todo: Todo | null;
  sprints?: SprintOption[];
  /** Labels already used in the project, offered as suggestions. */
  labelSuggestions?: string[];
  onClose: () => void;
  /** Rejects on failure: validation details show under the matching fields. */
  onSave: (data: UpdateTodoRequest) => Promise<void>;
  onDelete?: () => Promise<void>;
  isSaving?: boolean;
  isDeleting?: boolean;
}

const TYPE_OPTIONS = TODO_TYPES.map((type) => ({ value: type, label: TYPE_LABELS[type], icon: <TypeIcon type={type} /> }));
const STATUS_OPTIONS = TODO_STATUSES.map((status) => ({
  value: status,
  label: TODO_STATUS_LABELS[status],
  icon: <Box sx={{ width: 8, height: 8, mx: '5px', borderRadius: '50%', bgcolor: STATUS_COLORS[status] }} />,
}));
const PRIORITY_OPTIONS = [...TODO_PRIORITIES].reverse().map((priority) => ({
  value: priority,
  label: PRIORITY_LABELS[priority],
  icon: <PriorityIcon priority={priority} />,
}));

function timeAgo(iso: string): string {
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return '';
  }
}
const POINT_OPTIONS = [
  { value: '', label: 'No points' },
  ...STORY_POINTS.map((points) => ({ value: String(points), label: String(points) })),
];

/** View and edit every field of a todo (BL-3), delete it (BL-4). */
export default function TodoDetailsDialog({ open, todo, ...props }: TodoDetailsDialogProps) {
  if (!open || !todo) return null;
  // A new form per todo: default values come from the todo when it opens.
  return <TodoDetailsForm key={todo.id} todo={todo} {...props} />;
}

function TodoDetailsForm({
  todo,
  sprints = [],
  labelSuggestions = [],
  onClose,
  onSave,
  onDelete,
  isSaving = false,
  isDeleting = false,
}: Omit<TodoDetailsDialogProps, 'open' | 'todo'> & { todo: Todo }) {
  const theme = useTheme();
  // Phones get a full-screen sheet: the form has 9 fields.
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const twoColumns = useMediaQuery(theme.breakpoints.up('md'));
  const [confirm, setConfirm] = useState<'discard' | 'delete' | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isDirty, isSubmitting },
  } = useForm<TodoFormValues>({
    resolver: zodResolver(todoFormSchema),
    defaultValues: todoToFormValues(todo),
  });

  const currentTitle = useWatch({ control, name: 'title' });
  // The workflow moves one column at a time, so only the next steps are offered.
  const statusOptions = STATUS_OPTIONS.filter(({ value }) => canMoveTo(todo.status, value));
  const busy = isSaving || isDeleting || isSubmitting;

  // A todo whose sprint is not in the list (e.g. completed) still shows its sprint.
  const sprintOptions = [
    { value: '', label: 'Backlog' },
    ...sprints.map((sprint) => ({ value: sprint.id, label: sprint.name })),
    ...(todo.sprintId && !sprints.some((sprint) => sprint.id === todo.sprintId)
      ? [{ value: todo.sprintId, label: 'Current sprint' }]
      : []),
  ];

  function requestClose() {
    if (busy) return;
    if (isDirty) setConfirm('discard');
    else onClose();
  }

  const submit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await onSave(formValuesToUpdate(values));
      onClose();
    } catch (error) {
      setServerError(applyServerErrors(error, setError, TODO_FORM_FIELDS, 'Failed to update todo.'));
    }
  });

  async function handleDelete() {
    if (!onDelete) return;
    try {
      await onDelete();
      setConfirm(null);
      onClose();
    } catch {
      // The parent shows the error.
    }
  }

  return (
    <>
      <Dialog open onClose={requestClose} fullWidth maxWidth="md" fullScreen={fullScreen}>
        <Box
          component="form"
          noValidate
          onSubmit={submit}
          onKeyDown={(event) => {
            // Ctrl/Cmd + Enter saves from anywhere in the form.
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && isDirty && !busy) {
              event.preventDefault();
              void submit();
            }
          }}
          sx={{ display: 'contents' }}
        >
          <DialogHeader
            leading={<TypeBadge type={todo.type} />}
            title={todo.key}
            subtitle={`Created ${timeAgo(todo.createdAt)} · updated ${timeAgo(todo.updatedAt)}`}
            onClose={requestClose}
            disabled={busy}
          />

          <DialogContent sx={{ p: 0, display: 'flex', flexDirection: twoColumns ? 'row' : 'column', mt: -2 }}>
            <Stack spacing={2.5} sx={{ flex: 1, minWidth: 0, p: 3 }}>
              {serverError && <Alert severity="error">{serverError}</Alert>}
              <FormTextField
                control={control}
                name="title"
                label="Title"
                fullWidth
                required
                disabled={busy}
                slotProps={{ htmlInput: { style: { fontSize: '1rem', fontWeight: 600 } } }}
              />
              <FormTextField
                control={control}
                name="description"
                label="Description"
                fullWidth
                multiline
                minRows={twoColumns ? 10 : 4}
                placeholder="Add details, acceptance criteria, links..."

                disabled={busy}
              />
            </Stack>
            <Stack
              component="aside"
              aria-label="Todo properties"
              spacing={2}
              sx={{
                width: { md: 300 },
                flexShrink: 0,
                p: 3,
                bgcolor: 'custom.surfaceSecondary',
                borderLeft: { md: '1px solid' },
                borderTop: { xs: '1px solid', md: 0 },
                borderColor: { xs: 'divider', md: 'divider' },
              }}
            >
              <FormSelect control={control} name="status" label="Status" options={statusOptions} disabled={busy} />
              <FormSelect control={control} name="priority" label="Priority" options={PRIORITY_OPTIONS} disabled={busy} />
              <FormSelect control={control} name="type" label="Type" options={TYPE_OPTIONS} disabled={busy} />
              <FormSelect control={control} name="storyPoints" label="Story points" options={POINT_OPTIONS} disabled={busy} />
              <FormSelect control={control} name="sprintId" label="Sprint" options={sprintOptions} disabled={busy} />
              <FormTextField control={control} name="dueDate" label="Due date" type="date" fullWidth disabled={busy} />
              <FormChipsField
                control={control}
                name="labels"
                label="Labels"
                suggestions={labelSuggestions}
                helperText="Press Enter or a comma to add."
                maxLength={MAX_LABEL_LENGTH}
                disabled={busy}
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ justifyContent: 'space-between' }}>
            {onDelete ? (
              <Button
                color="error"
                startIcon={<DeleteOutlineRounded />}
                onClick={() => setConfirm('delete')}
                disabled={busy}
              >
                Delete
              </Button>
            ) : (
              <span />
            )}
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', '& .MuiButton-root': { whiteSpace: 'nowrap' } }}>
              {isDirty && (
                <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' }, mr: 1 }} aria-live="polite">
                  Unsaved changes
                </Typography>
              )}
              <Button variant="outlined" color="inherit" onClick={requestClose} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={!isDirty} loading={isSaving || isSubmitting}>
                Save changes
              </Button>
            </Stack>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={confirm === 'discard'}
        tone="leave"
        title="Leave without saving?"
        description="Your changes to this todo will be lost."
        preview={<UnsavedTodoPreview todo={todo} title={currentTitle} />}
        confirmText="Leave"
        cancelText="Keep editing"
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          onClose();
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this todo?"
        description="It will be gone for good. You can't undo this."
        preview={<TodoPreview todo={todo} />}
        confirmText="Delete todo"
        loading={isDeleting}
        onClose={() => setConfirm(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
