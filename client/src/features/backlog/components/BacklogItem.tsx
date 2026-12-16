// client/src/features/backlog/components/BacklogItem.tsx

import { useCallback, useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';

import {
  Box,
  IconButton,
  ListItemIcon,
  ListItemText,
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
  CheckRounded,
  ChevronRightRounded,
  ContentCopyOutlined,
  DeleteOutlineOutlined,
  DriveFileMoveOutlined,
  OpenInNewOutlined,
} from '@mui/icons-material';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import type { Todo } from '../../../types/api';
import type { Sprint } from '../../../types/api';
import { PointsBadge, PriorityBadge, TypeBadge } from '../../../components/TodoLabels';
import { useGlide } from '../../../hooks/useGlide';
import { copyText } from '../../../lib/copyText';
import { SPRINT_STATUS_LABELS } from '../../../lib/labels';

interface BacklogRowContentProps {
  todo: Todo;
  isDraggable: boolean;
  compact?: boolean;
  /** Makes the key and title the place to grab the row. */
  handle?: HTMLAttributes<HTMLElement> & { ref: (node: HTMLElement | null) => void };
  menu: ReactNode;
}

/**
 * What a row shows, in the list and while it is being dragged.
 * Phones/tablets: [key + title | menu] on row 1, chips on row 2.
 * Desktop (md+): everything on one row.
 */
export function BacklogRowContent({ todo, isDraggable, compact = false, handle, menu }: BacklogRowContentProps) {
  return (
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
          cursor: handle ? 'grab' : 'inherit',
          touchAction: 'none',
        }}
        {...handle}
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
            <Typography variant="caption" color="textSecondary" sx={{ flexShrink: 0 }}>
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
          gap: '10px',
          minWidth: 0,
          flexWrap: 'nowrap',
          pl: { xs: isDraggable ? 3.5 : 0, md: 0 },
          '& > :nth-of-type(1)': { minWidth: { md: 76 } },
          '& > :nth-of-type(2)': { minWidth: { md: 90 } },
        }}
      >
        <TypeBadge type={todo.type} />
        <PriorityBadge priority={todo.priority} />
        <PointsBadge points={todo.storyPoints} />
      </Stack>

      <Box sx={{ gridArea: 'menu', flexShrink: 0 }}>{menu}</Box>
    </Box>
  );
}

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
  /** Just moved here: the row lights up once so the eye finds it. */
  justLanded: boolean;
  reduceMotion: boolean;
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
  justLanded,
  reduceMotion,
}: BacklogItemProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [moveAnchorEl, setMoveAnchorEl] = useState<null | HTMLElement>(null);
  const menuId = useId();
  const open = Boolean(anchorEl);
  const moveTargets = [
    { id: null as string | null, name: 'Backlog', hint: '' },
    ...sprints.map((sprint) => ({ id: sprint.id, name: sprint.name, hint: SPRINT_STATUS_LABELS[sprint.status] })),
  ];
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
    // useGlide animates layout changes, including the ones outside a drag.
    animateLayoutChanges: () => false,
  });
  const nodeRef = useRef<HTMLElement | null>(null);
  const setRefs = useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current = node;
      setNodeRef(node);
    },
    [setNodeRef]
  );
  useGlide(nodeRef, transform?.y ?? 0, reduceMotion || isDragging || justLanded);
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
    setMoveAnchorEl(null);
    setAnchorEl(null);
  };

  return (
    <Box
      ref={setRefs}
      data-todo-row={todo.id}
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
        opacity: isDragging ? 0.35 : 1,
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
        '@keyframes backlog-row-landed': {
          from: { boxShadow: 'inset 0 0 0 0 var(--landed-ring)' },
          '35%': { boxShadow: 'inset 0 0 0 3px var(--landed-ring)', backgroundColor: 'var(--landed-fill)' },
          to: { boxShadow: 'inset 0 0 0 0 transparent' },
        },
        ...(justLanded && {
          '--landed-ring': (theme) => theme.palette.custom.focusRing,
          '--landed-fill': (theme) => theme.palette.custom.primarySoft,
          // Starts as the dropped row settles.
          animation: 'backlog-row-landed 700ms ease-out 180ms',
        }),
        '& .row-menu': { opacity: { md: open ? 1 : 0 } },
        '&:hover .row-menu, &:focus-within .row-menu': { opacity: 1 },
        '& .drag-handle': { opacity: { md: 0.5 } },
        '&:hover .drag-handle': { opacity: 1 },
      }}
    >
      <BacklogRowContent
        todo={todo}
        isDraggable={isDraggable}
        compact={compact}
        handle={{ ref: setActivatorNodeRef, ...attributes, ...listeners }}
        menu={
          <>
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
              onClose={(event: React.SyntheticEvent) => {
                event.stopPropagation();
                handleMenuClose();
              }}
              onClick={(event) => event.stopPropagation()}
              slotProps={{ paper: { sx: { minWidth: 228 } } }}
            >
              <MenuItem onClick={handleMenuAction(() => onClick(todo))}>
                <ListItemIcon><OpenInNewOutlined fontSize="small" /></ListItemIcon>
                <ListItemText>Open details</ListItemText>
              </MenuItem>
              <MenuItem
                aria-haspopup="true"
                aria-expanded={moveAnchorEl ? 'true' : undefined}
                onClick={(event) => {
                  event.stopPropagation();
                  setMoveAnchorEl(event.currentTarget);
                }}
              >
                <ListItemIcon><DriveFileMoveOutlined fontSize="small" /></ListItemIcon>
                <ListItemText>Move to sprint</ListItemText>
                <ChevronRightRounded fontSize="small" sx={{ ml: 2, color: 'text.secondary' }} />
              </MenuItem>
              <MenuItem onClick={handleMenuAction(() => void copyText(todo.key, todo.key))}>
                <ListItemIcon><ContentCopyOutlined fontSize="small" /></ListItemIcon>
                <ListItemText>Copy key</ListItemText>
                <Typography variant="caption" color="textSecondary" sx={{ ml: 2 }}>{todo.key}</Typography>
              </MenuItem>
              <Divider />
              <MenuItem
                disabled={!canMoveUp}
                onClick={handleMenuAction(() => onReorder(todo, 0))}
              >
                <ListItemIcon><ArrowUpwardOutlined fontSize="small" /></ListItemIcon>
                <ListItemText>Move to top</ListItemText>
              </MenuItem>
              <MenuItem
                disabled={!canMoveDown}
                onClick={handleMenuAction(() => onReorder(todo, Number.MAX_SAFE_INTEGER))}
              >
                <ListItemIcon><ArrowDownwardOutlined fontSize="small" /></ListItemIcon>
                <ListItemText>Move to bottom</ListItemText>
              </MenuItem>
              <Divider />
              <MenuItem
                onClick={handleMenuAction(() => onDelete(todo))}
                sx={{ color: 'error.main' }}
              >
                <ListItemIcon sx={{ color: 'inherit' }}><DeleteOutlineOutlined fontSize="small" /></ListItemIcon>
                <ListItemText slotProps={{ primary: { color: 'inherit' } }}>Delete todo…</ListItemText>
              </MenuItem>
            </Menu>
            <Menu
              anchorEl={moveAnchorEl}
              open={Boolean(moveAnchorEl)}
              onClose={(event: React.SyntheticEvent) => {
                event.stopPropagation();
                setMoveAnchorEl(null);
              }}
              onClick={(event) => event.stopPropagation()}
              anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              slotProps={{ paper: { sx: { minWidth: 220 } }, list: { 'aria-label': `Move ${todo.key} to` } }}
            >
              {moveTargets.map((target) => {
                const current = todo.sprintId === target.id;
                return (
                  <MenuItem
                    key={target.id ?? 'backlog'}
                    role="menuitemradio"
                    aria-checked={current}
                    onClick={handleMenuAction(() => {
                      if (!current) onMove(todo, target.id);
                    })}
                  >
                    <ListItemText slotProps={{ primary: { noWrap: true } }}>{target.name}</ListItemText>
                    {target.hint && (
                      <Typography variant="caption" color="textSecondary" sx={{ ml: 2 }}>{target.hint}</Typography>
                    )}
                    {current && <CheckRounded fontSize="small" sx={{ ml: 1.5, color: 'primary.main' }} />}
                  </MenuItem>
                );
              })}
            </Menu>
          </>
        }
      />
    </Box>
  );
}
