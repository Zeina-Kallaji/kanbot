import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import { ReplayOutlined } from '@mui/icons-material';
import type { SprintSummary } from '../../../types/api';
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
      <DialogTitle sx={{ fontWeight: 700 }}>{sprintName} summary</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} sx={{ pt: 1 }}>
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
      <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
        <Button
          startIcon={isPending ? <CircularProgress size={16} /> : <ReplayOutlined />}
          onClick={onRegenerate}
          disabled={isPending}
        >
          {summary ? 'Regenerate' : 'Generate'}
        </Button>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
