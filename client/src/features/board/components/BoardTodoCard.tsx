import { useId, useState, type ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Box,
  ButtonBase,
  Card,
  CardContent,
  Chip,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import { DragIndicator, MoreVert } from '@mui/icons-material';
import TodoLabels from '../../../components/TodoLabels';
import { BOARD_COLUMNS } from '../../../lib/labels';
import type { Todo, TodoStatus } from '../../../types/api';

interface TodoCardContentProps {
  todo: Todo;
  onOpen?: () => void;
  menu?: ReactNode;
}

export function TodoCardContent({ todo, onOpen, menu }: TodoCardContentProps) {
  return (
    <CardContent sx={{ p: '12px !important', display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
      <DragIndicator aria-hidden="true" sx={{ color: 'text.disabled', flexShrink: 0, mt: 0.25 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">
          {todo.key}
        </Typography>
        {onOpen ? (
          <ButtonBase
            onClick={onOpen}
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
            sx={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              borderRadius: 0.5,
              my: 0.5,
              '&:hover .todo-title': { textDecoration: 'underline' },
              '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' },
            }}
          >
            <Typography className="todo-title" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
              {todo.title}
            </Typography>
          </ButtonBase>
        ) : (
          <Typography sx={{ my: 0.5, fontWeight: 600, overflowWrap: 'anywhere' }}>
            {todo.title}
          </Typography>
        )}
        <Stack direction="row" spacing={0.6} sx={{ flexWrap: 'wrap', gap: 1.75 }}>
          <TodoLabels type={todo.type} priority={todo.priority} />
          <Chip size="small" label={`${todo.storyPoints ?? 0} pts`} variant="outlined" />
        </Stack>
      </Box>
      {menu}
    </CardContent>
  );
}

interface BoardTodoCardProps {
  todo: Todo;
  onOpen: () => void;
  onMoveToStatus: (status: TodoStatus) => void;
}

export default function BoardTodoCard({ todo, onOpen, onMoveToStatus }: BoardTodoCardProps) {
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
  });

  const closeMenu = () => setAnchorEl(null);

  return (
    <Card
      ref={setNodeRef}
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
        opacity: isDragging ? 0.4 : 1,
        transform: CSS.Transform.toString(transform),
        transition,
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
              sx={{ mt: -0.5, mr: -0.5 }}
            >
              <MoreVert fontSize="small" />
            </IconButton>
            <Menu
              id={menuId}
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={closeMenu}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <MenuItem
                onClick={() => {
                  closeMenu();
                  onOpen();
                }}
              >
                <ListItemText>Open details</ListItemText>
              </MenuItem>
              {BOARD_COLUMNS
                .filter((column) => column.status !== todo.status)
                .map((column) => (
                  <MenuItem
                    key={column.status}
                    onClick={() => {
                      closeMenu();
                      onMoveToStatus(column.status);
                    }}
                  >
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
