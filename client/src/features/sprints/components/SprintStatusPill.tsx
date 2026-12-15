import { Box } from '@mui/material';
import { SPRINT_STATUS_LABELS } from '../../../lib/labels';
import type { SprintStatus } from '../../../types/api';

const TONES: Record<SprintStatus, { bgcolor: string; color: string }> = {
  planned: { bgcolor: 'custom.sectionHeader', color: 'text.secondary' },
  active: { bgcolor: 'success.light', color: 'success.main' },
  completed: { bgcolor: 'custom.primarySoft', color: 'primary.main' },
};

export default function SprintStatusPill({ status }: { status: SprintStatus }) {
  return (
    <Box
      component="span"
      sx={{
        ...TONES[status],
        px: 1,
        borderRadius: 999,
        fontSize: '0.75rem',
        fontWeight: 600,
        lineHeight: '22px',
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      {SPRINT_STATUS_LABELS[status]}
    </Box>
  );
}
