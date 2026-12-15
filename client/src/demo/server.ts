/**
 * Demo mode: an in-browser copy of the Kanbot API (server/src/routes/*).
 * `handleDemoRequest` takes the same method/path/body the real API gets and
 * answers with a `Response`, so the rest of the app cannot tell the difference.
 */
import { z } from 'zod';
import {
  STORY_POINTS,
  TODO_PRIORITIES,
  TODO_STATUSES,
  TODO_TYPES,
  type Todo,
  type TodoStatus,
} from '../types/api';
import * as ai from './assistant';
import {
  activeSprintOf,
  addDays,
  applyStatus,
  assertMovable,
  assertOpenSprint,
  byOrder,
  getProject,
  getSprint,
  getTodo,
  listOf,
  moveTodo,
  nextOrder,
  now,
  renumber,
  sortSprints,
  statsFor,
  today,
  todosOfSprint,
  toProjectWithStats,
  toSprint,
  toTodo,
  toUser,
} from './board';
import { AppError, badRequest, conflict, notFound } from './errors';
import {
  db,
  DEMO_PASSWORD,
  hashPassword,
  SEED_PASSWORD_MARKER,
  uid,
  type ProjectRecord,
  type SprintRecord,
  type TodoRecord,
} from './store';

// ───────────── Plumbing ─────────────

interface Ctx {
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
  userId: string;
}
interface Result {
  status?: number;
  body?: unknown;
}
type Handler = (ctx: Ctx) => Result | Promise<Result>;
interface Route {
  method: string;
  pattern: RegExp;
  keys: string[];
  auth: boolean;
  handler: Handler;
}

const routes: Route[] = [];
function route(method: string, path: string, handler: Handler, auth = true) {
  const keys: string[] = [];
  const pattern = new RegExp(
    `^${path.replace(/:(\w+)/g, (_, key: string) => {
      keys.push(key);
      return '([^/]+)';
    })}$`,
  );
  routes.push({ method, pattern, keys, auth, handler });
}

function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const details = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  const first = details[0];
  throw new AppError(
    400,
    'VALIDATION_ERROR',
    first ? `${first.path ? `${first.path}: ` : ''}${first.message}` : 'Invalid request',
    details,
  );
}

const TOKEN_PREFIX = 'demo.';
const tokenFor = (userId: string) => `${TOKEN_PREFIX}${userId}`;

function userIdFrom(token: string | null): string {
  const id = token?.startsWith(TOKEN_PREFIX) ? token.slice(TOKEN_PREFIX.length) : null;
  if (!id || !db.data.users.some((u) => u.id === id)) {
    throw new AppError(401, 'UNAUTHORIZED', 'Your session has expired. Please log in again.');
  }
  return id;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** A short pause so loaders and optimistic updates behave like they do against the real API. */
const latency = () => new Promise((r) => setTimeout(r, 150 + Math.random() * 150));

export async function handleDemoRequest(
  method: string,
  pathWithQuery: string,
  body: unknown,
  token: string | null,
): Promise<Response> {
  await latency();
  const [path = '', search = ''] = pathWithQuery.split('?');
  try {
    for (const r of routes) {
      if (r.method !== method) continue;
      const match = r.pattern.exec(path);
      if (!match) continue;
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(match[i + 1]!)]));
      const query = Object.fromEntries(new URLSearchParams(search));
      const userId = r.auth ? userIdFrom(token) : '';
      const result = await r.handler({ params, query, body, userId });
      if (result.body === undefined) return new Response(null, { status: result.status ?? 204 });
      return json(result.status ?? 200, result.body);
    }
    throw new AppError(404, 'NOT_FOUND', `Route ${method} ${path} not found`);
  } catch (error) {
    if (error instanceof AppError) {
      return json(error.status, {
        error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) },
      });
    }
    console.error('[demo api]', error);
    return json(500, { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong in the demo.' } });
  }
}

// ───────────── Schemas (server/src/routes/schemas.ts) ─────────────

