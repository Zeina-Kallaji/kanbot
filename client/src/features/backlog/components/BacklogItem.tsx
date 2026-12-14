// client/src/features/backlog/components/BacklogItem.tsx

import { useEffect, useId, useRef, useState } from 'react';

import {
  Box,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Typography,
  Divider,
} from '@mui/material';

import {
  MoreHoriz,
  ArrowUpwardOutlined,
  ArrowDownwardOutlined,
  DragIndicator,
  DeleteOutlineOutlined,
  OpenInNewOutlined,
} from '@mui/icons-material';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import type { Todo } from '../../../types/api';
import type { Sprint } from '../../../types/api';
import { PointsBadge, PriorityBadge, TypeBadge } from '../../../components/TodoLabels';

interface BacklogItemProps {
  todo: Todo;
  onClick: (todo: Todo) => void;
  listId: string;
  isDraggable: boolean;
  sprints: Sprint[];
  onMove: (todo: Todo, sprintId: string | null) => void;
  onReorder: (todo: Todo, position: number) => void;
  onDelete: (todo: Todo) => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  compact: boolean;
}

export default function BacklogItem({
  todo,
  onClick,
  listId,
  isDraggable,
  sprints,
  onMove,
  onReorder,
  onDelete,
  canMoveUp,
  canMoveDown,
  compact,
}: BacklogItemProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const menuId = useId();
  const open = Boolean(anchorEl);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: todo.id,
    disabled: !isDraggable,
    data: { listId, todo },
  });
  const draggedRef = useRef(false);

  useEffect(() => {
    if (isDragging) draggedRef.current = true;
  }, [isDragging]);

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
  };

  const handleMenuAction = (action: () => void) => (event: React.MouseEvent) => {
    event.stopPropagation();
    handleMenuClose();
    action();
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  return (
    <Box
      ref={setNodeRef}
      onPointerDownCapture={() => {
        draggedRef.current = false;
      }}
      onClick={() => {
        if (draggedRef.current) {
          draggedRef.current = false;
          return;
        }
        onClick(todo);
      }}
      sx={{
        transform: CSS.Transform.toString(transform),
        opacity: isDragging ? 0.45 : 1,
        position: 'relative',
        zIndex: isDragging ? 1 : undefined,
        px: { xs: 1.5, sm: 2 },
        py: compact ? 0.75 : { xs: 1.25, md: 0.75 },
        minHeight: 48,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 0 },
        cursor: 'pointer',
        touchAction: 'manipulation',
        transition: transition ? `${transition}, background-color 0.15s` : 'background-color 0.15s',
        '&:hover': { bgcolor: 'action.hover' },
        '& .row-menu': { opacity: { md: open ? 1 : 0 } },
        '&:hover .row-menu, &:focus-within .row-menu': { opacity: 1 },
        '& .drag-handle': { opacity: { md: 0.5 } },
        '&:hover .drag-handle': { opacity: 1 },
      }}
    >
      {/* Phones/tablets: [key + title | menu] on row 1, chips on row 2.
          Desktop (md+): everything on one row. */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr) auto',
            md: 'minmax(0, 1fr) auto auto',
          },
          gridTemplateAreas: {
            xs: '"main menu" "meta meta"',
            md: '"main meta menu"',
          },
          columnGap: compact ? 1 : 1.5,
          rowGap: 0.75,
          alignItems: 'center',
        }}
      >
        <Stack
          direction="row"
          spacing={1.25}
          sx={{
            gridArea: 'main',
            alignItems: 'center',
            minWidth: 0,
            cursor: isDragging ? 'grabbing' : 'grab',
            touchAction: 'none',
          }}
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
        >
          {isDraggable && (
            <DragIndicator
              className="drag-handle"
              aria-hidden="true"
              sx={{ color: 'text.disabled', flexShrink: 0, fontSize: 18, ml: -0.5 }}
            />
          )}
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontWeight: 500,
              fontVariantNumeric: 'tabular-nums',
              flexShrink: 0,
              minWidth: 52,
            }}
          >
            {todo.key}
          </Typography>

          <Stack direction="row" sx={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 1, flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
            <Typography
              sx={{
                fontWeight: 500,
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                overflowWrap: 'anywhere',
                // 2 lines on small screens, single ellipsised line on desktop
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: { xs: 2, md: 1 },
              }}
            >
              {todo.title}
            </Typography>
            {todo.labels.slice(0, 3).map((label) => (
              <Box
                key={label}
                component="span"
                sx={{
                  fontSize: '0.75rem',
                  lineHeight: '20px',
                  px: 1,
                  borderRadius: 999,
                  bgcolor: 'custom.surfaceSecondary',
                  border: '1px solid',
                  borderColor: 'divider',
                  color: 'text.secondary',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {label}
              </Box>
            ))}
            {todo.labels.length > 3 && (
              <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                +{todo.labels.length - 3}
              </Typography>
            )}
          </Stack>
        </Stack>

        <Stack
          direction="row"
          sx={{
            gridArea: 'meta',
            alignItems: 'center',
            gap: '6px',
            minWidth: 0,
            flexWrap: 'nowrap',
            pl: { xs: isDraggable ? 3.5 : 0, md: 0 },
            '& > :nth-of-type(1)': { minWidth: { md: 72 } },
            '& > :nth-of-type(2)': { minWidth: { md: 84 } },
          }}
        >
          <TypeBadge type={todo.type} />
          <PriorityBadge priority={todo.priority} />
          <PointsBadge points={todo.storyPoints} />
        </Stack>

        <Box sx={{ gridArea: 'menu', flexShrink: 0 }}>
          <IconButton
            className="row-menu"
            size="small"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={handleMenuClick}
            aria-label={`Actions for ${todo.key}`}
            aria-controls={open ? menuId : undefined}
            aria-haspopup="true"
            aria-expanded={open ? 'true' : undefined}
          >
            <MoreHoriz fontSize="small" />
          </IconButton>

          <Menu
            id={menuId}
            anchorEl={anchorEl}
            open={open}
            onClose={handleMenuClose}
          >
            <MenuItem onClick={handleMenuAction(() => onClick(todo))}>
              <OpenInNewOutlined sx={{ mr: 1, fontSize: '1.25rem' }} />
              Open details
            </MenuItem>
            <Divider />
            <MenuItem
              disabled={!canMoveUp}
              onClick={handleMenuAction(() => onReorder(todo, 0))}
            >
              <ArrowUpwardOutlined sx={{ mr: 1, fontSize: '1.25rem' }} />
              Move up
            </MenuItem>
            <MenuItem
              disabled={!canMoveDown}
              onClick={handleMenuAction(() => onReorder(todo, Number.MAX_SAFE_INTEGER))}
            >
              <ArrowDownwardOutlined sx={{ mr: 1, fontSize: '1.25rem' }} />
              Move down
            </MenuItem>
            <Divider />
            {sprints.map((sprint) => (
              <MenuItem
                key={sprint.id}
                disabled={todo.sprintId === sprint.id}
                onClick={handleMenuAction(() => onMove(todo, sprint.id))}
              >
                Move to {sprint.name}
              </MenuItem>
            ))}
            <MenuItem
              disabled={todo.sprintId === null}
              onClick={handleMenuAction(() => onMove(todo, null))}
            >
              Move to backlog
            </MenuItem>
            <Divider />
            <MenuItem
              onClick={handleMenuAction(() => onDelete(todo))}
              sx={{ color: 'error.main' }}
            >
              <DeleteOutlineOutlined sx={{ mr: 1, fontSize: '1.25rem' }} />
              Delete todo
            </MenuItem>
          </Menu>
        </Box>
      </Box>
    </Box>
  );
}
