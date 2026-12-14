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
  Stack,
} from '@mui/material';
import { DeleteOutlineRounded } from '@mui/icons-material';
import DialogHeader from '../../../components/DialogHeader';
import { FormTextField } from '../../../components/form/FormFields';
import { applyServerErrors } from '../../../lib/forms';
import type {
  CreateSprintRequest,
  Sprint,
  StartSprintRequest,
  UpdateSprintRequest,
} from '../../../types/api';
import {
  SPRINT_FORM_FIELDS,
  sprintFormDefaults,
  sprintFormSchema,
  toCreateSprintRequest,
  toStartSprintRequest,
  toUpdateSprintRequest,
  type SprintFormValues,
} from '../sprintForm';

interface SprintDialogBaseProps {
  open: boolean;
  sprint?: Sprint | null;
  isSaving: boolean;
  onClose: () => void;
  onDelete?: () => void;
}

type SprintDialogProps = SprintDialogBaseProps &
  (
    | { mode: 'create'; onSubmit: (data: CreateSprintRequest) => Promise<void> }
    | { mode: 'edit'; onSubmit: (data: UpdateSprintRequest) => Promise<void> }
    | { mode: 'start'; onSubmit: (data: StartSprintRequest) => Promise<void> }
  );

const TITLES = { create: 'Create sprint', edit: 'Edit sprint', start: 'Start sprint' } as const;
const SUBTITLES = {
  create: 'Plan a timebox, then drag todos into it from the backlog.',
  edit: 'Change the name, goal or dates.',
  start: 'Confirm the dates. The sprint opens on the board.',
} as const;

/** Create (SPR-1), edit (SPR-2) or start (SPR-3) a sprint. Mount it when it opens. */
export default function SprintDialog(props: SprintDialogProps) {
  const { mode, open, sprint, isSaving, onClose, onDelete } = props;
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<SprintFormValues>({
    resolver: zodResolver(sprintFormSchema(mode)),
    defaultValues: sprintFormDefaults(mode, sprint),
  });
  const busy = isSaving || isSubmitting;

  const submit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      if (props.mode === 'start') await props.onSubmit(toStartSprintRequest(values));
      else if (props.mode === 'create') await props.onSubmit(toCreateSprintRequest(values));
      else await props.onSubmit(toUpdateSprintRequest(values));
      onClose();
    } catch (error) {
      setServerError(applyServerErrors(error, setError, SPRINT_FORM_FIELDS, 'Unable to save the sprint.'));
    }
  });

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="sm">
      <Box component="form" noValidate onSubmit={submit} sx={{ display: 'contents' }}>
        <DialogHeader
          title={mode === 'create' ? TITLES.create : `${TITLES[mode]}: ${sprint?.name ?? ''}`}
          subtitle={SUBTITLES[mode]}
          onClose={onClose}
          disabled={busy}
        />
        <DialogContent>
          <Stack spacing={2.5}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            {mode !== 'start' && (
              <>
                <FormTextField
                  control={control}
                  name="name"
                  label={mode === 'create' ? 'Name (optional)' : 'Name'}
                  required={mode === 'edit'}
                  placeholder={mode === 'create' ? 'Leave empty for the next sprint number' : undefined}
                  disabled={busy}
                  slotProps={{ htmlInput: { maxLength: 80 } }}
                />
                <FormTextField
                  control={control}
                  name="goal"
                  label="Goal"
                  placeholder="What should this sprint achieve?"
                  multiline
                  minRows={2}
                  disabled={busy}
                  slotProps={{ htmlInput: { maxLength: 300 } }}
                />
              </>
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormTextField
                control={control}
                name="startDate"
                label="Start date"
                type="date"
                fullWidth
                required={mode === 'start'}
                disabled={busy}
              />
              <FormTextField
                control={control}
                name="endDate"
                label="End date"
                type="date"
                fullWidth
                required={mode === 'start'}
                disabled={busy}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'space-between' }}>
          {mode === 'edit' && onDelete ? (
            <Button color="error" startIcon={<DeleteOutlineRounded />} onClick={onDelete} disabled={busy}>
              Delete sprint
            </Button>
          ) : (
            <span />
          )}
          <Stack direction="row" spacing={1}>
            <Button onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" loading={busy}>
              {mode === 'start' ? 'Start sprint' : mode === 'create' ? 'Create sprint' : 'Save changes'}
            </Button>
          </Stack>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
