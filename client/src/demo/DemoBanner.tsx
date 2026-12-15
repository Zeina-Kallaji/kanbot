import { Box, Button, Link, Typography } from '@mui/material';
import { GitHub, InfoOutlined, RestartAltOutlined } from '@mui/icons-material';
import { DEMO_MODE, REPO_URL, resetDemoData } from './config';

/** A slim notice shown on every signed-in page while the app runs in demo mode. */
export default function DemoBanner() {
  if (!DEMO_MODE) return null;
  return (
    <Box
      role="note"
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        columnGap: 1.5,
        rowGap: 0.5,
        px: { xs: 2, sm: 3 },
        py: 0.75,
        bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(143, 176, 245, 0.08)' : 'rgba(25, 118, 210, 0.06)'),
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <InfoOutlined fontSize="small" color="primary" />
      <Typography variant="body2" sx={{ flex: 1, minWidth: 220 }}>
        <strong>Live demo</strong> — runs fully in your browser; your changes are saved only on this device.
      </Typography>
      <Button size="small" startIcon={<RestartAltOutlined />} onClick={resetDemoData}>
        Reset data
      </Button>
      <Link
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        variant="body2"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontWeight: 500 }}
      >
        <GitHub fontSize="small" /> Source code
      </Link>
    </Box>
  );
}
