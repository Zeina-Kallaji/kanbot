// client/src/features/backlog/components/TodoFilters.tsx

import {
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';

import type {
  TodoPriority,
  TodoType,
} from '../../../types/api';

interface TodoFiltersProps {
  search: string;
  priority: TodoPriority | '';
  type: TodoType | '';

  onSearchChange: (value: string) => void;
  onPriorityChange: (value: TodoPriority | '') => void;
  onTypeChange: (value: TodoType | '') => void;
  isSearching?: boolean;
}

export default function TodoFilters({
  search,
  priority,
  type,
  onSearchChange,
  onPriorityChange,
  onTypeChange,
  isSearching = false,
}: TodoFiltersProps) {
  return (
    <>
      <TextField
        type="search"
        slotProps={{
          htmlInput: { 'aria-label': 'Search todos' },
          input: {
            endAdornment: isSearching ? (
              <InputAdornment position="end">
                <CircularProgress size={16} aria-label="Searching" />
              </InputAdornment>
            ) : undefined,
          },
        }}
        sx={{ flex: '2 1 0', minWidth: 0 }}
        size="small"
        placeholder="Search todos..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />

      <FormControl sx={{ flex: '1 1 0', minWidth: 0 }} size="small">
        <InputLabel>Priority</InputLabel>

        <Select
          label="Priority"
          value={priority}
          onChange={(event) =>
            onPriorityChange(event.target.value as TodoPriority | '')
          }
        >
          <MenuItem value="">All priorities</MenuItem>
          <MenuItem value="low">Low</MenuItem>
          <MenuItem value="medium">Medium</MenuItem>
          <MenuItem value="high">High</MenuItem>
          <MenuItem value="urgent">Urgent</MenuItem>
        </Select>
      </FormControl>

      <FormControl sx={{ flex: '1 1 0', minWidth: 0 }} size="small">
        <InputLabel>Type</InputLabel>

        <Select
          label="Type"
          value={type}
          onChange={(event) =>
            onTypeChange(event.target.value as TodoType | '')
          }
        >
          <MenuItem value="">All types</MenuItem>
          <MenuItem value="task">Task</MenuItem>
          <MenuItem value="story">Story</MenuItem>
          <MenuItem value="bug">Bug</MenuItem>
        </Select>
      </FormControl>
    </>
  );
}