const dateOnly = z.iso.date('Use the format YYYY-MM-DD');
const status = z.enum(TODO_STATUSES);
const priority = z.enum(TODO_PRIORITIES);
const todoType = z.enum(TODO_TYPES);
const storyPoints = z
  .number()
  .refine((n): n is (typeof STORY_POINTS)[number] => (STORY_POINTS as readonly number[]).includes(n), {
    message: `Story points must be one of ${STORY_POINTS.join(', ')}`,
  });

const createTodoSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().max(5000).default(''),
  type: todoType.default('task'),
  status: status.default('todo'),
  priority: priority.default('medium'),
  storyPoints: storyPoints.nullable().default(null),
  labels: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  dueDate: dateOnly.nullable().default(null),
  sprintId: z.string().nullable().default(null),
});

const updateTodoSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    description: z.string().max(5000),
    type: todoType,
    status,
    priority,
    storyPoints: storyPoints.nullable(),
    labels: z.array(z.string().trim().min(1).max(30)).max(10),
    dueDate: dateOnly.nullable(),
    sprintId: z.string().nullable(),
  })
  .partial();

// ───────────── Auth ─────────────

const email = z.email('Enter a valid email address').trim().toLowerCase();

route(
  'POST',
  '/auth/register',
  async ({ body }) => {
    const input = parse(
      z.object({
        name: z.string().trim().min(1, 'Name is required').max(80),
        email,
        password: z.string().min(8, 'Password must be at least 8 characters').max(200),
      }),
      body,
    );
    if (db.data.users.some((u) => u.email === input.email)) {
      throw new AppError(409, 'CONFLICT', 'An account with this email already exists.', [
        { path: 'email', message: 'An account with this email already exists.' },
      ]);
    }
    const user = { id: uid(), name: input.name, email: input.email, passwordHash: await hashPassword(input.password), createdAt: now() };
    db.write((d) => d.users.push(user));
    return { status: 201, body: { token: tokenFor(user.id), user: toUser(user) } };
  },
  false,
);

route(
  'POST',
  '/auth/login',
  async ({ body }) => {
    const input = parse(z.object({ email, password: z.string().min(1, 'Password is required') }), body);
    const user = db.data.users.find((u) => u.email === input.email);
    const expected = user?.passwordHash === SEED_PASSWORD_MARKER ? await hashPassword(DEMO_PASSWORD) : user?.passwordHash;
    if (!user || expected !== (await hashPassword(input.password))) {
      throw new AppError(401, 'UNAUTHORIZED', 'Incorrect email or password.');
    }
    return { body: { token: tokenFor(user.id), user: toUser(user) } };
  },
  false,
);

route('GET', '/auth/me', ({ userId }) => ({ body: { user: toUser(db.data.users.find((u) => u.id === userId)!) } }));

// ───────────── Projects ─────────────

const keySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2,6}$/, 'Key must be 2–6 letters');

function keyFromName(name: string): string {
  const words = name.toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(Boolean);
  const key = words.length > 1 ? words.map((w) => w[0]).join('').slice(0, 4) : (words[0] ?? '').slice(0, 3);
  return key.length >= 2 ? key : 'PRJ';
}

function assertUniqueKey(userId: string, key: string, exceptId?: string) {
  if (db.data.projects.some((p) => p.userId === userId && p.key === key && p.id !== exceptId)) {
    throw Object.assign(conflict(`You already have a project with the key "${key}".`), {
      details: [{ path: 'key', message: 'This key is already used by another project' }],
    });
  }
}

route('GET', '/projects', ({ userId }) => ({
  body: {
    projects: db.data.projects
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(toProjectWithStats),
  },
}));

route('POST', '/projects', ({ userId, body }) => {
  const input = parse(
    z.object({
      name: z.string().trim().min(1, 'Name is required').max(80),
      key: keySchema.optional(),
      description: z.string().trim().max(500).default(''),
    }),
    body,
  );
  let key = input.key ?? keyFromName(input.name);
  if (!input.key) {
    const base = key;
    for (let i = 0; db.data.projects.some((p) => p.userId === userId && p.key === key); i++) {
      key = (base + String.fromCharCode(65 + i)).slice(0, 6);
    }
  }
  assertUniqueKey(userId, key);
  const project: ProjectRecord = {
    id: uid(),
    userId,
    name: input.name,
    key,
    description: input.description,
    nextTodoNumber: 1,
    nextSprintNumber: 1,
    createdAt: now(),
    updatedAt: now(),
  };
  db.write((d) => d.projects.push(project));
  return { status: 201, body: { project: toProjectWithStats(project) } };
});

