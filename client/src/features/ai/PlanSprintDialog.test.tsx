import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeTodo } from '../../test/fixtures';
import { renderWithProviders } from '../../test/render';
import { API, server } from '../../test/server';
import PlanSprintDialog from './PlanSprintDialog';

describe('PlanSprintDialog', () => {
  it('offers "Try again" when the first suggestion fails', async () => {
    const todo = makeTodo({ title: 'Login screen', storyPoints: 3 });
    const planUrl = `${API}/projects/project-1/ai/plan-sprint`;
    server.use(
      http.get(`${API}/projects/project-1/sprints`, () => HttpResponse.json({ sprints: [] })),
      http.get(`${API}/projects/project-1/todos`, () => HttpResponse.json({ todos: [todo] })),
      http.post(planUrl, () =>
        HttpResponse.json({ error: { code: 'AI_ERROR', message: 'The AI is unavailable.' } }, { status: 502 })
      )
    );
    const { user } = renderWithProviders(
      <PlanSprintDialog projectId="project-1" open onClose={vi.fn()} onCreated={vi.fn()} />
    );

    await user.click(screen.getByRole('button', { name: 'Suggest a plan' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The AI is unavailable.');

    server.use(
      http.post(planUrl, () =>
        HttpResponse.json({ source: 'ai', goal: 'Auth', todoIds: [todo.id], totalPoints: 3, reasoning: 'Fits.' })
      )
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('button', { name: 'Create sprint with 1 todo' })).toBeEnabled();
  });
});
