import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { API, server } from '../../../test/server';
import { ProjectFormDialog } from './ProjectFormDialog';

function renderCreate() {
  const onClose = vi.fn();
  const rendered = renderWithProviders(
    <Routes>
      <Route path="/projects" element={<ProjectFormDialog open project={null} onClose={onClose} />} />
      <Route path="/projects/:projectId/backlog" element={<p>Backlog page</p>} />
    </Routes>,
    { route: '/projects' }
  );
  return { ...rendered, onClose };
}

describe('ProjectFormDialog', () => {
  it('checks the name and key before sending', async () => {
    const { user } = renderCreate();

    await user.type(screen.getByLabelText(/project key/i), 'k1');
    await user.click(screen.getByRole('button', { name: 'Create Project' }));

    expect(await screen.findByText('Project name is required.')).toBeInTheDocument();
    expect(screen.getByText('Key must contain 2–6 English letters.')).toBeInTheDocument();
  });

  it('creates the project with an uppercase key and opens its backlog', async () => {
    let body: unknown;
    server.use(
      http.post(`${API}/projects`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ project: { id: 'p9' } }, { status: 201 });
      })
    );
    const { user, onClose } = renderCreate();

    await user.type(screen.getByLabelText(/project name/i), 'Mobile App');
    await user.type(screen.getByLabelText(/project key/i), 'mob');
    await user.click(screen.getByRole('button', { name: 'Create Project' }));

    expect(await screen.findByText('Backlog page')).toBeInTheDocument();
    expect(body).toEqual({ name: 'Mobile App', key: 'MOB', description: '' });
    expect(onClose).toHaveBeenCalled();
  });

  it('shows a duplicate key from the server under the key field', async () => {
    server.use(
      http.post(`${API}/projects`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONFLICT',
              message: 'Key already used',
              details: [{ path: 'key', message: 'You already have a project with key MOB' }],
            },
          },
          { status: 409 }
        )
      )
    );
    const { user, onClose } = renderCreate();

    await user.type(screen.getByLabelText(/project name/i), 'Mobile App');
    await user.type(screen.getByLabelText(/project key/i), 'MOB');
    await user.click(screen.getByRole('button', { name: 'Create Project' }));

    expect(await screen.findByText('You already have a project with key MOB')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
