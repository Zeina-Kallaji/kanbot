// client/src/features/backlog/components/QuickCreateTodo.tsx

import { useRef, useState } from 'react';

import {
  Button,
  InputAdornment,
  TextField,
} from '@mui/material';

import { AddOutlined } from '@mui/icons-material';
import type { KeyboardEvent } from 'react';

interface QuickCreateTodoProps {
  onCreate: (title: string) => Promise<void>;
  isCreating?: boolean;
}

export default function QuickCreateTodo({
  onCreate,
  isCreating = false,
}: QuickCreateTodoProps) {
  const [title, setTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleCreate() {
    const trimmedTitle = title.trim();

    if (!trimmedTitle || isCreating) return;

    try {
      await onCreate(trimmedTitle);

      setTitle('');

      // Keep focus for creating the next todo.
      inputRef.current?.focus();
    } catch {
      // The parent component is responsible for showing the error.
    }
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleCreate();
    }

    if (event.key === 'Escape') {
      setTitle('');
      inputRef.current?.blur();
    }
  }

  return (
    <TextField
      fullWidth
      inputRef={inputRef}
      value={title}
      onChange={(event) => setTitle(event.target.value)}
      onKeyDown={handleKeyDown}
      placeholder="Create a todo: type a title"
      size="small"
      slotProps={{
        // Read-only while saving: a disabled field would drop the focus.
        htmlInput: { 'aria-label': 'New todo title', readOnly: isCreating },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <AddOutlined color="action" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <Button
                size="small"
                variant="contained"
                onClick={() => void handleCreate()}
                disabled={!title.trim()}
                loading={isCreating}
                aria-label="Add todo"
                sx={{ minHeight: 32, minWidth: 56 }}
              >
                Add
              </Button>
            </InputAdornment>
          ),
        },
      }}
      sx={{
        '& .MuiOutlinedInput-root': { minHeight: 48, pr: 1 },
        '& .MuiOutlinedInput-notchedOutline': { borderStyle: 'dashed' },
        '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderStyle: 'solid' },
      }}
    />
  );
}
