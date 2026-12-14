import { api } from './client';
import type {
  Todo,
  TodoListQuery,
  CreateTodoRequest,
  BulkCreateTodosRequest,
  BulkCreateTodosResponse,
  UpdateTodoRequest,
  MoveTodoRequest,
} from '../types/api';

interface TodosResponse {
  todos: Todo[];
}

interface TodoResponse {
  todo: Todo;
}

/** Todos of a project; supports backlog/sprint, status, priority, type and search filters. */
export function listTodos(projectId: string, query: TodoListQuery = {}) {
  const params = new URLSearchParams();
  for (const key of ['sprintId', 'status', 'priority', 'type', 'search'] as const) {
    const value = query[key];
    if (value !== undefined && value !== '') params.set(key, value);
  }
  const queryString = params.toString();
  return api.get<TodosResponse>(
    `/projects/${projectId}/todos${queryString ? `?${queryString}` : ''}`
  );
}

export const getTodo = (todoId: string) => api.get<TodoResponse>(`/todos/${todoId}`);

export const createTodo = (projectId: string, data: CreateTodoRequest) =>
  api.post<TodoResponse>(`/projects/${projectId}/todos`, data);

export const createTodos = (projectId: string, data: BulkCreateTodosRequest) =>
  api.post<BulkCreateTodosResponse>(`/projects/${projectId}/todos/bulk`, data);

export const updateTodo = (todoId: string, data: UpdateTodoRequest) =>
  api.patch<TodoResponse>(`/todos/${todoId}`, data);

/** Move or reorder a todo between the backlog, sprints and statuses. */
export const moveTodo = (todoId: string, data: MoveTodoRequest) =>
  api.post<TodoResponse>(`/todos/${todoId}/move`, data);

export const deleteTodo = (todoId: string) => api.delete(`/todos/${todoId}`);
