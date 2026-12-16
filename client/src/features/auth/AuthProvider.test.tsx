import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { API, server } from '../../test/server';
import AuthProvider from './AuthProvider';
import ProtectedRoute from './ProtectedRoute';

const user = { id: 'u1', name: 'Demo', email: 'demo@kanbot.dev', createdAt: '2026-01-01T00:00:00.000Z' };

const renderApp = () =>
  renderWithProviders(
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/projects" element={<ProtectedRoute><p>Projects page</p></ProtectedRoute>} />
      </Routes>
    </AuthProvider>,
    { route: '/projects' }
  );

describe('AuthProvider', () => {
  beforeEach(() => localStorage.setItem('kanbot_token', 'token-1'));

  it('keeps the session when the server fails, and restores it on retry', async () => {
    server.use(http.get(`${API}/auth/me`, () => new HttpResponse(null, { status: 503 }), { once: true }));
    const { user: actor } = renderApp();

    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(localStorage.getItem('kanbot_token')).toBe('token-1');

    server.use(http.get(`${API}/auth/me`, () => HttpResponse.json({ user })));
    await actor.click(retry);

    expect(await screen.findByText('Projects page')).toBeInTheDocument();
  });

  it('clears the session and shows the login page on a 401', async () => {
    server.use(
      http.get(`${API}/auth/me`, () =>
        HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Expired' } }, { status: 401 })
      )
    );
    renderApp();

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(localStorage.getItem('kanbot_token')).toBeNull();
  });
});
