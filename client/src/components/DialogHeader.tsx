import type { ReactNode } from 'react';
import { Box, DialogTitle, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { CloseRounded } from '@mui/icons-material';

interface DialogHeaderProps {
  title: ReactNode;
  /** One short line under the title, in muted text. */
  subtitle?: ReactNode;
  /** Optional element before the title (an icon or a key badge). */
  leading?: ReactNode;
  onClose?: () => void;
  /** Disables the close button while saving. */
  disabled?: boolean;
}

/**
 * The same header on every dialog: title, optional subtitle and a close
 * button, with a hairline under it. Use it in place of DialogTitle.
 */
export default function DialogHeader({ title, subtitle, leading, onClose, disabled }: DialogHeaderProps) {
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'flex-start',
        gap: 1.5,
        pl: 3,
        pr: 1.5,
        py: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
        mb: 2,
      }}
    >
      {leading && <Box sx={{ display: 'flex', alignItems: 'center', minHeight: 28, flexShrink: 0 }}>{leading}</Box>}
      <Box sx={{ flex: 1, minWidth: 0, pt: '2px' }}>
        <DialogTitle sx={{ p: 0, overflowWrap: 'anywhere' }}>{title}</DialogTitle>
        {subtitle && (
          <Typography variant="body2" sx={{ mt: 0.25 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {onClose && (
        <Tooltip title="Close">
          <span>
            <IconButton aria-label="Close" onClick={onClose} disabled={disabled} sx={{ color: 'text.secondary' }}>
              <CloseRounded fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      )}
    </Stack>
  );
}
