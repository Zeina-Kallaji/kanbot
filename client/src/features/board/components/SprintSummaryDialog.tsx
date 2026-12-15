import { Alert, Box, Button, Dialog, DialogActions, DialogContent, Skeleton, Stack } from '@mui/material';
import { ContentCopyOutlined, ReplayOutlined } from '@mui/icons-material';
import { AiIconTile } from '../../../components/AiButton';
import DialogHeader from '../../../components/DialogHeader';
import { copyText } from '../../../lib/copyText';
import type { Sprint, SprintSummary } from '../../../types/api';
import SprintSummaryContent from '../../sprints/components/SprintSummaryContent';

interface SprintSummaryDialogProps {
  open: boolean;
  sprint: Sprint;
  summary: SprintSummary | null;
  isPending: boolean;
  error: string | null;
  onRegenerate: () => void;
  onClose: () => void;
}

export default function SprintSummaryDialog({
  open,
  sprint,
  summary,
  isPending,
  error,
  onRegenerate,
  onClose,
}: SprintSummaryDialogProps) {
  const { doneTodos, totalTodos, donePoints, totalPoints } = sprint.stats;
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogHeader
        leading={<AiIconTile />}
        title={`${sprint.name} summary`}
        subtitle="Written by the AI assistant. Review before sharing."
        onClose={onClose}
      />
      <DialogContent>
        <Stack spacing={2}>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {[`${doneTodos} of ${totalTodos} todos done`, `${donePoints} of ${totalPoints} pts done`].map((text) => (
              <Box
                key={text}
                component="span"
                sx={{
                  px: 1.25,
                  borderRadius: 999,
                  bgcolor: 'custom.sectionHeader',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  lineHeight: '24px',
                }}
              >
                {text}
              </Box>
            ))}
          </Stack>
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
          {isPending ? (
            <Box role="status" aria-label="Writing the sprint summary">
              {[92, 100, 70, 96, 60].map((width) => (
                <Skeleton key={width} variant="text" width={`${width}%`} sx={{ fontSize: '1.125rem' }} />
              ))}
            </Box>
          ) : (
            <SprintSummaryContent summary={summary} />
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between' }}>
        <Button
          variant="outlined"
            color="inherit"
          startIcon={<ReplayOutlined />}
          onClick={onRegenerate}
          loading={isPending}
          loadingPosition="start"
        >
          {summary ? 'Write again' : 'Write summary'}
        </Button>
        <Stack direction="row" spacing={1}>
          {summary && (
            <Button
              variant="outlined"
            color="inherit"
              startIcon={<ContentCopyOutlined />}
              disabled={isPending}
              onClick={() => void copyText(summary.content, 'Summary')}
            >
              Copy
            </Button>
          )}
          <Button variant="contained" onClick={onClose}>
            Done
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}
