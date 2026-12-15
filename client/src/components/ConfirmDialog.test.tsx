import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render';
import ConfirmDialog from './ConfirmDialog';

function renderConfirm(props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const onClose = vi.fn();
  const onConfirm = vi.fn();
  const rendered = renderWithProviders(
    <ConfirmDialog
      open
      title="Delete this project?"
      description="You can't undo this."
      confirmText="Delete project"
      onClose={onClose}
      onConfirm={onConfirm}
      {...props}
    />
  );
  return { ...rendered, onClose, onConfirm };
}

describe('ConfirmDialog', () => {
  it('focuses the safe button first, so Enter never deletes by accident', async () => {
    const { user, onClose, onConfirm } = renderConfirm();
    expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps the delete button off until the key is typed', async () => {
    const { user, onConfirm } = renderConfirm({ confirmPhrase: 'KAN' });
    const confirm = screen.getByRole('button', { name: 'Delete project' });
    const input = screen.getByLabelText('Type KAN to confirm');

    await user.type(input, 'ka{Enter}');
    expect(confirm).toBeDisabled();
    expect(onConfirm).not.toHaveBeenCalled();

    await user.type(input, 'n{Enter}');
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('makes staying the main action when leaving loses work', async () => {
    const { user, onConfirm } = renderConfirm({ tone: 'leave', confirmText: 'Leave', cancelText: 'Keep editing' });
    expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Leave' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
