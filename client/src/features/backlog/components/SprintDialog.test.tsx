import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../api/client';
import { makeSprint } from '../../../test/fixtures';
import { renderWithProviders } from '../../../test/render';
import SprintDialog from './SprintDialog';

describe('SprintDialog', () => {
  it('rejects an end date before the start date', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const { user } = renderWithProviders(
      <SprintDialog mode="create" open isSaving={false} onClose={vi.fn()} onSubmit={onSubmit} />
    );

    fireEvent.change(screen.getByLabelText(/start date/i), { target: { value: '2026-03-10' } });
    fireEvent.change(screen.getByLabelText(/end date/i), { target: { value: '2026-03-01' } });
    await user.click(screen.getByRole('button', { name: 'Create sprint' }));

    expect(await screen.findByText('End date must be on or after the start date.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('creates a sprint without a name so the default name is used', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    const { user } = renderWithProviders(
      <SprintDialog mode="create" open isSaving={false} onClose={onClose} onSubmit={onSubmit} />
    );

    await user.type(screen.getByLabelText(/goal/i), 'Ship the board');
    await user.click(screen.getByRole('button', { name: 'Create sprint' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ goal: 'Ship the board', startDate: null, endDate: null }));
    expect(onClose).toHaveBeenCalled();
  });

  it('starts a sprint with the proposed dates', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const { user } = renderWithProviders(
      <SprintDialog mode="start" open sprint={makeSprint()} isSaving={false} onClose={vi.fn()} onSubmit={onSubmit} />
    );

    expect(screen.queryByLabelText(/goal/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start sprint' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const { startDate, endDate } = onSubmit.mock.calls[0][0];
    expect(startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Date(endDate).getTime() - new Date(startDate).getTime()).toBe(14 * 24 * 60 * 60 * 1000);
  });

  it('shows a server conflict above the form and stays open', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, 'CONFLICT', 'Another sprint is already active'));
    const onClose = vi.fn();
    const { user } = renderWithProviders(
      <SprintDialog mode="start" open sprint={makeSprint()} isSaving={false} onClose={onClose} onSubmit={onSubmit} />
    );

    await user.click(screen.getByRole('button', { name: 'Start sprint' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Another sprint is already active');
    expect(onClose).not.toHaveBeenCalled();
  });
});
