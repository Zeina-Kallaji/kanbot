import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';
import { screen, waitFor, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { makeBoard, makeSprint, makeTodo } from '../../test/fixtures';
import { renderWithProviders } from '../../test/render';
import { API, server } from '../../test/server';
import type { Todo } from '../../types/api';
import BoardPage from './BoardPage';

it('offers only the next column in the card menu, and moves the card there', async () => {
  const sprint = makeSprint({ id: 's1', status: 'active' });
  let todo: Todo = makeTodo({ id: 'todo-1', key: 'KAN-1', sprintId: 's1' });
  server.use(
    http.get(`${API}/projects/p1/sprints`, () => HttpResponse.json({ sprints: [sprint] })),
    http.get(`${API}/sprints/s1/todos`, () => HttpResponse.json(makeBoard(sprint, [todo]))),
    http.post(`${API}/todos/todo-1/move`, async ({ request }) => {
      todo = { ...todo, ...((await request.json()) as Partial<Todo>) };
      return HttpResponse.json({ todo });
    })
  );
  const { user } = renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId/board" element={<BoardPage />} />
    </Routes>,
    { route: '/projects/p1/board' }
  );

  await user.click(await screen.findByRole('button', { name: 'Actions for KAN-1' }));
  expect(screen.getAllByRole('menuitem', { name: /Move to/ }).map((item) => item.textContent)).toEqual([
    'Move to In progress',
  ]);

  await user.click(screen.getByRole('menuitem', { name: 'Move to In progress' }));
  const column = await screen.findByRole('region', { name: 'In progress' });
  await waitFor(() => expect(within(column).getByText('KAN-1')).toBeInTheDocument());
});
