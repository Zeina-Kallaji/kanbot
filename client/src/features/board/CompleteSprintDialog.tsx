import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  FormControlLabel,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Checkbox,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import type { CompleteSprintRequest, Sprint } from '../../types/api';
import DialogHeader from '../../components/DialogHeader';

interface CompleteSprintDialogProps {
  open: boolean;
  sprint: Sprint;
  plannedSprints: Sprint[];
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (data: CompleteSprintRequest) => Promise<void>;
}

export default function CompleteSprintDialog({
  open,
  sprint,
  plannedSprints,
  isSaving,
  onClose,
  onSubmit,
}: CompleteSprintDialogProps) {
  const [moveUnfinishedTo, setMoveUnfinishedTo] = useState('backlog');
  const [generateAiSummary, setGenerateAiSummary] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const unfinishedCount = sprint.stats.totalTodos - sprint.stats.doneTodos;

  async function handleSubmit() {
    setError(null);
    try {
      await onSubmit({ moveUnfinishedTo, generateAiSummary });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to complete the sprint.'
      );
    }
  }

  return (
    <Dialog
      open={open}
      onClose={isSaving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogHeader
        title={`Complete ${sprint.name}`}
        subtitle={`${sprint.stats.doneTodos} done · ${unfinishedCount} unfinished`}
        onClose={onClose}
        disabled={isSaving}
      />
      <DialogContent>
        <Stack spacing={2.5}>
          {error && <Alert severity="error">{error}</Alert>}
          {unfinishedCount === 0 && (
            <Typography variant="body2" sx={{ color: 'text.primary' }}>
              Every todo is done. Nice work.
            </Typography>
          )}
          {unfinishedCount > 0 && (
            <FormControl fullWidth>
              <InputLabel id="unfinished-todos-label">
                Move unfinished todos to
              </InputLabel>
              <Select
                labelId="unfinished-todos-label"
                label="Move unfinished todos to"
                value={moveUnfinishedTo}
                onChange={(event) => setMoveUnfinishedTo(event.target.value)}
              >
                <MenuItem value="backlog">Backlog</MenuItem>
                {plannedSprints.map((plannedSprint) => (
                  <MenuItem key={plannedSprint.id} value={plannedSprint.id}>
                    {plannedSprint.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          <Divider />
          <FormControl>
            <FormControlLabel
              control={
                <Checkbox
                  checked={generateAiSummary}
                  onChange={(event) => setGenerateAiSummary(event.target.checked)}
                  disabled={isSaving}
                />
              }
              label="Generate AI summary"
            />
            <FormHelperText sx={{ ml: 4 }}>
              Opens the summary in Sprints history
            </FormHelperText>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSaving}>Cancel</Button>
        <Button variant="contained" onClick={() => void handleSubmit()} loading={isSaving}>
          Complete sprint
        </Button>
      </DialogActions>
    </Dialog>
  );
}
