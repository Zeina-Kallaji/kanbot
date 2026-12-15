import type { ReactNode } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import {
  ArrowForwardRounded,
  CalendarMonthOutlined,
  FormatListBulletedOutlined,
  ViewKanbanOutlined,
} from '@mui/icons-material';

const STEPS = [
  { icon: FormatListBulletedOutlined, title: 'Collect', text: 'Add todos to the backlog.' },
  { icon: CalendarMonthOutlined, title: 'Plan', text: 'Move them into a sprint.' },
  { icon: ViewKanbanOutlined, title: 'Start', text: 'Track progress on the board.' },
];

const TILE = 56;

interface SprintStepsProps {
  title: string;
  action: ReactNode;
}

/** Empty state for the sprint pages: how to get from no sprint to a running one. */
export default function SprintSteps({ title, action }: SprintStepsProps) {
  return (
    <Paper variant="outlined" sx={{ px: { xs: 2.5, sm: 4 }, py: { xs: 5, sm: 7 }, textAlign: 'center' }}>
      <Typography variant="h2">{title}</Typography>
      <Box
        component="ol"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
          rowGap: 8,
          listStyle: 'none',
          p: 0,
          mx: 'auto',
          mt: 5,
          mb: 6,
          maxWidth: 780,
        }}
      >
        {STEPS.map(({ icon: Icon, title: step, text }, index) => (
          <Box component="li" key={step} sx={{ position: 'relative', px: 1 }}>
            <Box
              aria-hidden="true"
              sx={{
                width: TILE,
                height: TILE,
                mx: 'auto',
                mb: 2,
                display: 'grid',
                placeItems: 'center',
                borderRadius: '50%',
                bgcolor: 'custom.primarySoft',
                color: 'primary.main',
              }}
            >
              <Icon sx={{ fontSize: 26 }} />
            </Box>
            <Typography sx={{ fontWeight: 600 }}>{step}</Typography>
            <Typography variant="body2">{text}</Typography>
            {index < STEPS.length - 1 && <StepArrow />}
          </Box>
        ))}
      </Box>
      {action}
    </Paper>
  );
}

/** Points to the next step: across between the icons, or down on phones. */
function StepArrow() {
  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'primary.main',
        // Phones: centered in the 48px gap below the step.
        // Wider: a line from this icon to the next one, ending in the arrow.
        top: { xs: '100%', sm: 0 },
        left: { xs: 0, sm: `calc(50% + ${TILE / 2 + 12}px)` },
        width: { xs: '100%', sm: `calc(100% - ${TILE + 24}px)` },
        height: { xs: 48, sm: TILE },
        '&::before': {
          content: '""',
          display: { xs: 'none', sm: 'block' },
          flex: 1,
          mr: '-6px',
          borderTop: '2px solid',
          borderColor: 'custom.borderStrong',
        },
      }}
    >
      <ArrowForwardRounded sx={{ fontSize: 20, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
    </Box>
  );
}
