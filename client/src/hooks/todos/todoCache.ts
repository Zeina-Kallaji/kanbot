import type { QueryClient, QueryKey } from '@tanstack/react-query';
import {
  TODO_STATUSES,
  type SprintBoardResponse,
  type Todo,
  type TodoListQuery,
  type TodoListResponse,
} from '../../types/api';
import { sprintKeys } from '../sprints/sprintKeys';
import { todoKeys } from './todoKeys';

/** Prefix that matches every cached sprint board. */
export const boardQueryPrefix = [...sprintKeys.all, 'board'] as const;

export type CacheSnapshot = [QueryKey, unknown][];

/** Snapshot every todo list of a project and every board, for rollback. */
export async function snapshotTodoCaches(
  queryClient: QueryClient,
  projectId: string
): Promise<CacheSnapshot> {
  const listKey = todoKeys.projectLists(projectId);
  await Promise.all([
    queryClient.cancelQueries({ queryKey: listKey }),
    queryClient.cancelQueries({ queryKey: boardQueryPrefix }),
  ]);
  return [
    ...queryClient.getQueriesData<TodoListResponse>({ queryKey: listKey }),
    ...queryClient.getQueriesData<SprintBoardResponse>({ queryKey: boardQueryPrefix }),
  ];
}

export function restoreSnapshot(queryClient: QueryClient, snapshot?: CacheSnapshot) {
  snapshot?.forEach(([queryKey, data]) => queryClient.setQueryData(queryKey, data));
}

/** Find a todo in any cached list or board of the project. */
export function findCachedTodo(
  queryClient: QueryClient,
  projectId: string,
  todoId: string
): Todo | undefined {
  const fromLists = queryClient
    .getQueriesData<TodoListResponse>({ queryKey: todoKeys.projectLists(projectId) })
    .flatMap(([, response]) => response?.todos ?? [])
    .find((todo) => todo.id === todoId);
  if (fromLists) return fromLists;

  return queryClient
    .getQueriesData<SprintBoardResponse>({ queryKey: boardQueryPrefix })
    .flatMap(([, response]) =>
      response ? TODO_STATUSES.flatMap((status) => response.columns[status]) : []
    )
    .find((todo) => todo.id === todoId);
}

export function getListFilters(queryKey: QueryKey): TodoListQuery {
  const filters = queryKey[3];
  return filters && typeof filters === 'object' ? (filters as TodoListQuery) : {};
}

export function matchesFilters(todo: Todo, filters: TodoListQuery): boolean {
  if (filters.sprintId === 'backlog' && todo.sprintId !== null) return false;
  if (
    filters.sprintId &&
    filters.sprintId !== 'backlog' &&
    todo.sprintId !== filters.sprintId
  ) return false;
  if (filters.status && todo.status !== filters.status) return false;
  if (filters.priority && todo.priority !== filters.priority) return false;
  if (filters.type && todo.type !== filters.type) return false;
  if (filters.search) {
    const search = filters.search.toLowerCase();
    const searchable = [todo.key, todo.title, todo.description, ...todo.labels]
      .join(' ')
      .toLowerCase();
    if (!searchable.includes(search)) return false;
  }
  return true;
}

/** Recompute the live sprint stats from the board columns. */
function withRecomputedStats(board: SprintBoardResponse): SprintBoardResponse {
  const points = (todos: Todo[]) =>
    todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0);
  const all = TODO_STATUSES.flatMap((status) => board.columns[status]);
  const byStatus = Object.fromEntries(
    TODO_STATUSES.map((status) => [status, board.columns[status].length])
  ) as SprintBoardResponse['sprint']['stats']['byStatus'];

  return {
    ...board,
    sprint: {
      ...board.sprint,
      stats: {
        totalTodos: all.length,
        doneTodos: board.columns.done.length,
        totalPoints: points(all),
        donePoints: points(board.columns.done),
        byStatus,
      },
    },
  };
}

/**
 * Apply a change to every cached board: remove the todo everywhere and,
 * when `placed` is given and belongs to that board's sprint, insert it at
 * `position` in its status column.
 */
export function updateCachedBoards(
  queryClient: QueryClient,
  todoId: string,
  placed?: { todo: Todo; position: number }
) {
  const boards = queryClient.getQueriesData<SprintBoardResponse>({
    queryKey: boardQueryPrefix,
  });

  for (const [key, board] of boards) {
    if (!board) continue;
    const columns = Object.fromEntries(
      TODO_STATUSES.map((status) => [
        status,
        board.columns[status].filter((todo) => todo.id !== todoId),
      ])
    ) as SprintBoardResponse['columns'];

    if (placed && placed.todo.sprintId === board.sprint.id) {
      const column = columns[placed.todo.status];
      const position = Math.max(0, Math.min(placed.position, column.length));
      column.splice(position, 0, placed.todo);
      columns[placed.todo.status] = column.map((todo, index) => ({ ...todo, order: index }));
    }

    queryClient.setQueryData<SprintBoardResponse>(
      key,
      withRecomputedStats({ ...board, columns })
    );
  }
}