route('GET', '/projects/:projectId', ({ userId, params }) => ({
  body: { project: toProjectWithStats(getProject(userId, params.projectId!)) },
}));

route('PATCH', '/projects/:projectId', ({ userId, params, body }) => {
  const project = getProject(userId, params.projectId!);
  const input = parse(
    z
      .object({
        name: z.string().trim().min(1, 'Name is required').max(80),
        key: keySchema,
        description: z.string().trim().max(500),
      })
      .partial(),
    body,
  );
  if (input.key) assertUniqueKey(userId, input.key, project.id);
  db.write(() => Object.assign(project, input, { updatedAt: now() }));
  return { body: { project: toProjectWithStats(project) } };
});

route('DELETE', '/projects/:projectId', ({ userId, params }) => {
  const project = getProject(userId, params.projectId!);
  db.write((d) => {
    d.projects = d.projects.filter((p) => p.id !== project.id);
    d.sprints = d.sprints.filter((s) => s.projectId !== project.id);
    d.todos = d.todos.filter((t) => t.projectId !== project.id);
  });
  return {};
});

// ───────────── Todos ─────────────

type CreateInput = z.infer<typeof createTodoSchema>;

function buildTodo(project: ProjectRecord, input: CreateInput): TodoRecord {
  const todo: TodoRecord = {
    id: uid(),
    projectId: project.id,
    sprintId: input.sprintId,
    key: `${project.key}-${project.nextTodoNumber++}`,
    title: input.title,
    description: input.description,
    type: input.type,
    status: 'todo',
    priority: input.priority,
    storyPoints: input.storyPoints,
    labels: input.labels,
    dueDate: input.dueDate,
    order: 0,
    createdAt: now(),
    updatedAt: now(),
    completedAt: null,
  };
  applyStatus(todo, input.status);
  todo.order = nextOrder(todo);
  return todo;
}

const STATUS_RANK = Object.fromEntries(TODO_STATUSES.map((s, i) => [s, i])) as Record<string, number>;

route('GET', '/projects/:projectId/todos', ({ userId, params, query }) => {
  const project = getProject(userId, params.projectId!);
  const q = parse(
    z.object({
      sprintId: z.string().optional(),
      status: status.optional(),
      priority: priority.optional(),
      type: todoType.optional(),
      search: z.string().trim().max(100).optional(),
    }),
    query,
  );
  const search = q.search?.toLowerCase();
  const todos = db.data.todos
    .filter((t) => t.projectId === project.id)
    .filter((t) => q.sprintId === undefined || t.sprintId === (q.sprintId === 'backlog' ? null : q.sprintId))
    .filter((t) => !q.status || t.status === q.status)
    .filter((t) => !q.priority || t.priority === q.priority)
    .filter((t) => !q.type || t.type === q.type)
    .filter((t) => !search || [t.key, t.title, t.description, ...t.labels].some((f) => f.toLowerCase().includes(search)))
    .sort((a, b) =>
      a.sprintId === b.sprintId
        ? (a.sprintId === null ? 0 : STATUS_RANK[a.status]! - STATUS_RANK[b.status]!) || byOrder(a, b)
        : (a.sprintId ?? '').localeCompare(b.sprintId ?? ''),
    );
  return { body: { todos: todos.map(toTodo) } };
});

route('POST', '/projects/:projectId/todos', ({ userId, params, body }) => {
  const project = getProject(userId, params.projectId!);
  const input = parse(createTodoSchema, body);
  assertOpenSprint(project.id, input.sprintId);
  const todo = db.write((d) => {
    const t = buildTodo(project, input);
    d.todos.push(t);
    project.updatedAt = now();
    return t;
  });
  return { status: 201, body: { todo: toTodo(todo) } };
});

