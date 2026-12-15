import type { Todo } from '../../types/api';

/** Above this many keys the message is a list already; cards would only repeat it. */
const MAX_CARDS = 3;

/** Todos whose key (e.g. "KAN-11") appears in an assistant message, in order. */
export function mentionedTodos(content: string, todos: Todo[]): Todo[] {
  const keys = [...new Set(content.match(/\b[A-Z]{2,6}-\d+\b/g) ?? [])];
  const found = keys.flatMap((key) => todos.find((todo) => todo.key === key) ?? []);
  return found.length <= MAX_CARDS ? found : [];
}
