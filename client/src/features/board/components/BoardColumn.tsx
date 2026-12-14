import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Box, Paper, Stack, Typography } from '@mui/material';
import type { Todo, TodoStatus } from '../../../types/api';
import { formatPoints } from '../../../lib/labels';

const STATUS_DOT: Record<TodoStatus, string> = {
  todo: 'text.disabled',
  in_progress: 'primary.main',
  in_review: 'warning.main',
  done: 'success.main',
};

interface BoardColumnProps {
  status: TodoStatus;
  label: string;
  todos: Todo[];
  children: ReactNode;
}

/**
 * One board column. The header stays put while the cards scroll inside the
 * column, so a long column never stretches the others.
 */
export default function BoardColumn({ status, label, todos, children }: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${status}`,
    data: { status, isColumn: true },
  });
  const points = todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0);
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
        borderColor: isOver ? 'primary.main' : 'divider',
        transition: 'background-color 120ms ease, border-color 120ms ease',
      }}
    >
      <Stack
        direction="row"
        sx={{ alignItems: 'center', gap: 1, px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Box
          aria-hidden="true"
          sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: STATUS_DOT[status], flexShrink: 0 }}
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
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
          {formatPoints(points)}
        </Typography>
      </Stack>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 1.5 }}>
        <SortableContext id={status} items={todos.map((todo) => todo.id)} strategy={verticalListSortingStrategy}>
          {children}
        </SortableContext>
      </Box>
    </Paper>
  );
}
