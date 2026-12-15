import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Box, Paper, Stack, Typography } from '@mui/material';
import { BlockOutlined } from '@mui/icons-material';
import type { Todo, TodoStatus } from '../../../types/api';
import { formatPoints, STATUS_COLORS } from '../../../lib/labels';

/** How a column reacts to the card being dragged. */
export type ColumnDropState = 'idle' | 'available' | 'over' | 'blocked';

interface BoardColumnProps {
  status: TodoStatus;
  label: string;
  todos: Todo[];
  dropState?: ColumnDropState;
  children: ReactNode;
}

/**
 * One board column. The header stays put while the cards scroll inside the
 * column, so a long column never stretches the others.
 */
export default function BoardColumn({ status, label, todos, dropState = 'idle', children }: BoardColumnProps) {
  const { setNodeRef } = useDroppable({
    id: `column:${status}`,
    data: { status, isColumn: true },
  });
  const points = todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0);
  const isOver = dropState === 'over';
  const isBlocked = dropState === 'blocked';
  const headingId = `board-column-${status}`;

  return (
    <Paper
      ref={setNodeRef}
      component="section"
      aria-labelledby={headingId}
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        minHeight: 320,
        maxHeight: { md: 'calc(100dvh - 240px)' },
        scrollSnapAlign: 'start',
        overflow: 'hidden',
        bgcolor: isOver ? 'custom.primarySoft' : 'custom.surfaceSecondary',
        borderColor: isOver ? 'primary.main' : dropState === 'available' ? 'custom.borderStrong' : 'divider',
        boxShadow: (theme) => (isOver ? `0 0 0 3px ${theme.palette.custom.focusRing}` : 'none'),
        opacity: isBlocked ? 0.5 : 1,
        transition: 'background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, opacity 180ms ease',
      }}
    >
      <Stack
        direction="row"
        sx={{ alignItems: 'center', gap: 1, px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Box
          aria-hidden="true"
          sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: STATUS_COLORS[status], flexShrink: 0 }}
        />
        <Typography id={headingId} component="h2" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
          {label}
        </Typography>
        <Typography
          component="span"
          aria-label={`${todos.length} todos`}
          sx={{
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'text.secondary',
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 999,
            px: 1,
            lineHeight: '20px',
          }}
        >
          {todos.length}
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 500 }}>
          {formatPoints(points)}
        </Typography>
        {isBlocked && <BlockOutlined aria-hidden="true" sx={{ fontSize: 16, color: 'text.secondary' }} />}
      </Stack>
      {/* Positioned, so card offsets (useGlide) are measured from here. */}
      <Box sx={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', p: 1.5 }}>
        <SortableContext id={status} items={todos.map((todo) => todo.id)} strategy={verticalListSortingStrategy}>
          {children}
        </SortableContext>
      </Box>
    </Paper>
  );
}
