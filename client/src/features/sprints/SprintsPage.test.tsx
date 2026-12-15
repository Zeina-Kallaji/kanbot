import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeBoard, makeSprint, makeTodo } from '../../test/fixtures';
import { renderWithProviders } from '../../test/render';
import { API, server } from '../../test/server';
import SprintsPage from './SprintsPage';

const stats = (doneTodos: number, totalTodos: number, donePoints: number, totalPoints: number) => ({
  doneTodos,
  totalTodos,
  donePoints,
  totalPoints,
  byStatus: { todo: totalTodos - doneTodos, in_progress: 0, in_review: 0, done: doneTodos },
});

const active = makeSprint({ id: 's2', name: 'Sprint 2', status: 'active', goal: 'Ship the board', stats: stats(2, 7, 6, 27) });
const finished = makeSprint({
  id: 's1',
  name: 'Sprint 1',
  status: 'completed',
  // The unfinished todo left the sprint, so the live numbers look perfect.
  stats: stats(4, 4, 13, 13),
  completedStats: { ...stats(4, 5, 13, 16), carriedOver: 1 },
});
const planned = makeSprint({ id: 's3', name: 'Sprint 3' });

function renderPage() {
  server.use(
    http.get(`${API}/projects/p1/sprints`, () => HttpResponse.json({ sprints: [active, planned, finished] })),
    http.get(`${API}/sprints/s2/todos`, () =>
      HttpResponse.json(makeBoard(active, [makeTodo({ id: 'todo-9', key: 'KAN-9', title: 'Drag and drop', status: 'in_review' })]))
    ),
    http.get(`${API}/sprints/s1/todos`, () => HttpResponse.json(makeBoard(finished, [])))
  );
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId/sprints" element={<SprintsPage />} />
      <Route path="/projects/:projectId/sprints/:sprintId" element={<SprintsPage />} />
    </Routes>,
    { route: '/projects/p1/sprints' }
  );
}

describe('SprintsPage', () => {
  it('opens on the active sprint, with completion counted in points', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Sprint 2' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sprint 2/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('22%')).toBeInTheDocument();
    const group = await screen.findByRole('region', { name: 'In review' });
    expect(within(group).getByRole('button', { name: /Drag and drop/ })).toBeInTheDocument();
  });

  it('switches sprint and shows the numbers from the day it was completed', async () => {
    const { user } = renderPage();

    await user.click(await screen.findByRole('link', { name: /Sprint 1/ }));

    expect(await screen.findByRole('heading', { name: 'Sprint 1' })).toBeInTheDocument();
    expect(screen.getByText('81%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sprint 1/ })).toHaveTextContent('13/16 pts');
  });
});
