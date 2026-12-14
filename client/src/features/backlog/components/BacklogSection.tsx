import { useRef, useState } from 'react';
import { Box, Button, Collapse, IconButton, Paper, Stack, Typography } from '@mui/material';
import {
  AddOutlined,
  AutoAwesomeOutlined,
  KeyboardArrowDownOutlined,
  KeyboardArrowRightOutlined,
} from '@mui/icons-material';
import type { Sprint, Todo } from '../../../types/api';
import BacklogList from './BacklogList';
import QuickCreateTodo from './QuickCreateTodo';

interface BacklogSectionProps {
  /** All backlog todos (for the header totals and the empty state). */
  allTodos: Todo[];
  /** Todos after search and filters. */
  visibleTodos: Todo[];
  totalPoints: number;
  isDraggable: boolean;
  sprints: Sprint[];
  isCreating: boolean;
  onCreate: (title: string) => Promise<void>;
  onTodoClick: (todo: Todo) => void;
  onMove: (todo: Todo, sprintId: string | null) => void;
  onReorder: (todo: Todo, position: number) => void;
  onDelete: (todo: Todo) => void;
  onGenerateTodos: () => void;
}

/** The collapsible "Backlog" list with its empty state and quick create (BL-1, BL-2). */
export default function BacklogSection({
  allTodos,
  visibleTodos,
  totalPoints,
  isDraggable,
  sprints,
  isCreating,
  onCreate,
  onTodoClick,
  onMove,
  onReorder,
  onDelete,
  onGenerateTodos,
}: BacklogSectionProps) {
  const [expanded, setExpanded] = useState(true);
  const quickCreateRef = useRef<HTMLInputElement>(null);
  const isEmpty = allTodos.length === 0;

  return (
    <Paper variant="outlined" sx={{ mb: 2, overflow: 'hidden', borderRadius: 2 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={{ xs: 1, sm: 2 }}
        sx={{
          alignItems: { sm: 'center' },
          minHeight: 49.35,
          px: { xs: 1, sm: 1.5 },
          py: 0.75,
          bgcolor: 'custom.sectionHeader',
        }}
      >
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
          <IconButton
            size="small"
            onClick={() => setExpanded((value) => !value)}
            aria-label={expanded ? 'Collapse backlog' : 'Expand backlog'}
            aria-expanded={expanded}
            sx={{ p: 0.25 }}
          >
            {expanded ? (
              <KeyboardArrowDownOutlined fontSize="small" />
            ) : (
              <KeyboardArrowRightOutlined fontSize="small" />
            )}
          </IconButton>
          <Typography
            variant="body2"
            component="h2"
            sx={{ color: 'text.primary', fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            Backlog
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
            {allTodos.length} todos · {totalPoints} pts
          </Typography>
        </Stack>
      </Stack>

      <Collapse in={expanded}>
        <Box>
          {visibleTodos.length === 0 && (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                {isEmpty ? 'Your backlog is empty' : 'No matching todos'}
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                {isEmpty
                  ? 'Create your first todo to start organizing your project.'
                  : 'Try changing your search or filters.'}
              </Typography>
              {isEmpty && (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'center' }}>
                  <Button
                    variant="contained"
                    startIcon={<AddOutlined />}
                    onClick={() => quickCreateRef.current?.focus()}
                  >
                    Create todo
                  </Button>
                  <Button variant="outlined" startIcon={<AutoAwesomeOutlined />} onClick={onGenerateTodos}>
                    Generate todos with AI
                  </Button>
                </Stack>
              )}
            </Box>
          )}

          <BacklogList
            todos={visibleTodos}
            onTodoClick={onTodoClick}
            listId="backlog"
            isDraggable={isDraggable}
            sprints={sprints}
            onMove={onMove}
            onReorder={onReorder}
            onDelete={onDelete}
          />

          <Box sx={{ p: { xs: 1.5, sm: 3 }, pt: { xs: 0.5, sm: 3 } }}>
            <QuickCreateTodo ref={quickCreateRef} onCreate={onCreate} isCreating={isCreating} />
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
}
