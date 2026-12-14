// client/src/features/backlog/components/BacklogHeader.tsx

import { Box, Container, Stack, Typography } from '@mui/material';
import FormatListBulletedRounded from '@mui/icons-material/FormatListBulletedRounded';
import ThemeToggle from '../../../components/ThemeToggle';
import AiButton from '../../../components/AiButton';
import { formatPoints } from '../../../lib/labels';
import {
  pageHeaderContentSx,
  pageHeaderIconSx,
  pageHeaderSx,
  pageHeaderTitleSx,
} from '../../../components/layout/pageHeaderStyles';

interface BacklogHeaderProps {
  totalTasks: number;
  totalPoints: number;
  onAskAI: () => void;
}

export default function BacklogHeader({
  totalTasks,
  totalPoints,
  onAskAI,
}: BacklogHeaderProps) {
  return (
    <Box component="header" sx={pageHeaderSx}>
      <Container maxWidth="lg">
        <Box sx={pageHeaderContentSx}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={{ xs: 0.25, sm: 1.5 }}
            sx={{ alignItems: { sm: 'baseline' }, minWidth: 0 }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <FormatListBulletedRounded sx={pageHeaderIconSx} />
              <Typography variant="h1" sx={pageHeaderTitleSx}>
                Backlog
              </Typography>
            </Stack>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontSize: '0.875rem' }}
            >
              {totalTasks} {totalTasks === 1 ? 'todo' : 'todos'} · {formatPoints(totalPoints)}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ThemeToggle
              variant="onHeader"
              sx={{ display: { xs: 'none', md: 'inline-flex' } }}
            />
            <AiButton size="small" onClick={onAskAI}>
              Ask AI
            </AiButton>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}