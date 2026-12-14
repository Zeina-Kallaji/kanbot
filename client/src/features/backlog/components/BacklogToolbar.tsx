import { Box, Button, Stack } from '@mui/material';
import { AddOutlined, AutoAwesomeOutlined, BoltOutlined } from '@mui/icons-material';
import type { TodoPriority, TodoType } from '../../../types/api';
import TodoFilters from './TodoFilters';

/** Below this width the toolbar wraps: filters on one row, actions share the next. */
const WRAP = '@media (max-width: 1320px)';

const actionSx = {
  flex: '0 0 auto',
  whiteSpace: 'nowrap',
  [WRAP]: { flex: '1 1 0', minWidth: 0, whiteSpace: 'normal' },
} as const;

interface BacklogToolbarProps {
  search: string;
  priority: TodoPriority | '';
  type: TodoType | '';
  isSearching: boolean;
  onSearchChange: (value: string) => void;
  onPriorityChange: (value: TodoPriority | '') => void;
  onTypeChange: (value: TodoType | '') => void;
  onGenerateTodos: () => void;
  onPlanSprint: () => void;
  onCreateSprint: () => void;
}

export default function BacklogToolbar({
  onGenerateTodos,
  onPlanSprint,
  onCreateSprint,
  ...filters
}: BacklogToolbarProps) {
  return (
    <Stack
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 1.5,
        flexWrap: 'nowrap',
        mb: { xs: 2, md: 3 },
        minWidth: 0,
        width: '100%',
        [WRAP]: { flexWrap: 'wrap' },
      }}
    >
      <TodoFilters {...filters} />
      {/* Line break for the wrapped layout. */}
      <Box
        aria-hidden="true"
        sx={{ display: 'none', [WRAP]: { display: 'block', flex: '0 0 100%', height: 0 } }}
      />
      <Button variant="outlined" startIcon={<AutoAwesomeOutlined />} onClick={onGenerateTodos} sx={actionSx}>
        Generate todos with AI
      </Button>
      <Button variant="outlined" startIcon={<BoltOutlined />} onClick={onPlanSprint} sx={actionSx}>
        Plan sprint with AI
      </Button>
      <Button variant="contained" startIcon={<AddOutlined />} onClick={onCreateSprint} sx={actionSx}>
        Create sprint
      </Button>
    </Stack>
  );
}
