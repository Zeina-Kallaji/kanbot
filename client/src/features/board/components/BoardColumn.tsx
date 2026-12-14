import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Chip, Paper, Stack, Typography } from '@mui/material';
import type { Todo, TodoStatus } from '../../../types/api';

interface BoardColumnProps {
  status: TodoStatus;
  label: string;
  todos: Todo[];
  children: ReactNode;
}

export default function BoardColumn({ status, label, todos, children }: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${status}`,
    data: { status, isColumn: true },
  });
  const points = todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0);

  return (
    <Paper
      ref={setNodeRef}
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        p: { xs: 1.5, sm: 2 },
        minWidth: 0,
        scrollSnapAlign: 'start',
        outline: isOver ? '2px solid' : 'none',
        outlineColor: 'primary.main',
        bgcolor: isOver ? 'custom.primarySoft' : 'background.paper',
        transition: 'background-color 120ms ease, outline-color 120ms ease',
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography variant="subtitle2" component="h2" sx={{ fontWeight: 700 }}>
          {label}
        </Typography>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            {points} pts
          </Typography>
          <Chip size="small" label={todos.length} aria-label={`${todos.length} todos`} />
        </Stack>
      </Stack>
      <SortableContext
        id={status}
        items={todos.map((todo) => todo.id)}
        strategy={verticalListSortingStrategy}
      >
        {children}
      </SortableContext>
    </Paper>
  );
}
