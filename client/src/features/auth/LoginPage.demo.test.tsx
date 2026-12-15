import { screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { AuthContext } from './AuthContext';
import LoginPage from './LoginPage';

// In demo mode the API is answered in the browser by src/demo/server.ts.
vi.mock('../../demo/config', async (original) => ({
  ...(await original<typeof import('../../demo/config')>()),
  DEMO_MODE: true,
}));

it('opens the demo in one click, without filling the form', async () => {
  const login = vi.fn();
  const { user: actor } = renderWithProviders(
    <AuthContext.Provider value={{ user: null, isAuthenticated: false, isLoading: false, login, logout: vi.fn() }}>
      <LoginPage />
    </AuthContext.Provider>,
    { route: '/login' }
  );

  await actor.click(screen.getByRole('button', { name: /just looking around/i }));

  await waitFor(() =>
    expect(login).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ email: 'demo@kanbot.dev' }))
  );
  expect(screen.getByLabelText(/email/i)).toHaveValue('');
});
