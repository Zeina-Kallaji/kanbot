import {
  Box,
  Dialog,
  DialogContent,
  DialogActions,
  DialogTitle,
  Button,
  Typography,
  Stack,
} from '@mui/material';
import { WarningAmberRounded } from '@mui/icons-material';

interface Props {
  open: boolean;
  title: string;
  description: string;
  /** Name the action: "Delete todo", not "Confirm". */
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/** Small confirmation for destructive actions: warning icon, question, named action. */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  loading = false,
  onClose,
  onConfirm,
}: Props) {
  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogContent sx={{ pt: 3 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Box
            aria-hidden="true"
            sx={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'error.light',
              color: 'error.main',
            }}
          >
            <WarningAmberRounded />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <DialogTitle sx={{ p: 0, mb: 0.5 }}>{title}</DialogTitle>
            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
              {description}
            </Typography>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ borderTop: 0, pt: 0, pb: 2.5 }}>
        <Button onClick={onClose} disabled={loading}>
          {cancelText}
        </Button>
        <Button color="error" variant="contained" onClick={onConfirm} loading={loading}>
          {confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
