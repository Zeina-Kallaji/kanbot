import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
} from '@mui/material';
import DialogHeader from '../../../components/DialogHeader';
import type { ProjectWithStats } from '../../../types/api';
import { useCreateProject } from '../../../hooks/projects/useCreateProject';
import { useUpdateProject } from '../../../hooks/projects/useUpdateProject';
import { FormTextField } from '../../../components/form/FormFields';
import { applyServerErrors } from '../../../lib/forms';
import {
  PROJECT_FORM_FIELDS,
  projectFormDefaults,
  projectFormSchema,
  toProjectRequest,
  type ProjectFormInput,
  type ProjectFormValues,
} from '../projectForm';

interface Props {
  open: boolean;
  project: ProjectWithStats | null;
  onClose: () => void;
}

/** Create (PRJ-2) or edit (PRJ-3) a project. */
export function ProjectFormDialog({ open, project, onClose }: Props) {
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject();
  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onClose={isPending ? undefined : onClose} maxWidth="sm" fullWidth>
      {/* Dialog content unmounts when closed, so each opening starts a fresh form. */}
      <ProjectForm
        project={project}
        onClose={onClose}
        createMutation={createMutation}
        updateMutation={updateMutation}
      />
    </Dialog>
  );
}

interface ProjectFormProps extends Omit<Props, 'open'> {
  createMutation: ReturnType<typeof useCreateProject>;
  updateMutation: ReturnType<typeof useUpdateProject>;
}

function ProjectForm({ project, onClose, createMutation, updateMutation }: ProjectFormProps) {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<ProjectFormInput, unknown, ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: projectFormDefaults(project),
  });
  const description = useWatch({ control, name: 'description' }) ?? '';
  const isEditing = Boolean(project);

  const submit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const data = toProjectRequest(values);
      if (project) {
        await updateMutation.mutateAsync({ projectId: project.id, data });
      } else {
        const response = await createMutation.mutateAsync(data);
        navigate(`/projects/${response.project.id}/backlog`);
      }
      onClose();
    } catch (error) {
      setServerError(applyServerErrors(error, setError, PROJECT_FORM_FIELDS));
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader
        title={isEditing ? 'Edit project' : 'Create project'}
        subtitle={isEditing ? 'Update the name, key or description.' : 'A project holds your backlog, sprints and board.'}
        onClose={onClose}
        disabled={isSubmitting}
      />
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {serverError && (
            <Alert severity="error" onClose={() => setServerError(null)}>
              {serverError}
            </Alert>
          )}
          <FormTextField
            control={control}
            name="name"
            label="Project name"
            placeholder="e.g. Mobile App"
            required
            fullWidth
            autoFocus
            disabled={isSubmitting}
            slotProps={{ htmlInput: { maxLength: 80 } }}
          />
          <FormTextField
            control={control}
            name="key"
            label="Project key (optional)"
            fullWidth
            disabled={isSubmitting}
            helperText={
              isEditing
                ? '2–6 letters. Existing todo keys keep their old prefix.'
                : '2–6 letters, used in todo keys like KAN-12. Generated if empty.'
            }
            placeholder={isEditing ? project?.key : 'e.g. KAN'}
            slotProps={{ htmlInput: { maxLength: 6, style: { textTransform: 'uppercase' } } }}
          />
          <FormTextField
            control={control}
            name="description"
            label="Description"
            fullWidth
            multiline
            rows={4}
            disabled={isSubmitting}
            placeholder="What is this project about?"
            helperText={`${description.length}/500 characters`}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={isSubmitting}>
          {isEditing ? 'Save changes' : 'Create project'}
        </Button>
      </DialogActions>
    </form>
  );
}