route('POST', '/projects/:projectId/todos/bulk', ({ userId, params, body }) => {
  const project = getProject(userId, params.projectId!);
  const input = parse(z.object({ todos: z.array(createTodoSchema).min(1).max(50) }), body);
  input.todos.forEach((t, i) => assertOpenSprint(project.id, t.sprintId, `todos.${i}.sprintId`));
  const todos = db.write((d) => {
    const created = input.todos.map((item) => {
      const t = buildTodo(project, item);
      d.todos.push(t);
      return t;
    });
    project.updatedAt = now();
    return created;
  });
  return { status: 201, body: { todos: todos.map(toTodo) } };
});

route('GET', '/todos/:todoId', ({ userId, params }) => ({ body: { todo: toTodo(getTodo(userId, params.todoId!).todo) } }));

route('PATCH', '/todos/:todoId', ({ userId, params, body }) => {
  const { todo, project } = getTodo(userId, params.todoId!);
  const { sprintId, status: newStatus, ...fields } = parse(updateTodoSchema, body);
  const sprintChanges = sprintId !== undefined && sprintId !== todo.sprintId;
  if (sprintChanges || (newStatus && newStatus !== todo.status)) assertMovable(todo);
  if (sprintChanges) assertOpenSprint(project.id, sprintId);
  db.write(() => {
    Object.assign(todo, fields, { updatedAt: now() });
    const targetSprint = sprintId === undefined ? todo.sprintId : sprintId;
    const targetStatus = newStatus ?? todo.status;
    const listChanges = targetSprint !== todo.sprintId || (targetSprint !== null && targetStatus !== todo.status);
    if (listChanges) moveTodo(todo, { sprintId: targetSprint, status: targetStatus, position: Number.MAX_SAFE_INTEGER });
    else applyStatus(todo, targetStatus);
    project.updatedAt = now();
  });
  return { body: { todo: toTodo(todo) } };
});

route('POST', '/todos/:todoId/move', ({ userId, params, body }) => {
  const { todo, project } = getTodo(userId, params.todoId!);
  const input = parse(
    z.object({
      sprintId: z.string().nullable().optional(),
      status: status.optional(),
      position: z.number().int().min(0, 'Position must be 0 or more'),
    }),
    body,
  );
  assertMovable(todo);
  const sprintId = input.sprintId === undefined ? todo.sprintId : input.sprintId;
  if (sprintId !== todo.sprintId) assertOpenSprint(project.id, sprintId);
  db.write(() => {
    moveTodo(todo, { sprintId, status: input.status ?? todo.status, position: input.position });
    project.updatedAt = now();
  });
  return { body: { todo: toTodo(todo) } };
});

route('DELETE', '/todos/:todoId', ({ userId, params }) => {
  const { todo } = getTodo(userId, params.todoId!);
  db.write((d) => {
    d.todos = d.todos.filter((t) => t.id !== todo.id);
    renumber(listOf(todo));
  });
  return {};
});

// ───────────── Sprints ─────────────

const sprintFields = {
  name: z.string().trim().min(1, 'Name is required').max(80),
  goal: z.string().trim().max(300),
  startDate: dateOnly.nullable(),
  endDate: dateOnly.nullable(),
};

function assertDates(startDate: string | null | undefined, endDate: string | null | undefined) {
  if (startDate && endDate && endDate < startDate) throw badRequest('End date must be on or after the start date', 'endDate');
}

route('GET', '/projects/:projectId/sprints', ({ userId, params }) => {
  const project = getProject(userId, params.projectId!);
  return { body: { sprints: sortSprints(db.data.sprints.filter((s) => s.projectId === project.id)).map(toSprint) } };
});

