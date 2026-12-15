/**
 * Demo-mode database: the same shape as server/src/db/store.ts, kept in
 * localStorage so every visitor gets their own copy of the data.
 */
import type {
  SprintStats,
  SprintStatus,
  SprintSummary,
  StoryPoints,
  TodoPriority,
  TodoStatus,
  TodoType,
} from '../types/api';
import { DEMO_CREDENTIALS, DEMO_STORAGE_KEY } from './config';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface ProjectRecord {
  id: string;
  userId: string;
  name: string;
  key: string;
  description: string;
  nextTodoNumber: number;
  nextSprintNumber: number;
  createdAt: string;
  updatedAt: string;
}

export interface SprintRecord {
  id: string;
  projectId: string;
  name: string;
  goal: string;
  startDate: string | null;
  endDate: string | null;
  status: SprintStatus;
  startedAt: string | null;
  completedAt: string | null;
  completedStats: (SprintStats & { carriedOver: number }) | null;
  summary: SprintSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface TodoRecord {
  id: string;
  projectId: string;
  sprintId: string | null;
  key: string;
  title: string;
  description: string;
  type: TodoType;
  status: TodoStatus;
  priority: TodoPriority;
  storyPoints: StoryPoints | null;
  labels: string[];
  dueDate: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface Data {
  users: UserRecord[];
  projects: ProjectRecord[];
  sprints: SprintRecord[];
  todos: TodoRecord[];
}

const STORAGE_KEY = DEMO_STORAGE_KEY;
export const DEMO_USER_ID = 'demo-user';
export const DEMO_EMAIL = DEMO_CREDENTIALS.email;
export const DEMO_PASSWORD = DEMO_CREDENTIALS.password;
export const SEED_PASSWORD_MARKER = 'seed:demo-password';

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Not real security (the data lives in the visitor's own browser), just avoids storing plain text. */
export async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(`kanbot-demo:${password}`);
  if (typeof crypto === 'undefined' || !crypto.subtle) return `plain:${password}`;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

class LocalStore {
  private cache: Data | null = null;

  get data(): Data {
    if (!this.cache) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this.cache = raw ? (JSON.parse(raw) as Data) : null;
      } catch {
        this.cache = null;
      }
      if (!this.cache) {
        this.cache = seedData();
        this.save();
      }
    }
    return this.cache;
  }

  write<T>(mutate: (data: Data) => T): T {
    const result = mutate(this.data);
    this.save();
    return result;
  }

  private save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cache));
    } catch {
      // Storage full or blocked: keep working in memory for this visit.
    }
  }
}

export const db = new LocalStore();

