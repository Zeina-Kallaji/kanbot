import { useCallback, useRef, type ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Paper } from '@mui/material';
import { useGlide } from '../../../hooks/useGlide';
import type { SectionDrag } from '../useBacklogDnd';

interface DropSectionProps {
  listId: string;
  collapsed: boolean;
  drag: SectionDrag;
  children: ReactNode;
}

/** A backlog or sprint card. Todos can be dropped anywhere on it, header included. */
export default function DropSection({ listId, collapsed, drag, children }: DropSectionProps) {
  const { setNodeRef } = useDroppable({ id: `section:${listId}`, data: { listId, isList: true, collapsed } });
  const nodeRef = useRef<HTMLElement | null>(null);
  const setRefs = useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current = node;
      setNodeRef(node);
    },
    [setNodeRef]
  );
  useGlide(nodeRef, 0, !drag.glide);

  return (
    <Paper
      ref={setRefs}
      data-drop-section={listId}
      variant="outlined"
      sx={{
        position: 'relative',
        mb: 2,
        overflow: 'hidden',
        bgcolor: drag.isOver ? 'custom.primarySoft' : 'background.paper',
        borderColor: drag.isOver ? 'primary.main' : drag.isDragging ? 'custom.borderStrong' : 'divider',
        boxShadow: (theme) => (drag.isOver ? `0 0 0 3px ${theme.palette.custom.focusRing}` : 'none'),
        transition: 'background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease',
      }}
    >
      {children}
    </Paper>
  );
}
