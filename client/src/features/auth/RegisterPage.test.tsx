import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { API, server } from '../../test/server';
import { AuthContext } from './AuthContext';
import RegisterPage from './RegisterPage';

async function submitRegistration() {
  const { user } = renderWithProviders(
    <AuthContext.Provider
      value={{ user: null, isAuthenticated: false, isLoading: false, login: vi.fn(), logout: vi.fn() }}
    >
      <RegisterPage />
    </AuthContext.Provider>
  );
  await user.type(screen.getByLabelText('Name'), 'Sara');
  await user.type(screen.getByLabelText('Email'), 'sara@example.com');
  await user.type(screen.getByLabelText('Password'), 'password123');
  await user.type(screen.getByLabelText('Confirm Password'), 'password123');
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('RegisterPage', () => {
  it('shows a general error above the form', async () => {
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json({ error: { code: 'RATE_LIMITED', message: 'Too many attempts.' } }, { status: 429 })
      )
    );
    await submitRegistration();

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts.');
  });

  it('shows a used email under the email field only', async () => {
    const message = 'An account with this email already exists.';
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json(
          { error: { code: 'CONFLICT', message, details: [{ path: 'email', message }] } },
          { status: 409 }
        )
      )
    );
    await submitRegistration();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInvalid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
