import { http, HttpResponse } from 'msw';
import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { API, server } from '../../test/server';
import GenerateTodosDialog from './GenerateTodosDialog';

const draft = (title: string) => ({ title, description: '', type: 'task', priority: 'low', storyPoints: 2 });

describe('GenerateTodosDialog', () => {
  it('adds only the selected drafts, with the edited title and priority', async () => {
    let body: { todos: { title: string; priority: string }[] } | undefined;
    server.use(
      http.post(`${API}/projects/p1/ai/generate-todos`, () =>
        HttpResponse.json({ todos: [draft('First'), draft('Second')], source: 'ai' })
      ),
      http.post(`${API}/projects/p1/todos/bulk`, async ({ request }) => {
        body = (await request.json()) as typeof body;
        return HttpResponse.json({ todos: [] }, { status: 201 });
      })
    );
    const onAdded = vi.fn();
    const { user } = renderWithProviders(
      <GenerateTodosDialog projectId="p1" open onClose={vi.fn()} onAdded={onAdded} />
    );

    await user.type(screen.getByLabelText(/what should the team build/i), 'A profile page');
    await user.click(screen.getByRole('button', { name: 'Generate' }));
    await user.type((await screen.findAllByLabelText('Draft title'))[0], ' edited');
    await user.click(screen.getByRole('combobox', { name: 'Priority of First edited' }));
    await user.click(screen.getByRole('option', { name: 'High' }));
    await user.click(screen.getByRole('checkbox', { name: 'Add Second' }));
    await user.click(screen.getByRole('button', { name: 'Add 1 to backlog' }));

    await waitFor(() => expect(onAdded).toHaveBeenCalledWith(1));
    expect(body?.todos).toHaveLength(1);
    expect(body?.todos[0]).toMatchObject({ title: 'First edited', priority: 'high' });
  });
});
