// client/src/features/backlog/components/QuickCreateTodo.tsx

import { useImperativeHandle, useRef, useState, type Ref } from 'react';

import {
  InputAdornment,
  TextField,
} from '@mui/material';

import { AddOutlined } from '@mui/icons-material';
import type { KeyboardEvent } from 'react';

interface QuickCreateTodoProps {
  onCreate: (title: string) => Promise<void>;
  isCreating?: boolean;
  /** Lets the parent focus the input (e.g. from the empty state). */
  ref?: Ref<HTMLInputElement>;
}

export default function QuickCreateTodo({
  onCreate,
  isCreating = false,
  ref,
}: QuickCreateTodoProps) {
  const [title, setTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement, []);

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
      disabled={isCreating}
      placeholder="Create a todo: type a title and press Enter"
      size="small"
      slotProps={{
        htmlInput: { 'aria-label': 'New todo title' },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <AddOutlined color="action" />
            </InputAdornment>
          ),
        },
      }}
      sx={{
        '& .MuiOutlinedInput-notchedOutline': { borderStyle: 'dashed' },
        '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderStyle: 'solid' },
      }}
    />
  );
}