import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { API, server } from '../../test/server';
import { AuthContext, type AuthContextType } from './AuthContext';
import LoginPage from './LoginPage';

const user = { id: 'u1', name: 'Demo', email: 'demo@kanbot.dev', createdAt: '2026-01-01T00:00:00.000Z' };

function renderLogin(route = '/login') {
  const auth: AuthContextType = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
  };
  const rendered = renderWithProviders(
    <AuthContext.Provider value={auth}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/projects" element={<p>Projects page</p>} />
        <Route path="/projects/p1/board" element={<p>Board page</p>} />
      </Routes>
    </AuthContext.Provider>,
    { route }
  );
  return { ...rendered, auth };
}

describe('LoginPage', () => {
  it('validates the fields before calling the server', async () => {
    const { user: actor } = renderLogin();

    await actor.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('shows the server message above the form on a 401', async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Wrong email or password' } }, { status: 401 })
      )
    );
    const { user: actor, auth } = renderLogin();

    await actor.type(screen.getByLabelText(/email/i), 'demo@kanbot.dev');
    await actor.type(screen.getByLabelText(/password/i), 'wrong-password');
    await actor.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password');
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('signs in and goes to the page in ?redirect=', async () => {
    server.use(http.post(`${API}/auth/login`, () => HttpResponse.json({ token: 'token-1', user })));
    const { user: actor, auth } = renderLogin('/login?redirect=/projects/p1/board');

    await actor.type(screen.getByLabelText(/email/i), 'demo@kanbot.dev');
    await actor.type(screen.getByLabelText(/password/i), 'password123');
    await actor.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Board page')).toBeInTheDocument();
    expect(auth.login).toHaveBeenCalledWith('token-1', user);
  });

  it('ignores a redirect to another site', async () => {
    server.use(http.post(`${API}/auth/login`, () => HttpResponse.json({ token: 'token-1', user })));
    const { user: actor } = renderLogin('/login?redirect=//evil.example');

    await actor.type(screen.getByLabelText(/email/i), 'demo@kanbot.dev');
    await actor.type(screen.getByLabelText(/password/i), 'password123');
    await actor.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Projects page')).toBeInTheDocument();
  });
});
