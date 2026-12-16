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
  Stack,
  Typography,
} from '@mui/material';
import DialogHeader from '../../../components/DialogHeader';
import type { ProjectWithStats } from '../../../types/api';
import { useCreateProject } from '../../../hooks/projects/useCreateProject';
import { useUpdateProject } from '../../../hooks/projects/useUpdateProject';
import { FormTextField } from '../../../components/form/FormFields';
import { applyServerErrors } from '../../../lib/forms';
import { toast } from '../../../lib/toast';
import {
  PROJECT_FORM_FIELDS,
  projectFormDefaults,
  projectFormSchema,
  suggestProjectKey,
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
  const name = useWatch({ control, name: 'name' }) ?? '';
  const key = useWatch({ control, name: 'key' }) ?? '';
  const isEditing = Boolean(project);
  const suggestedKey = name.trim() ? suggestProjectKey(name) : 'KAN';
  const exampleKey = key.trim().toUpperCase() || project?.key || suggestedKey;

  const submit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const data = toProjectRequest(values);
      if (project) {
        await updateMutation.mutateAsync({ projectId: project.id, data });
        toast.success(`${values.name} updated.`);
      } else {
        const response = await createMutation.mutateAsync(data);
        toast.success(`${response.project.name} created.`);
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
          <Box>
            <FormTextField
              control={control}
              name="key"
              label="Project key (optional)"
              fullWidth
              disabled={isSubmitting}
              helperText={
                isEditing
                  ? '2–6 letters. Existing todo keys keep their old prefix.'
                  : '2–6 letters. Leave it empty to use the one made from the name.'
              }
              placeholder={project?.key ?? suggestedKey}
              slotProps={{ htmlInput: { maxLength: 6, style: { textTransform: 'uppercase', fontWeight: 600 } } }}
            />
            <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
              <Typography variant="body2" color="textSecondary">
                {isEditing ? 'New todos will look like' : 'Todos will look like'}
              </Typography>
              {(isEditing ? ['12'] : ['1', '2']).map((number) => (
                <Box
                  key={number}
                  component="span"
                  sx={{
                    px: 1,
                    borderRadius: 999,
                    bgcolor: 'custom.primarySoft',
                    color: 'primary.main',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    lineHeight: '22px',
                  }}
                >
                  {exampleKey}-{number}
                </Box>
              ))}
            </Stack>
          </Box>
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
        <Button variant="outlined" color="inherit" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={isSubmitting}>
          {isEditing ? 'Save changes' : 'Create project'}
        </Button>
      </DialogActions>
    </form>
  );
}