route('POST', '/projects/:projectId/sprints', ({ userId, params, body }) => {
  const project = getProject(userId, params.projectId!);
  const input = parse(
    z.object({
      name: sprintFields.name.optional(),
      goal: sprintFields.goal.default(''),
      startDate: sprintFields.startDate.default(null),
      endDate: sprintFields.endDate.default(null),
      todoIds: z.array(z.string()).max(100).default([]),
    }),
    body,
  );
  assertDates(input.startDate, input.endDate);
  const todos = input.todoIds.map((id, i) => {
    const todo = db.data.todos.find((t) => t.id === id && t.projectId === project.id);
    if (!todo) throw badRequest('Todo not found', `todoIds.${i}`);
    if (todo.sprintId !== null) throw badRequest(`${todo.key} is not in the backlog`, `todoIds.${i}`);
    return todo;
  });
  const sprint = db.write((d) => {
    const s: SprintRecord = {
      id: uid(),
      projectId: project.id,
      name: input.name ?? `Sprint ${project.nextSprintNumber}`,
      goal: input.goal,
      startDate: input.startDate,
      endDate: input.endDate,
      status: 'planned',
      startedAt: null,
      completedAt: null,
      completedStats: null,
      summary: null,
      createdAt: now(),
      updatedAt: now(),
    };
    project.nextSprintNumber++;
    d.sprints.push(s);
    for (const todo of todos) moveTodo(todo, { sprintId: s.id, status: todo.status, position: Number.MAX_SAFE_INTEGER });
    project.updatedAt = now();
    return s;
  });
  return { status: 201, body: { sprint: toSprint(sprint) } };
});

route('GET', '/sprints/:sprintId', ({ userId, params }) => ({ body: { sprint: toSprint(getSprint(userId, params.sprintId!).sprint) } }));

route('GET', '/sprints/:sprintId/todos', ({ userId, params }) => {
  const { sprint } = getSprint(userId, params.sprintId!);
  const columns = Object.fromEntries(TODO_STATUSES.map((s) => [s, [] as Todo[]])) as Record<TodoStatus, Todo[]>;
  for (const todo of todosOfSprint(sprint.id)) columns[todo.status].push(toTodo(todo));
  return { body: { sprint: toSprint(sprint), columns } };
});

route('PATCH', '/sprints/:sprintId', ({ userId, params, body }) => {
  const { sprint, project } = getSprint(userId, params.sprintId!);
  const input = parse(z.object(sprintFields).partial(), body);
  assertDates(
    input.startDate === undefined ? sprint.startDate : input.startDate,
    input.endDate === undefined ? sprint.endDate : input.endDate,
  );
  db.write(() => {
    Object.assign(sprint, input, { updatedAt: now() });
    project.updatedAt = now();
  });
  return { body: { sprint: toSprint(sprint) } };
});

route('DELETE', '/sprints/:sprintId', ({ userId, params }) => {
  const { sprint } = getSprint(userId, params.sprintId!);
  if (sprint.status !== 'planned') throw conflict('Only planned sprints can be deleted.');
  db.write((d) => {
    for (const todo of todosOfSprint(sprint.id)) {
      moveTodo(todo, { sprintId: null, status: todo.status, position: Number.MAX_SAFE_INTEGER });
    }
    d.sprints = d.sprints.filter((s) => s.id !== sprint.id);
  });
  return {};
});

route('POST', '/sprints/:sprintId/start', ({ userId, params, body }) => {
  const { sprint, project } = getSprint(userId, params.sprintId!);
  const input = parse(z.object({ startDate: dateOnly.optional(), endDate: dateOnly.optional() }), body ?? {});
  if (sprint.status !== 'planned') throw conflict('Only planned sprints can be started.');
  const active = activeSprintOf(project.id);
  if (active) throw conflict(`"${active.name}" is still active. Complete it before starting another sprint.`);
  const startDate = input.startDate ?? sprint.startDate ?? today();
  const endDate = input.endDate ?? (sprint.endDate && sprint.endDate >= startDate ? sprint.endDate : addDays(startDate, 14));
  assertDates(startDate, endDate);
  db.write(() => {
    Object.assign(sprint, { status: 'active', startDate, endDate, startedAt: now(), updatedAt: now() });
    project.updatedAt = now();
  });
  return { body: { sprint: toSprint(sprint) } };
});

