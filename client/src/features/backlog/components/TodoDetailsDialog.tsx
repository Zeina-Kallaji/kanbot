import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ConfirmDialog from '../../../components/ConfirmDialog';
import { FormChipsField, FormSelect, FormTextField } from '../../../components/form/FormFields';
import { applyServerErrors } from '../../../lib/forms';
import { TODO_STATUS_LABELS } from '../../../lib/labels';
import {
  STORY_POINTS,
  TODO_PRIORITIES,
  TODO_STATUSES,
  TODO_TYPES,
  type Todo,
  type UpdateTodoRequest,
} from '../../../types/api';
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

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

const TYPE_OPTIONS = TODO_TYPES.map((type) => ({ value: type, label: capitalize(type) }));
const STATUS_OPTIONS = TODO_STATUSES.map((status) => ({ value: status, label: TODO_STATUS_LABELS[status] }));
const PRIORITY_OPTIONS = TODO_PRIORITIES.map((priority) => ({ value: priority, label: capitalize(priority) }));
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
      <Dialog open onClose={requestClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
        <Box component="form" noValidate onSubmit={submit} sx={{ display: 'contents' }}>
          <DialogTitle sx={{ fontWeight: 700 }}>
            Todo Details
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
              {todo.key}
            </Typography>
          </DialogTitle>

          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              {serverError && <Alert severity="error">{serverError}</Alert>}
              <FormTextField control={control} name="title" label="Title" fullWidth required disabled={busy} />
              <FormTextField
                control={control}
                name="description"
                label="Description"
                fullWidth
                multiline
                minRows={3}
                disabled={busy}
              />
              <FormSelect control={control} name="type" label="Type" options={TYPE_OPTIONS} disabled={busy} />
              <FormSelect control={control} name="status" label="Status" options={STATUS_OPTIONS} disabled={busy} />
              <FormSelect control={control} name="priority" label="Priority" options={PRIORITY_OPTIONS} disabled={busy} />
              <FormSelect control={control} name="storyPoints" label="Story Points" options={POINT_OPTIONS} disabled={busy} />
              <FormChipsField
                control={control}
                name="labels"
                label="Labels"
                suggestions={labelSuggestions}
                helperText="Press Enter or a comma to add a label."
                maxLength={MAX_LABEL_LENGTH}
                disabled={busy}
              />
              <FormTextField
                control={control}
                name="dueDate"
                label="Due Date"
                type="date"
                fullWidth
                disabled={busy}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <FormSelect control={control} name="sprintId" label="Sprint" options={sprintOptions} disabled={busy} />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
            {onDelete ? (
              <Button color="error" onClick={() => setConfirm('delete')} disabled={busy}>
                Delete
              </Button>
            ) : (
              <span />
            )}
            <Stack direction="row" spacing={1} sx={{ '& .MuiButton-root': { whiteSpace: 'nowrap' } }}>
              <Button onClick={requestClose} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={busy || !isDirty}>
                {isSaving || isSubmitting ? 'Saving...' : 'Save changes'}
              </Button>
            </Stack>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard changes?"
        description="You have unsaved changes. Are you sure you want to discard them?"
        confirmText="Discard changes"
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          onClose();
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete todo?"
        description={`Are you sure you want to delete "${todo.title}"? This action cannot be undone.`}
        confirmText="Delete"
        loading={isDeleting}
        onClose={() => setConfirm(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
