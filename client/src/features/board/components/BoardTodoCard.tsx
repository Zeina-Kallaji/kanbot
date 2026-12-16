import { useCallback, useId, useRef, useState, type ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Box,
  ButtonBase,
  Card,
  CardContent,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { ContentCopyOutlined, EventOutlined, MoreHoriz, OpenInNewOutlined } from '@mui/icons-material';
import { format, isBefore, parseISO, startOfDay } from 'date-fns';
import { PointsBadge, PriorityBadge, TypeBadge } from '../../../components/TodoLabels';
import { useGlide } from '../../../hooks/useGlide';
import { copyText } from '../../../lib/copyText';
import { BOARD_COLUMNS, STATUS_COLORS } from '../../../lib/labels';
import type { Todo, TodoStatus } from '../../../types/api';
import { nextStatuses } from '../boardFlow';

interface TodoCardContentProps {
  todo: Todo;
  onOpen?: () => void;
  menu?: ReactNode;
}

function formatDue(dueDate: string): { text: string; overdue: boolean } {
  const due = parseISO(dueDate);
  const overdue = isBefore(due, startOfDay(new Date()));
  return { text: format(due, 'MMM d'), overdue };
}

export function TodoCardContent({ todo, onOpen, menu }: TodoCardContentProps) {
  const due = todo.dueDate && todo.status !== 'done' ? formatDue(todo.dueDate) : null;
  return (
    <CardContent sx={{ p: '10px 12px 12px !important', display: 'flex', flexDirection: 'column', gap: 0.75 }}>
      <Stack direction="row" sx={{ alignItems: 'center', minHeight: 28, gap: 0.75 }}>
        <Typography
          variant="caption"
          sx={{ color: 'text.secondary', fontWeight: 500, fontVariantNumeric: 'tabular-nums', flex: 1 }}
        >
          {todo.key}
        </Typography>
        {menu}
      </Stack>
      {onOpen ? (
        <ButtonBase
          onClick={onOpen}
          onPointerDown={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
          sx={{
            display: 'block',
            width: '100%',
            textAlign: 'left',
            borderRadius: 1,
            '&:hover .todo-title': { color: 'primary.main' },
          }}
        >
          <Typography className="todo-title" sx={{ fontWeight: 600, overflowWrap: 'anywhere', lineHeight: 1.4 }}>
            {todo.title}
          </Typography>
        </ButtonBase>
      ) : (
        <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere', lineHeight: 1.4 }}>{todo.title}</Typography>
      )}
      <Stack direction="row" sx={{ alignItems: 'center', gap: '8px', flexWrap: 'wrap', mt: 0.5 }}>
        <TypeBadge type={todo.type} />
        <PriorityBadge priority={todo.priority} />
        <Box sx={{ flex: 1 }} />
        {due && (
          <Tooltip title={due.overdue ? 'Overdue' : 'Due date'}>
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '0.75rem',
                fontWeight: due.overdue ? 600 : 500,
                color: due.overdue ? 'custom.overdue' : 'text.secondary',
                '& .MuiSvgIcon-root': { fontSize: 14 },
              }}
            >
              <EventOutlined aria-hidden="true" />
              {due.text}
            </Box>
          </Tooltip>
        )}
        <PointsBadge points={todo.storyPoints} />
      </Stack>
    </CardContent>
  );
}

interface BoardTodoCardProps {
  todo: Todo;
  onOpen: () => void;
  onMoveToStatus: (status: TodoStatus) => void;
  /** Just moved here: a ring pulses once so the eye finds it. */
  justLanded?: boolean;
  reduceMotion?: boolean;
}

export default function BoardTodoCard({
  todo,
  onOpen,
  onMoveToStatus,
  justLanded = false,
  reduceMotion = false,
}: BoardTodoCardProps) {
  const menuId = useId();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: todo.id,
    data: { todo, status: todo.status },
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
  const targets = nextStatuses(todo.status);

  const closeMenu = () => setAnchorEl(null);

  return (
    <Card
      ref={setRefs}
      variant="outlined"
      {...attributes}
      {...listeners}
      aria-roledescription="draggable todo"
      aria-label={`${todo.key}: ${todo.title}. Press space to pick up and move.`}
      sx={{
        minWidth: 0,
        flexShrink: 0,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'manipulation',
        opacity: isDragging ? 0.35 : 1,
        borderStyle: isDragging ? 'dashed' : 'solid',
        transform: CSS.Transform.toString(transform),
        transition,
        '@media (hover: hover)': {
          '&:hover': { borderColor: 'custom.borderStrong', boxShadow: '0 4px 12px -4px rgba(16,24,40,.18)' },
        },
        '@keyframes board-card-landed': {
          from: { boxShadow: '0 0 0 0 var(--landed-ring)' },
          '35%': { boxShadow: '0 0 0 4px var(--landed-ring)' },
          to: { boxShadow: '0 0 0 8px transparent' },
        },
        ...(justLanded && {
          '--landed-ring': (theme) => theme.palette.custom.focusRing,
          // Starts as the dropped card settles.
          animation: 'board-card-landed 700ms ease-out 180ms',
        }),
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
      }}
    >
      <TodoCardContent
        todo={todo}
        onOpen={onOpen}
        menu={
          <>
            <IconButton
              size="small"
              aria-label={`Actions for ${todo.key}`}
              aria-controls={anchorEl ? menuId : undefined}
              aria-haspopup="true"
              aria-expanded={anchorEl ? 'true' : undefined}
              onPointerDown={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
              onClick={(event) => setAnchorEl(event.currentTarget)}
              sx={{ width: 28, height: 28, mr: -0.5, color: "text.secondary" }}
            >
              <MoreHoriz fontSize="small" />
            </IconButton>
            <Menu
              id={menuId}
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={closeMenu}
              onKeyDown={(event) => event.stopPropagation()}
              slotProps={{ paper: { sx: { minWidth: 216 } } }}
            >
              <MenuItem
                onClick={() => {
                  closeMenu();
                  onOpen();
                }}
              >
                <ListItemIcon><OpenInNewOutlined fontSize="small" /></ListItemIcon>
                <ListItemText>Open details</ListItemText>
              </MenuItem>
              <MenuItem
                onClick={() => {
                  closeMenu();
                  void copyText(todo.key, todo.key);
                }}
              >
                <ListItemIcon><ContentCopyOutlined fontSize="small" /></ListItemIcon>
                <ListItemText>Copy key</ListItemText>
                <Typography variant="caption" color="textSecondary" sx={{ ml: 2 }}>{todo.key}</Typography>
              </MenuItem>
              <Divider />
              {BOARD_COLUMNS
                .filter((column) => targets.includes(column.status))
                .map((column) => (
                  <MenuItem
                    key={column.status}
                    onClick={() => {
                      closeMenu();
                      onMoveToStatus(column.status);
                    }}
                  >
                    <ListItemIcon>
                      <Box sx={{ width: 8, height: 8, mx: '6px', borderRadius: '50%', bgcolor: STATUS_COLORS[column.status] }} />
                    </ListItemIcon>
                    <ListItemText>Move to {column.label}</ListItemText>
                  </MenuItem>
                ))}
            </Menu>
          </>
        }
      />
    </Card>
  );
}
