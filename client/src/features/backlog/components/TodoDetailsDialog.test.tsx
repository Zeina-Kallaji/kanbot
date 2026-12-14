import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../api/client';
import { makeTodo } from '../../../test/fixtures';
import { renderWithProviders } from '../../../test/render';
import type { UpdateTodoRequest } from '../../../types/api';
import TodoDetailsDialog from './TodoDetailsDialog';

const todo = makeTodo({ id: 'todo-7', key: 'KAN-7', title: 'Fix login', labels: ['auth'] });

function renderDialog(onSave = vi.fn<(data: UpdateTodoRequest) => Promise<void>>().mockResolvedValue()) {
  const onClose = vi.fn();
  const rendered = renderWithProviders(
    <TodoDetailsDialog
      open
      todo={todo}
      sprints={[{ id: 'sprint-1', name: 'Sprint 1' }]}
      labelSuggestions={['auth', 'backend', 'ui']}
      onClose={onClose}
      onSave={onSave}
      onDelete={vi.fn().mockResolvedValue(undefined)}
    />
  );
  return { ...rendered, onSave, onClose };
}

describe('TodoDetailsDialog', () => {
  it('enables saving only after a change', async () => {
    const { user } = renderDialog();
    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText(/title/i), '!');

    expect(save).toBeEnabled();
  });

  it('saves every edited field in the request format', async () => {
    const { user, onSave, onClose } = renderDialog();

    await user.clear(screen.getByLabelText(/title/i));
    await user.type(screen.getByLabelText(/title/i), 'Fix login button');
    await user.click(screen.getByRole('combobox', { name: 'Priority' }));
    await user.click(screen.getByRole('option', { name: 'Urgent' }));
    await user.click(screen.getByRole('combobox', { name: 'Story points' }));
    await user.click(screen.getByRole('option', { name: '5' }));
    await user.click(screen.getByRole('combobox', { name: 'Sprint' }));
    await user.click(screen.getByRole('option', { name: 'Sprint 1' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({
      title: 'Fix login button',
      priority: 'urgent',
      storyPoints: 5,
      sprintId: 'sprint-1',
      labels: ['auth'],
      dueDate: null,
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('adds labels as chips with Enter or a comma, without duplicates', async () => {
    const { user, onSave } = renderDialog();
    const labels = screen.getByLabelText(/labels/i);

    await user.type(labels, 'frontend{Enter}');
    await user.type(labels, 'AUTH,urgent,');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0].labels).toEqual(['auth', 'frontend', 'urgent']);
  });

  it('shows server validation errors under the matching field and stays open', async () => {
    const onSave = vi.fn().mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'Invalid request', [{ path: 'title', message: 'Title is taken' }])
    );
    const { user, onClose } = renderDialog(onSave);

    await user.type(screen.getByLabelText(/title/i), '!');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Title is taken')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('blocks an empty title in the browser', async () => {
    const { user, onSave } = renderDialog();

    await user.clear(screen.getByLabelText(/title/i));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Title is required')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('asks before discarding unsaved changes', async () => {
    const { user, onClose } = renderDialog();

    await user.type(screen.getByLabelText(/title/i), '!');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    const confirm = await screen.findByRole('dialog', { name: 'Discard changes?' });
    expect(onClose).not.toHaveBeenCalled();
    await user.click(within(confirm).getByRole('button', { name: 'Discard changes' }));
    expect(onClose).toHaveBeenCalled();
  });
});
