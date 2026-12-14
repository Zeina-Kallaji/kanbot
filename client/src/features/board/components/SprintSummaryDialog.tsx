import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  Typography,
} from '@mui/material';
import { ReplayOutlined } from '@mui/icons-material';
import type { SprintSummary } from '../../../types/api';
import DialogHeader from '../../../components/DialogHeader';
import SprintSummaryContent from '../../sprints/components/SprintSummaryContent';

interface SprintSummaryDialogProps {
  open: boolean;
  sprintName: string;
  summary: SprintSummary | null;
  isPending: boolean;
  error: string | null;
  onRegenerate: () => void;
  onClose: () => void;
}

export default function SprintSummaryDialog({
  open,
  sprintName,
  summary,
  isPending,
  error,
  onRegenerate,
  onClose,
}: SprintSummaryDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogHeader title={`${sprintName} summary`} subtitle="Written by the AI assistant. Review before sharing." onClose={onClose} />
      <DialogContent>
        <Stack spacing={1.5}>
          {isPending && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }} role="status">
              <CircularProgress size={20} />
              <Typography color="text.secondary">Generating sprint summary…</Typography>
            </Stack>
          )}
          {error && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={onRegenerate}>
                  Try again
                </Button>
              }
            >
              {error}
            </Alert>
          )}
          {(summary || !isPending) && <SprintSummaryContent summary={summary} />}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between' }}>
        <Button variant="outlined" startIcon={<ReplayOutlined />} onClick={onRegenerate} loading={isPending} loadingPosition="start">
          {summary ? 'Regenerate' : 'Generate'}
        </Button>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
