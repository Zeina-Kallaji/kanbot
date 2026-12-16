// client/src/features/backlog/components/TodoFilters.tsx

import {
  CircularProgress,
  InputAdornment,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import { SearchRounded } from '@mui/icons-material';

import type {
  TodoPriority,
  TodoType,
} from '../../../types/api';
import { PRIORITY_LABELS, TYPE_LABELS } from '../../../lib/labels';
import { TODO_PRIORITIES, TODO_TYPES } from '../../../types/api';

interface TodoFiltersProps {
  search: string;
  priority: TodoPriority | '';
  type: TodoType | '';

  onSearchChange: (value: string) => void;
  onPriorityChange: (value: TodoPriority | '') => void;
  onTypeChange: (value: TodoType | '') => void;
  isSearching?: boolean;
}

// On phones the search takes a full row and the two selects share the next one.
const selectSx = { flex: { xs: '1 1 120px', sm: '0 1 160px' }, minWidth: 120 } as const;

/** Toolbar filters: compact (36px), no floating labels, the value says it all. */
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
        size="small"
        placeholder="Search todos"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        sx={{ flex: { xs: '1 1 100%', sm: '1 1 220px' }, minWidth: 0, maxWidth: { sm: 320 } }}
        slotProps={{
          htmlInput: { 'aria-label': 'Search todos' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded fontSize="small" sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
            endAdornment: isSearching ? (
              <InputAdornment position="end">
                <CircularProgress size={16} aria-label="Searching" />
              </InputAdornment>
            ) : undefined,
          },
        }}
      />

      <Select
        size="small"
        displayEmpty
        value={priority}
        onChange={(event) => onPriorityChange(event.target.value as TodoPriority | '')}
        inputProps={{ 'aria-label': 'Filter by priority' }}
        renderValue={(value) => (value ? PRIORITY_LABELS[value as TodoPriority] : 'All priorities')}
        sx={[selectSx, { color: priority ? 'text.primary' : 'text.secondary' }]}
      >
        <MenuItem value="">All priorities</MenuItem>
        {[...TODO_PRIORITIES].reverse().map((value) => (
          <MenuItem key={value} value={value}>
            {PRIORITY_LABELS[value]}
          </MenuItem>
        ))}
      </Select>

      <Select
        size="small"
        displayEmpty
        value={type}
        onChange={(event) => onTypeChange(event.target.value as TodoType | '')}
        inputProps={{ 'aria-label': 'Filter by type' }}
        renderValue={(value) => (value ? TYPE_LABELS[value as TodoType] : 'All types')}
        sx={[selectSx, { color: type ? 'text.primary' : 'text.secondary' }]}
      >
        <MenuItem value="">All types</MenuItem>
        {TODO_TYPES.map((value) => (
          <MenuItem key={value} value={value}>
            {TYPE_LABELS[value]}
          </MenuItem>
        ))}
      </Select>
    </>
  );
}
