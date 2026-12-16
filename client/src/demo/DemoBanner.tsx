import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { GitHub, RestartAltOutlined } from '@mui/icons-material';
import ConfirmDialog from '../components/ConfirmDialog';
import { DEMO_MODE, REPO_URL, resetDemoData } from './config';

/** On phones the actions shrink to their icons, so the notice stays on one line. */
const actionSx = {
  flexShrink: 0,
  minHeight: { xs: 40, sm: 32 },
  minWidth: { xs: 40, sm: 0 },
  px: { xs: 0, sm: 1.5 },
  color: 'text.secondary',
  '&:hover': { color: 'text.primary', bgcolor: 'action.hover' },
  '& .MuiButton-startIcon': { m: { xs: 0, sm: '0 6px 0 0' } },
  '& .action-label': { display: { xs: 'none', sm: 'inline' } },
} as const;

/** A slim, one-line notice shown on every signed-in page while the app runs in demo mode. */
export default function DemoBanner() {
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!DEMO_MODE) return null;
  return (
    <Box
      role="note"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        minHeight: 40,
        pl: { xs: 2, sm: 3 },
        pr: { xs: 1, sm: 1.5 },
        bgcolor: 'custom.sectionHeader',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
        <Box component="strong" sx={{ fontWeight: 600, color: 'text.primary' }}>
          Live demo
        </Box>
        {' · '}
        <Box component="span" sx={{ display: { md: 'none' } }}>
          Saved on this device
        </Box>
        <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
          Runs fully in your browser, and your changes are saved only on this device
        </Box>
      </Typography>
      <Button
        size="small"
        aria-label="Reset data"
        startIcon={<RestartAltOutlined />}
        onClick={() => setConfirmOpen(true)}
        sx={actionSx}
      >
        <span className="action-label">Reset data</span>
      </Button>
      <Button
        size="small"
        aria-label="Source code"
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        startIcon={<GitHub />}
        sx={actionSx}
      >
        <span className="action-label">Source code</span>
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        title="Reset the demo data?"
        description="Your changes are removed and the sample project comes back."
        confirmText="Reset data"
        cancelText="Keep changes"
        onClose={() => setConfirmOpen(false)}
        onConfirm={resetDemoData}
      />
    </Box>
  );
}
