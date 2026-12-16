import type { ReactElement } from 'react';
import { Box, Stack, Tooltip, type SxProps, type Theme } from '@mui/material';
import {
  ArrowDownwardRounded,
  ArrowUpwardRounded,
  BugReportOutlined,
  CheckBoxOutlined,
  DragHandleRounded,
  ErrorOutlineRounded,
  MenuBookOutlined,
} from '@mui/icons-material';
import type { TodoPriority, TodoType } from '../types/api';
import { PRIORITY_LABELS, TYPE_LABELS } from '../lib/labels';

const badgeSx: SxProps<Theme> = {
  display: 'inline-flex',
  alignItems: 'center',
  // Stays centered when a list gives every badge the same width.
  justifyContent: 'center',
  gap: '4px',
  height: 24,
  px: '9px',
  borderRadius: 999,
  fontSize: '0.75rem',
  fontWeight: 600,
  lineHeight: 1,
  whiteSpace: 'nowrap',
  flexShrink: 0,
  boxSizing: 'border-box',
  '& .MuiSvgIcon-root': { fontSize: 15 },
};

const TYPE_ICONS: Record<TodoType, ReactElement> = {
  story: <MenuBookOutlined aria-hidden="true" />,
  task: <CheckBoxOutlined aria-hidden="true" />,
  bug: <BugReportOutlined aria-hidden="true" />,
};

const PRIORITY_ICONS: Record<TodoPriority, ReactElement> = {
  urgent: <ErrorOutlineRounded aria-hidden="true" />,
  high: <ArrowUpwardRounded aria-hidden="true" />,
  medium: <DragHandleRounded aria-hidden="true" />,
  low: <ArrowDownwardRounded aria-hidden="true" />,
};

const TYPE_COLORS = {
  story: ['custom.typeStoryBg', 'custom.typeStoryText'],
  task: ['custom.typeTaskBg', 'custom.typeTaskText'],
  bug: ['custom.typeBugBg', 'custom.typeBugText'],
} as const satisfies Record<TodoType, readonly [string, string]>;

const PRIORITY_COLORS = {
  urgent: ['custom.priorityUrgentBg', 'custom.priorityUrgentText'],
  high: ['custom.priorityHighBg', 'custom.priorityHighText'],
  medium: ['custom.priorityMediumBg', 'custom.priorityMediumText'],
  low: ['custom.priorityLowBg', 'custom.priorityLowText'],
} as const satisfies Record<TodoPriority, readonly [string, string]>;

/** Colored type badge with its icon (Story, Task, Bug). */
export function TypeBadge({ type }: { type: TodoType }) {
  const [bg, color] = TYPE_COLORS[type];
  return (
    <Box component="span" sx={[badgeSx, { bgcolor: bg, color }] as SxProps<Theme>}>
      {TYPE_ICONS[type]}
      {TYPE_LABELS[type]}
    </Box>
  );
}

/** Colored priority badge with its arrow icon. */
export function PriorityBadge({ priority }: { priority: TodoPriority }) {
  const [bg, color] = PRIORITY_COLORS[priority];
  return (
    <Box component="span" sx={[badgeSx, { bgcolor: bg, color }] as SxProps<Theme>}>
      {PRIORITY_ICONS[priority]}
      {PRIORITY_LABELS[priority]}
    </Box>
  );
}

/** Small neutral circle with the story points ("5"), tooltip spells it out. */
export function PointsBadge({ points }: { points: number | null | undefined }) {
  const value = points ?? 0;
  const label = `${value} ${value === 1 ? 'point' : 'points'}`;
  return (
    <Tooltip title={label}>
      <Box
        component="span"
        aria-label={label}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 24,
          height: 24,
          px: '6px',
          boxSizing: 'border-box',
          borderRadius: 999,
          bgcolor: 'custom.surfaceSecondary',
          border: '1px solid',
          borderColor: 'divider',
          color: 'text.primary',
          fontSize: '0.75rem',
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
          flexShrink: 0,
        }}
      >
        {value}
      </Box>
    </Tooltip>
  );
}

interface TodoLabelsProps {
  type: TodoType;
  priority: TodoPriority;
}

export default function TodoLabels({ type, priority }: TodoLabelsProps) {
  return (
    <Stack direction="row" sx={{ gap: '10px', minWidth: 0, alignItems: 'center' }}>
      <TypeBadge type={type} />
      <PriorityBadge priority={priority} />
    </Stack>
  );
}

/** The type icon alone, in its color (for selects and compact places). */
export function TypeIcon({ type }: { type: TodoType }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', color: TYPE_COLORS[type][1] }}>
      {TYPE_ICONS[type]}
    </Box>
  );
}

/** The priority icon alone, in its color. */
export function PriorityIcon({ priority }: { priority: TodoPriority }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', color: PRIORITY_COLORS[priority][1] }}>
      {PRIORITY_ICONS[priority]}
    </Box>
  );
}
