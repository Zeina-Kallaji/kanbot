import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../features/auth/AuthContext';
import { renderWithProviders } from '../../test/render';
import AccountMenu from './AccountMenu';

const email = 'a.very.long.address.for.the.sidebar@example.com';

function renderMenu() {
  const logout = vi.fn();
  const rendered = renderWithProviders(
    <AuthContext.Provider
      value={{
        user: { id: 'u1', name: 'Zeina', email, createdAt: '2026-01-01T00:00:00.000Z' },
        isAuthenticated: true,
        isLoading: false,
        login: vi.fn(),
        logout,
      }}
    >
      <AccountMenu />
    </AuthContext.Provider>
  );
  return { ...rendered, logout };
}

describe('AccountMenu', () => {
  it('shows the whole email address', () => {
    renderMenu();
    expect(screen.getByRole('button', { name: /account menu/i })).toHaveTextContent(email);
  });

  it('logs out only after the confirmation', async () => {
    const { user, logout } = renderMenu();
    const openConfirm = async () => {
      await user.click(screen.getByRole('button', { name: /account menu/i }));
      await user.click(await screen.findByRole('menuitem', { name: /log out/i }));
      return screen.findByRole('alertdialog', { name: 'Do you want to log out?' });
    };

    const dialog = await openConfirm();
    await user.click(screen.getByRole('button', { name: 'Stay' }));
    expect(logout).not.toHaveBeenCalled();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());

    await openConfirm();
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('remembers a theme choice, and forgets it to follow the device', async () => {
    const { user } = renderMenu();
    await user.click(screen.getByRole('button', { name: /account menu/i }));

    await user.click(await screen.findByRole('menuitemradio', { name: 'Dark' }));
    expect(localStorage.getItem('kanbot_theme_mode')).toBe('dark');

    await user.click(screen.getByRole('menuitemradio', { name: 'Same as device' }));
    expect(localStorage.getItem('kanbot_theme_mode')).toBeNull();
    expect(screen.getByRole('menuitemradio', { name: 'Same as device' })).toBeChecked();
  });
});
