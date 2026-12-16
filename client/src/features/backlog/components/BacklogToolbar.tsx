import { Box, Button, Stack } from '@mui/material';
import { AddRounded, BoltOutlined, PlaylistAddOutlined } from '@mui/icons-material';
import type { TodoPriority, TodoType } from '../../../types/api';
import { AiMenuButton } from '../../../components/AiButton';
import TodoFilters from './TodoFilters';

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

/**
 * Filters on the left; on the right one AI menu and one primary action.
 * On narrow screens the actions move to their own row.
 */
export default function BacklogToolbar({
  onGenerateTodos,
  onPlanSprint,
  onCreateSprint,
  ...filters
}: BacklogToolbarProps) {
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        gap: 1.25,
        flexWrap: 'wrap',
        mb: { xs: 2, md: 2.5 },
        minWidth: 0,
        width: '100%',
      }}
    >
      <Stack direction="row" sx={{ gap: 1.25, flex: '1 1 480px', minWidth: 0, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
        <TodoFilters {...filters} />
      </Stack>
      <Box
        sx={{
          flex: { xs: '1 1 100%', md: '0 0 auto' },
          display: 'flex',
          gap: 1.25,
          justifyContent: 'flex-end',
          '& > .MuiButton-root': { flex: { xs: 1, sm: '0 0 auto' } },
        }}
      >
        <AiMenuButton
          size="small"
          actions={[
            {
              label: 'Generate todos',
              description: 'Draft backlog items from a feature description',
              icon: <PlaylistAddOutlined fontSize="small" />,
              onClick: onGenerateTodos,
            },
            {
              label: 'Plan sprint',
              description: 'Pick todos that fit your capacity',
              icon: <BoltOutlined fontSize="small" />,
              onClick: onPlanSprint,
            },
          ]}
        />
        <Button variant="contained" size="small" startIcon={<AddRounded />} onClick={onCreateSprint}>
          Create sprint
        </Button>
      </Box>
    </Stack>
  );
}
