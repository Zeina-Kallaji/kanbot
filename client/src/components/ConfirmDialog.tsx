import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Box, Button, Dialog, DialogTitle, TextField, Typography } from '@mui/material';
import { RADIUS } from '../theme/theme';

interface Props {
  open: boolean;
  /** A short question naming the thing: "Delete Sprint 3?" */
  title: string;
  description: string;
  /** The thing that is affected, drawn small (see ConfirmPreviews). */
  preview?: ReactNode;
  /** Name the action: "Delete todo", not "Confirm". */
  confirmText?: string;
  cancelText?: string;
  /**
   * "delete": confirming is the red button.
   * "leave": staying is the main button, confirming is the quiet one.
   * "confirm": nothing is lost, so confirming is the main button.
   */
  tone?: 'delete' | 'leave' | 'confirm';
  /** The user must type this before confirming (for the riskiest actions). */
  confirmPhrase?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/** Small confirmation: what is affected, one question, two equal buttons. */
export default function ConfirmDialog({ open, loading = false, onClose, ...content }: Props) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      fullWidth
      slotProps={{
        paper: {
          // A short question belongs in the middle, also on phones, where the
          // larger dialogs sit at the bottom (see MuiDialog in theme.ts).
          sx: (theme) => ({
            maxWidth: 400,
            [theme.breakpoints.down('sm')]: {
              m: '16px',
              width: 'calc(100% - 32px)',
              maxWidth: 400,
              maxHeight: 'calc(100% - 32px)',
              alignSelf: 'center',
              borderRadius: `${RADIUS.dialog}px`,
            },
          }),
        },
      }}
    >
      {/* Unmounts when closed, so the typed phrase never survives to the next opening. */}
      <ConfirmContent
        {...content}
        loading={loading}
        onClose={onClose}
        titleId={titleId}
        descriptionId={descriptionId}
      />
    </Dialog>
  );
}

function ConfirmContent({
  title,
  description,
  preview,
  confirmText = 'Delete',
  cancelText = 'Keep it',
  tone = 'delete',
  confirmPhrase,
  loading,
  onClose,
  onConfirm,
  titleId,
  descriptionId,
}: Omit<Props, 'open'> & { titleId: string; descriptionId: string }) {
  const [typed, setTyped] = useState('');
  const allowed = !confirmPhrase || typed.trim().toUpperCase() === confirmPhrase.toUpperCase();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // Dialogs are portaled, but React events still bubble to a parent form.
    event.stopPropagation();
    if (allowed && !loading) onConfirm();
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit} sx={{ p: 1, overflowY: 'auto' }}>
      {preview && (
        <Box
          sx={{
            minHeight: 124,
            px: 3,
            py: 1.5,
            borderRadius: 1,
            bgcolor: 'custom.sectionHeader',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {preview}
        </Box>
      )}
      <Box sx={{ px: 1.5, pt: 2.5, textAlign: 'center' }}>
        <DialogTitle id={titleId} sx={{ p: 0, overflowWrap: 'anywhere' }}>
          {title}
        </DialogTitle>
        <Typography id={descriptionId} color="textSecondary" sx={{ mt: 0.75, overflowWrap: 'anywhere', textWrap: 'balance' }}>
          {description}
        </Typography>
      </Box>
      {confirmPhrase && (
        <Box sx={{ px: 1.5, pt: 2 }}>
          <TextField
            fullWidth
            autoFocus
            autoComplete="off"
            label={`Type ${confirmPhrase} to confirm`}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            disabled={loading}
            slotProps={{
              htmlInput: {
                spellCheck: false,
                style: { textAlign: 'center', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' },
              },
            }}
          />
        </Box>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25, p: 1.5, pt: 2.5 }}>
        {tone === 'leave' ? (
          <>
            <Button type="submit" variant="outlined" color="inherit" loading={loading}>
              {confirmText}
            </Button>
            <Button variant="contained" onClick={onClose} disabled={loading} autoFocus>
              {cancelText}
            </Button>
          </>
        ) : (
          <>
            <Button variant="outlined" color="inherit" onClick={onClose} disabled={loading} autoFocus={tone === 'delete' && !confirmPhrase}>
              {cancelText}
            </Button>
            <Button
              type="submit"
              variant="contained"
              color={tone === 'delete' ? 'error' : 'primary'}
              loading={loading}
              disabled={!allowed}
              autoFocus={tone === 'confirm'}
            >
              {confirmText}
            </Button>
          </>
        )}
      </Box>
    </Box>
  );
}
