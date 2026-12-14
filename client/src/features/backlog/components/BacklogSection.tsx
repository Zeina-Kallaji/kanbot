import { useRef, useState } from 'react';
import { Box, Button, Collapse, IconButton, Paper, Stack, Typography } from '@mui/material';
import {
  AddOutlined,
  InboxOutlined,
  KeyboardArrowDownOutlined,
  KeyboardArrowRightOutlined,
  SearchOffOutlined,
} from '@mui/icons-material';
import type { Sprint, Todo } from '../../../types/api';
import AiButton from '../../../components/AiButton';
import { formatPoints } from '../../../lib/labels';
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
    <Paper variant="outlined" sx={{ mb: 2, overflow: 'hidden' }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={{ xs: 1, sm: 2 }}
        sx={{
          alignItems: { sm: 'center' },
          minHeight: 52,
          px: { xs: 1, sm: 1.5 },
          py: 1,
          bgcolor: 'custom.sectionHeader',
          borderBottom: expanded ? '1px solid' : 0,
          borderColor: 'divider',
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
            component="h2"
            sx={{ color: 'text.primary', fontWeight: 600, fontSize: '0.9375rem', whiteSpace: 'nowrap' }}
          >
            Backlog
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
            {allTodos.length} {allTodos.length === 1 ? 'todo' : 'todos'} · {formatPoints(totalPoints)}
          </Typography>
        </Stack>
      </Stack>

      <Collapse in={expanded}>
        <Box>
          {visibleTodos.length === 0 && (
            <Box sx={{ py: 5, px: 2, textAlign: 'center' }}>
              <Box
                aria-hidden="true"
                sx={{
                  width: 48,
                  height: 48,
                  mx: 'auto',
                  mb: 1.5,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: 'custom.primarySoft',
                  color: 'primary.main',
                }}
              >
                {isEmpty ? <InboxOutlined /> : <SearchOffOutlined />}
              </Box>
              <Typography variant="h3" sx={{ mb: 0.5 }}>
                {isEmpty ? 'Your backlog is empty' : 'No matching todos'}
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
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
                  <AiButton onClick={onGenerateTodos}>Generate todos with AI</AiButton>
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

          <Box sx={{ p: { xs: 1.5, sm: 2 }, borderTop: visibleTodos.length > 0 ? '1px solid' : 0, borderColor: 'divider' }}>
            <QuickCreateTodo ref={quickCreateRef} onCreate={onCreate} isCreating={isCreating} />
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
}
