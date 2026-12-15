import { useRef, useState } from 'react';
import { Box, Button, Collapse, IconButton, Stack, Typography } from '@mui/material';
import {
  KeyboardArrowDownOutlined,
  KeyboardArrowRightOutlined,
  SearchOffOutlined,
} from '@mui/icons-material';
import type { Sprint, Todo } from '../../../types/api';
import { AiSparkleIcon } from '../../../components/AiButton';
import { useGlide } from '../../../hooks/useGlide';
import { formatPoints } from '../../../lib/labels';
import type { SectionDrag } from '../useBacklogDnd';
import BacklogList from './BacklogList';
import DropSection from './DropSection';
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
  drag: SectionDrag;
  landedId: string | null;
  reduceMotion: boolean;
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
  drag,
  landedId,
  reduceMotion,
}: BacklogSectionProps) {
  const [expanded, setExpanded] = useState(true);
  const isEmpty = allTodos.length === 0;
  const createRef = useRef<HTMLDivElement>(null);
  useGlide(createRef, 0, !drag.glide);

  return (
    <DropSection listId="backlog" collapsed={!expanded} drag={drag}>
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
          {!isEmpty && visibleTodos.length === 0 && (
            <Box sx={{ pt: 5, px: 2, textAlign: 'center' }}>
              <SearchOffOutlined aria-hidden="true" sx={{ mb: 1, color: 'text.secondary' }} />
              <Typography variant="h3" sx={{ mb: 0.5 }}>
                No matching todos
              </Typography>
              <Typography variant="body2">Try changing your search or filters.</Typography>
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
            slot={drag.slot}
            landedId={landedId}
            reduceMotion={reduceMotion}
          />

          {isEmpty && (
            <Box sx={{ px: 2, textAlign: 'center' }}>
              <Typography variant="h2" component="h3">
                What needs to be done?
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                Add a todo here, then plan it into a sprint.
              </Typography>
            </Box>
          )}

          {/* One field for both states, so it keeps focus after the first todo is added. */}
          <Box
            ref={createRef}
            sx={
              isEmpty
                ? { maxWidth: 560, mx: 'auto', px: 2, pt: 2.5 }
                : { p: { xs: 1.5, sm: 2 }, borderTop: visibleTodos.length > 0 ? '1px solid' : 0, borderColor: 'divider' }
            }
          >
            <QuickCreateTodo onCreate={onCreate} isCreating={isCreating} />
          </Box>

          {isEmpty && (
            <Stack
              direction="row"
              sx={{ justifyContent: 'center', alignItems: 'center', gap: 0.5, pt: 1.5, pb: 6 }}
            >
              <Typography variant="body2">or</Typography>
              <Button
                size="small"
                startIcon={<AiSparkleIcon />}
                onClick={onGenerateTodos}
                sx={{ color: 'primary.main', px: 1 }}
              >
                Generate todos with AI
              </Button>
            </Stack>
          )}
        </Box>
      </Collapse>
    </DropSection>
  );
}