route('POST', '/sprints/:sprintId/complete', ({ userId, params, body }) => {
  const { sprint, project } = getSprint(userId, params.sprintId!);
  const input = parse(
    z.object({
      moveUnfinishedTo: z.string().min(1).default('backlog'),
      generateAiSummary: z.boolean().default(false),
    }),
    body ?? {},
  );
  if (sprint.status !== 'active') throw conflict('Only the active sprint can be completed.');

  let target: string | null = null;
  if (input.moveUnfinishedTo !== 'backlog') {
    const next = db.data.sprints.find((s) => s.id === input.moveUnfinishedTo && s.projectId === project.id);
    if (!next || next.status !== 'planned') throw badRequest('Choose the backlog or a planned sprint', 'moveUnfinishedTo');
    target = next.id;
  }

  const todos = todosOfSprint(sprint.id);
  const summaryTodos = todos.map((todo) => ({ ...todo, labels: [...todo.labels] }));
  const unfinished = todos.filter((t) => t.status !== 'done');
  db.write(() => {
    sprint.completedStats = { ...statsFor(todos), carriedOver: unfinished.length };
    for (const todo of unfinished) moveTodo(todo, { sprintId: target, status: todo.status, position: Number.MAX_SAFE_INTEGER });
    renumber(listOf({ projectId: project.id, sprintId: sprint.id, status: 'done' }));
    Object.assign(sprint, { status: 'completed', completedAt: now(), updatedAt: now() });
    project.updatedAt = now();
  });

  let summary;
  if (input.generateAiSummary) {
    const generated = { content: ai.summarizeSprint(sprint, summaryTodos), source: 'mock' as const, generatedAt: now() };
    summary = generated;
    db.write(() => {
      sprint.summary = generated;
      sprint.updatedAt = now();
    });
  }
  return { body: { sprint: toSprint(sprint), ...(summary ? { summary } : {}) } };
});

// ───────────── AI assistant (rule-based mock) ─────────────

route('GET', '/ai/status', () => ({ body: { mode: 'mock', model: null } }));

route('POST', '/projects/:projectId/ai/generate-todos', ({ userId, params, body }) => {
  getProject(userId, params.projectId!);
  const input = parse(
    z.object({
      prompt: z.string().trim().min(3, 'Describe what you want to build').max(2000),
      count: z.number().int().min(1).max(10).default(5),
    }),
    body,
  );
  return { body: { todos: ai.generateTodos(input.prompt, input.count), source: 'mock' } };
});

route('POST', '/projects/:projectId/ai/plan-sprint', ({ userId, params, body }) => {
  const project = getProject(userId, params.projectId!);
  const input = parse(
    z.object({
      capacity: z.number().int('Capacity must be a whole number').min(1).max(200),
      sprintLengthWeeks: z.number().int().min(1).max(4).default(2),
      focus: z.string().trim().max(300).optional(),
    }),
    body,
  );
  const plan = ai.planSprint(project, input.capacity, input.sprintLengthWeeks, input.focus || undefined);
  return { body: { ...plan, source: 'mock' } };
});

route('POST', '/sprints/:sprintId/ai/summary', ({ userId, params, body }) => {
  const input = parse(z.object({ projectId: z.string().min(1) }), body ?? {});
  const { sprint, project } = getSprint(userId, params.sprintId!);
  if (project.id !== input.projectId) throw notFound('Sprint');
  if (sprint.status === 'planned') throw conflict('A planned sprint has nothing to summarize yet. Start it first.');
  const summary = { content: ai.summarizeSprint(sprint), source: 'mock' as const, generatedAt: now() };
  db.write(() => {
    sprint.summary = summary;
    sprint.updatedAt = now();
  });
  return { body: { sprint: toSprint(sprint), summary } };
});

route('POST', '/projects/:projectId/ai/chat', ({ userId, params, body }) => {
  const project = getProject(userId, params.projectId!);
  const { messages } = parse(
    z.object({
      messages: z
        .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(4000) }))
        .min(1)
        .max(30)
        .refine((m) => m.at(-1)?.role === 'user', 'The last message must be from the user'),
    }),
    body,
  );
  return { body: { message: { role: 'assistant', content: ai.chat(project, messages) }, source: 'mock' } };
});
