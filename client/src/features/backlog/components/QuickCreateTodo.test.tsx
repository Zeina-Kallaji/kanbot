import { useState } from 'react';
import { screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import QuickCreateTodo from './QuickCreateTodo';

function setup() {
  const onCreate = vi.fn();
  function Host() {
    const [isCreating, setIsCreating] = useState(false);
    return (
      <QuickCreateTodo
        isCreating={isCreating}
        onCreate={async (title) => {
          onCreate(title);
          setIsCreating(true);
          await new Promise((resolve) => setTimeout(resolve, 20));
          setIsCreating(false);
        }}
      />
    );
  }
  return { onCreate, ...renderWithProviders(<Host />) };
}

it.each(['button', 'Enter'])('adds a todo with %s, then is ready for the next one', async (way) => {
  const { user, onCreate } = setup();
  const input = screen.getByRole('textbox', { name: 'New todo title' });
  const add = screen.getByRole('button', { name: 'Add todo' });
  expect(add).toBeDisabled();

  await user.type(input, '  Write tests ');
  if (way === 'button') await user.click(add);
  else await user.keyboard('{Enter}');

  expect(onCreate).toHaveBeenCalledExactlyOnceWith('Write tests');
  await waitFor(() => expect(input).toHaveValue(''));
  expect(input).toHaveFocus();
});
