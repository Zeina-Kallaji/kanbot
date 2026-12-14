import type { Sprint, SprintBoardResponse, Todo } from '../types/api';

let nextId = 1;

export function makeTodo(overrides: Partial<Todo> = {}): Todo {
  const id = overrides.id ?? `todo-${nextId++}`;
  return {
    id,
    projectId: 'project-1',
    sprintId: null,
    key: `KAN-${id.replace(/\D/g, '') || '1'}`,
    title: `Todo ${id}`,
    description: '',
    type: 'task',
    status: 'todo',
    priority: 'medium',
    storyPoints: null,
    labels: [],
    dueDate: null,
    order: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    completedAt: null,
    ...overrides,
  };
}

export function makeSprint(overrides: Partial<Sprint> = {}): Sprint {
  return {
    id: 'sprint-1',
    projectId: 'project-1',
    name: 'Sprint 1',
    goal: '',
    startDate: null,
    endDate: null,
    status: 'planned',
    startedAt: null,
    completedAt: null,
    completedStats: null,
    summary: null,
    stats: {
      totalTodos: 0,
      doneTodos: 0,
      totalPoints: 0,
      donePoints: 0,
      byStatus: { todo: 0, in_progress: 0, in_review: 0, done: 0 },
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeBoard(sprint: Sprint, todos: Todo[]): SprintBoardResponse {
  const columns: SprintBoardResponse['columns'] = { todo: [], in_progress: [], in_review: [], done: [] };
  for (const todo of todos) columns[todo.status].push(todo);
  return { sprint, columns };
}
