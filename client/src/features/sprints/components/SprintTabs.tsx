import { useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, LinearProgress, Stack, Typography } from '@mui/material';
import { finalSprintStats, formatSprintDates, sprintCompletion } from '../../../lib/sprintFormat';
import type { Sprint } from '../../../types/api';
import SprintStatusPill from './SprintStatusPill';

interface SprintTabsProps {
  sprints: Sprint[];
  selectedId: string;
  projectId: string;
}

/** Switch between sprints: one strip that scrolls sideways when there are many. */
export default function SprintTabs({ sprints, selectedId, projectId }: SprintTabsProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLAnchorElement>(null);

  // Keep the selected sprint visible, moving only the strip and not the page.
  useEffect(() => {
    const strip = stripRef.current;
    const tab = selectedRef.current;
    if (!strip || !tab) return;
    const start = tab.offsetLeft;
    const end = start + tab.offsetWidth;
    if (start < strip.scrollLeft || end > strip.scrollLeft + strip.clientWidth) {
      strip.scrollLeft = start - (strip.clientWidth - tab.offsetWidth) / 2;
    }
  }, [selectedId]);

  return (
    <Box
      component="nav"
      aria-label="All sprints"
      ref={stripRef}
      sx={{
        position: 'relative',
        display: 'grid',
        gridAutoFlow: 'column',
        gridAutoColumns: { xs: 'minmax(220px, 1fr)', md: 'minmax(240px, 1fr)' },
        gap: 1.5,
        overflowX: 'auto',
        // Room for the focus ring, which the scroll box would cut off.
        p: 0.5,
        m: -0.5,
      }}
    >
      {sprints.map((sprint) => {
        const selected = sprint.id === selectedId;
        const stats = finalSprintStats(sprint);
        return (
          <Stack
            key={sprint.id}
            component={RouterLink}
            ref={selected ? selectedRef : undefined}
            to={`/projects/${projectId}/sprints/${sprint.id}`}
            state={{ keepFocus: true }}
            aria-current={selected ? 'page' : undefined}
            sx={{
              gap: 0.75,
              px: 2,
              py: 1.5,
              minWidth: 0,
              color: 'inherit',
              textDecoration: 'none',
              border: '1px solid',
              borderColor: selected ? 'primary.main' : 'divider',
              borderRadius: '10px',
              bgcolor: selected ? 'background.paper' : 'transparent',
              transition: 'border-color 0.15s, background-color 0.15s',
              '&:hover': { borderColor: selected ? 'primary.main' : 'custom.borderStrong', bgcolor: 'background.paper' },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'custom.focus', outlineOffset: 1 },
            }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
              <Typography noWrap sx={{ flex: 1, minWidth: 0, fontWeight: 600 }}>
                {sprint.name}
              </Typography>
              <SprintStatusPill status={sprint.status} />
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
              <Typography variant="body2" noWrap>
                {formatSprintDates(sprint.startDate, sprint.endDate)}
              </Typography>
              <Typography variant="body2" noWrap sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {stats.donePoints}/{stats.totalPoints} pts
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              aria-hidden="true"
              color={sprint.status === 'completed' ? 'success' : 'primary'}
              value={sprintCompletion(stats)}
              sx={{ height: 4 }}
            />
          </Stack>
        );
      })}
    </Box>
  );
}