/** Demo data matching server/src/scripts/seed.ts, with dates relative to today. */
function seedData(): Data {
  const today = new Date().toISOString().slice(0, 10);
  const addDays = (date: string, days: number) => {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };
  const iso = (date: string) => `${date}T09:00:00.000Z`;

  const user: UserRecord = {
    id: DEMO_USER_ID,
    name: 'Demo Student',
    email: DEMO_EMAIL,
    // Hashing is async; the login route treats this marker as DEMO_PASSWORD.
    passwordHash: SEED_PASSWORD_MARKER,
    createdAt: iso(addDays(today, -30)),
  };

  const project: ProjectRecord = {
    id: uid(),
    userId: user.id,
    name: 'Kanbot Web App',
    key: 'KAN',
    description: 'Building the Kanbot frontend: auth, backlog, sprint board and the AI assistant.',
    nextTodoNumber: 1,
    nextSprintNumber: 4,
    createdAt: iso(addDays(today, -30)),
    updatedAt: iso(today),
  };

  const sideProject: ProjectRecord = {
    id: uid(),
    userId: user.id,
    name: 'Personal Portfolio',
    key: 'PORT',
    description: 'My portfolio website.',
    nextTodoNumber: 1,
    nextSprintNumber: 1,
    createdAt: iso(addDays(today, -10)),
    updatedAt: iso(addDays(today, -2)),
  };

  const sprint = (p: Partial<SprintRecord> & Pick<SprintRecord, 'name' | 'status'>): SprintRecord => ({
    id: uid(),
    projectId: project.id,
    goal: '',
    startDate: null,
    endDate: null,
    startedAt: null,
    completedAt: null,
    completedStats: null,
    summary: null,
    createdAt: iso(addDays(today, -30)),
    updatedAt: iso(today),
    ...p,
  });

  const sprint1 = sprint({
    name: 'Sprint 1',
    status: 'completed',
    goal: 'Set up the project and authentication',
    startDate: addDays(today, -21),
    endDate: addDays(today, -8),
    startedAt: iso(addDays(today, -21)),
    completedAt: iso(addDays(today, -8)),
    completedStats: {
      totalTodos: 5,
      doneTodos: 4,
      totalPoints: 16,
      donePoints: 13,
      byStatus: { todo: 0, in_progress: 1, in_review: 0, done: 4 },
      carriedOver: 1,
    },
  });
  const sprint2 = sprint({
    name: 'Sprint 2',
    status: 'active',
    goal: 'A working backlog and sprint board',
    startDate: addDays(today, -6),
    endDate: addDays(today, 8),
    startedAt: iso(addDays(today, -6)),
  });
  const sprint3 = sprint({ name: 'Sprint 3', status: 'planned', goal: 'Ship the AI assistant' });

  type Seed = [title: string, type: TodoType, priority: TodoPriority, points: StoryPoints | null, status: TodoStatus, labels?: string[]];
  const todos: TodoRecord[] = [];
  function add(p: ProjectRecord, sprintId: string | null, items: Seed[]) {
    const orders = new Map<string, number>();
    for (const [title, type, priority, storyPoints, status, labels = []] of items) {
      const list = sprintId === null ? 'backlog' : status;
      const order = orders.get(list) ?? 0;
      orders.set(list, order + 1);
      const created = iso(addDays(today, -20 + (todos.length % 15)));
      todos.push({
        id: uid(),
        projectId: p.id,
        sprintId,
        key: `${p.key}-${p.nextTodoNumber++}`,
        title,
        description: `${title}. Done when it works, handles loading and error states, and is reviewed.`,
        type,
        status,
        priority,
        storyPoints,
        labels,
        dueDate: null,
        order,
        createdAt: created,
        updatedAt: created,
        completedAt: status === 'done' ? iso(addDays(today, -3)) : null,
      });
    }
  }

  add(project, sprint1.id, [
    ['Set up Vite + React + TypeScript', 'task', 'high', 2, 'done', ['setup']],
    ['Build the login page', 'story', 'high', 3, 'done', ['auth']],
    ['Build the register page', 'story', 'high', 3, 'done', ['auth']],
    ['Add the auth guard', 'task', 'urgent', 5, 'done', ['auth']],
  ]);
  add(project, sprint2.id, [
    ['Persist the session across reloads', 'task', 'high', 3, 'done', ['auth']],
    ['Projects list page', 'story', 'high', 3, 'done'],
    ['Backlog list with create todo', 'story', 'high', 5, 'in_review', ['backlog']],
    ['Todo details modal', 'story', 'medium', 5, 'in_progress'],
    ['Drag and drop between columns', 'story', 'high', 8, 'in_progress', ['board']],
    ['Sprint progress bar', 'task', 'low', 2, 'todo', ['board']],
    ['Board shows wrong count after delete', 'bug', 'urgent', 1, 'todo', ['board']],
  ]);
  add(project, sprint3.id, [
    ['AI assistant chat panel', 'story', 'high', 5, 'todo', ['ai']],
    ['Generate todos with AI', 'story', 'high', 5, 'todo', ['ai']],
  ]);
  add(project, null, [
    ['Plan sprint with AI', 'story', 'high', 5, 'todo', ['ai']],
    ['Sprint summary with AI', 'story', 'medium', 3, 'todo', ['ai']],
    ['Complete sprint dialog', 'story', 'high', 3, 'todo'],
    ['Sprints history page', 'story', 'medium', 3, 'todo'],
    ['Search and filter the backlog', 'task', 'medium', 3, 'todo', ['backlog']],
    ['Empty states for every page', 'task', 'low', 2, 'todo'],
    ['Login button stays disabled after an error', 'bug', 'high', 1, 'todo', ['auth']],
    ['Dark mode', 'story', 'low', 5, 'todo'],
    ['Keyboard shortcuts', 'task', 'low', null, 'todo'],
  ]);
  add(sideProject, null, [
    ['Write the About section', 'task', 'medium', 2, 'todo'],
    ['Add project screenshots', 'task', 'low', 1, 'todo'],
  ]);

  return { users: [user], projects: [project, sideProject], sprints: [sprint1, sprint2, sprint3], todos };
}
