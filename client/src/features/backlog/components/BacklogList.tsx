// client/src/features/backlog/components/BacklogList.tsx

import { Fragment } from 'react';
import { Box, Stack } from '@mui/material';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

import type { Sprint, Todo } from '../../../types/api';
import type { SectionDrag } from '../useBacklogDnd';
import BacklogItem from './BacklogItem';

interface BacklogListProps {
  todos: Todo[];
  onTodoClick: (todo: Todo) => void;
  listId: string;
  isDraggable: boolean;
  sprints: Sprint[];
  onMove: (todo: Todo, sprintId: string | null) => void;
  onReorder: (todo: Todo, position: number) => void;
  onDelete: (todo: Todo) => void;
  slot: SectionDrag['slot'];
  landedId: string | null;
  reduceMotion: boolean;
  compact?: boolean;
}

export default function BacklogList({
  todos,
  onTodoClick,
  listId,
  isDraggable,
  sprints,
  onMove,
  onReorder,
  onDelete,
  slot,
  landedId,
  reduceMotion,
  compact = false,
}: BacklogListProps) {
  const orderedTodos = [...todos].sort(
    (a, b) => a.order - b.order
  );

  const dropSlot = slot && (
    <Box
      aria-hidden="true"
      data-testid="drop-slot"
      sx={{
        height: slot.height,
        flexShrink: 0,
        p: '4px 8px',
        '&::before': {
          content: '""',
          display: 'block',
          height: '100%',
          border: '2px dashed',
          borderColor: 'primary.main',
          borderRadius: 1.5,
          bgcolor: 'custom.primarySoft',
        },
        '@keyframes backlog-slot-in': { from: { opacity: 0, transform: 'scaleY(.8)' } },
        animation: 'backlog-slot-in 180ms ease-out',
      }}
    />
  );

  return (
    <SortableContext
      items={orderedTodos.map((todo) => todo.id)}
      strategy={verticalListSortingStrategy}
    >
      <Stack
        data-drop-list={listId}
        spacing={0}
        // Positioned, so row offsets (useGlide) are measured from here.
        sx={{ position: 'relative', minHeight: orderedTodos.length === 0 ? 48 : 0 }}
      >
        {orderedTodos.map((todo, rowIndex) => {
          const orderedList =
            listId === 'backlog'
              ? orderedTodos
              : orderedTodos.filter((item) => item.status === todo.status);
          const index = orderedList.findIndex((item) => item.id === todo.id);

          return (
            <Fragment key={todo.id}>
              {slot?.index === rowIndex && dropSlot}
              <BacklogItem
                todo={todo}
                onClick={onTodoClick}
                listId={listId}
                isDraggable={isDraggable}
                sprints={sprints}
                onMove={onMove}
                onReorder={onReorder}
                onDelete={onDelete}
                canMoveUp={isDraggable && index > 0}
                canMoveDown={isDraggable && index < orderedList.length - 1}
                compact={compact}
                justLanded={landedId === todo.id}
                reduceMotion={reduceMotion}
              />
            </Fragment>
          );
        })}
        {slot && slot.index >= orderedTodos.length && dropSlot}
      </Stack>
    </SortableContext>
  );
}
