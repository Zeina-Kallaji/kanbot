# Kanbot Client

Kanbot is an Agile task-management application for organizing work around projects, backlogs, and sprints. This directory contains its React and TypeScript single-page application.

Live demo: <https://kanbot-tan.vercel.app> (see [Demo mode](#demo-mode)).

## Project Overview

Kanbot's main workflow is:

1. Select or create a project.
2. Organize work in the project's backlog, including todo type, priority, and story points.
3. Group todos into planned sprints and start a sprint.
4. Track sprint work on the board through **To do**, **In progress**, **In review**, and **Done**, one column at a time.
5. Review sprint progress and completion history.

The client also integrates with the backend's AI endpoints for todo generation, sprint planning, sprint summaries, and an AI chat assistant. AI behavior depends on backend configuration; the client displays when the backend reports that it is using its mock mode.

## Technologies Used

| Technology | Use in Kanbot | Why it fits this client |
|---|---|---|
| React 19 | Component-based pages, reusable UI, and interactive state | Keeps feature views and shared controls composable. |
| TypeScript | Application code and API contract types | Helps keep forms, requests, and UI logic aligned with structured project, sprint, and todo data. |
| Vite 8 | Local development server, hot updates, and production bundling | Provides a fast feedback loop and a straightforward production build. |
| Material UI (MUI) 9 | Interface components, icons, responsive styling, and theming | Supplies consistent accessible building blocks and integrates with the app's centralized theme. |
| React Router | Browser routes and guest/protected route guards | Supports the nested project workflow and preserves return destinations when authentication is required. |
| TanStack Query | API-backed query caching, loading/error state, and mutations | Coordinates server state and cache invalidation when projects, todos, or sprints change. |
| Native Fetch API | HTTP requests in `src/api/client.ts` | Avoids an extra HTTP dependency while a shared wrapper handles JSON, authorization, and API errors. |
| dnd-kit | Drag-and-drop for backlog and sprint board todos | Provides pointer and keyboard sensors for reordering and moving work through the workflow. |
| React Hook Form and Zod | Login, registration, and form validation | Separates form state from validation schemas and supports field-level validation messages. |
| date-fns | Sprint date formatting and date calculations | Handles date display and sprint timing without custom date arithmetic. |
| react-markdown | Rendering assistant and sprint-summary responses | Displays formatted AI responses as Markdown without enabling raw HTML rendering. |
| Sonner | Toast notifications | Provides concise feedback for actions and session events. |
| Emotion | MUI styling engine | Supports MUI's theme-aware `sx` and component styling. |
| Vitest, Testing Library and MSW | Unit and component tests | Tests use the app the way a person does, with API calls answered by a mock server. |

## UI Library and Design Decisions

### Material UI and the theme

MUI is the main component and styling system. Its components provide established interaction patterns for forms, menus, dialogs, chips, navigation, and responsive layouts. Using one library for those patterns reduces one-off styling and helps keep behavior consistent across feature areas.

The theme is created by `createAppTheme()` in `src/theme/theme.ts`. It defines separate light and dark palettes, typography, spacing, shape, and mode-aware component overrides. Custom semantic colors are typed through `src/theme/theme-augmentation.ts` and accessed through MUI's active theme rather than duplicated in individual components.

The theme provider in `src/theme/ThemeModeProvider.tsx`:

- Starts with the saved `kanbot_theme_mode` preference, or follows the operating-system color preference when no choice is saved.
- Persists a manual choice and synchronizes it to other tabs.
- Updates the document color scheme and browser theme color when the mode changes.
- Creates and memoizes the MUI theme for the active mode.

An inline initialization script in `index.html` sets the initial document theme before the client bundle runs to reduce a flash of the wrong color scheme. Global CSS variables in `src/index.css` mirror the theme for browser-level styling such as page backgrounds, links, focus rings, scrollbars, and text selection.

### Palette, labels, and typography

Kanbot's brand uses a deep blue as its primary accent, with neutral surfaces and restrained borders. Dark mode uses neutral graphite surfaces (page, then panels and columns, then cards and dialogs) and keeps blue for actions, selection, and links. Filled controls use the `primaryFill` and `errorFill` tokens with white text, because `primary.main` is a light text color in dark mode.

Todo type and priority colors are centralized in the theme and consumed by the shared `TodoLabels` component. Task, Story, and Bug have distinct type colors; Urgent, High, Medium, and Low use distinct priority colors. Light mode retains its pastel labels, including the softer coral for Urgent. Dark mode gives every label the same quiet gray background and lets the text and icon carry the color. The icon and text stay centered when a list gives every badge the same width.

Red is kept for actions that lose data, such as deleting a todo or resetting the demo. Logging out loses nothing, so its button uses the primary color.

Inter is the preferred font, with system font fallbacks. The theme sets a consistent heading and body type scale, a six-pixel MUI spacing unit, and shared shape and component defaults. Reusable components such as dialogs, loading/error states, page headers, and labels keep common interface patterns consistent while allowing feature-specific content.

### Responsive layout and usability

MUI breakpoints and responsive `sx` values adapt the sidebar, headers, forms, dialogs, sprint views, and board layout to narrower screens. The authenticated layout uses a permanent sidebar on larger screens and a temporary navigation drawer with a compact header on mobile. Backlog and sprint lists use wrapping/grid layouts; board columns adapt to the available viewport rather than requiring one fixed desktop arrangement. On phones the backlog filters and actions share their rows equally.

On phones, confirmations open in the middle of the screen, short forms open as a sheet at the bottom, and the larger dialogs (todo details and the AI tools) fill the screen.

The app includes semantic controls and labels, keyboard-focus styling, accessible names for icon controls, confirmation dialogs for destructive actions, and a keyboard sensor for board drag-and-drop. Touch dragging uses a press-and-hold activation constraint so ordinary movement is less likely to start a drag immediately.

### Light and dark mode

The theme toggle is a sun/moon switch. It sits beside the logo in the sidebar on larger screens, in the top bar on mobile, and in the corner of the login, registration, and not-found screens. It exposes an accessible label and switch state, has reduced-motion handling, and updates the active MUI theme without a page reload. The preference is persisted under `kanbot_theme_mode`; when no preference has been set, the client follows the operating system's light/dark setting.

## Main Features and Implementation Status

The following features are implemented in the current client and are backed by API modules and feature views. They need a compatible backend, or [demo mode](#demo-mode).

| Feature | Current client capability |
|---|---|
| Authentication | Registration, login, session restoration, protected and guest routes, logout, and handling for unauthorized/expired sessions. |
| Projects | List and search projects; create, edit, delete, switch the current project, and see project-level summary information. |
| Backlog | Browse and search backlog todos, filter by priority/type, quickly create todos, and open todo details for editing. Planned sprint sections are also shown from the backlog view. |
| Todo management | Create, edit, move/reorder, and delete todos; set type, priority, status, and story points. The backlog and board share todo details and label components. |
| Sprint management | Create, edit, delete, and start planned sprints; view sprint details and complete active sprints. |
| Active sprint board | View work in four status columns, drag todos one status at a time, forward or back, open todo details, and review sprint progress. |
| Sprint history and statistics | Select sprints and review dates, completion statistics, todo details, and available summaries. |
| AI assistance | Request todo drafts, choose drafts to add to the backlog, request sprint plans and create a sprint from a plan, chat with the assistant, and generate or view sprint summaries. |
| Themes and responsive UI | Switch between light and dark modes and use the project, backlog, sprint, and board views at smaller and larger screen sizes. |

AI calls are made to backend endpoints; the frontend does not call an AI provider directly. The backend can report a built-in mock mode or a configured model-backed mode. The chat transcript is held in client component state and is not presented as a persistent conversation history.

## Prerequisites

- Node.js **20.19+** or **22.12+** is required by the installed Vite 8 toolchain. The server package also specifies Node.js 20 or newer.
- npm, used with the checked-in `package-lock.json`.
- The Kanbot backend running, unless you use [demo mode](#demo-mode).
- Internet access is needed to load Inter from Google Fonts unless the font is otherwise available through the browser cache or network environment.

The client uses `VITE_API_URL` as its API base URL. If it is unset, the code defaults to `http://localhost:4000/api`. Create `client/.env` when you need to point the client at another backend:

```env
VITE_API_URL=http://localhost:4000/api
```

Vite exposes `VITE_` variables to browser code. Do not put API keys, passwords, or other secrets in this client environment file.

## Run the Frontend Locally

From the repository root, install the client dependencies and start the development server:

```bash
cd client
npm install
npm run dev
```

Open the URL printed by Vite (by default, <http://localhost:5173>).

Start the backend separately in another terminal. The server's README documents its environment setup and scripts; its development server defaults to <http://localhost:4000/api>. For the repository's current server setup:

```bash
cd server
npm install
```

Configure `server/.env` from `server/.env.example` as needed, then run:

```bash
npm run dev
```

The backend's AI provider settings are server-side. The backend documentation describes its built-in mock mode when no AI key is configured; real model-backed requests require appropriate backend configuration. Do not copy backend secrets into the frontend.

## Demo Mode

With `VITE_DEMO_MODE=true` the app runs without a backend. `src/demo/` answers every API call in the browser with the same rules as the server, and keeps the data in `localStorage`. AI answers come from simple rules, and the assistant shows a small "Mock AI" label.

- The login page offers a sample project, with no account needed.
- A one-line notice on every signed-in page says where the data is saved, links to the source code, and can reset the sample data after a confirmation.

Production builds turn it on in `.env.production`, which is what the live demo uses. To deploy against a real backend, set it to `false` and set `VITE_API_URL`. To try it with `npm run dev`, set it to `true` in `client/.env.local`.

## Build and Validation

Run these commands from `client/`:

| Command | Purpose |
|---|---|
| `npm run build` | Runs the TypeScript project build (`tsc -b`) and creates the production Vite bundle in `dist/`. |
| `npm run lint` | Runs ESLint across the client. |
| `npm run typecheck` | Runs the TypeScript project build on its own. |
| `npm test` | Runs the unit and component tests once (`npm run test:watch` reruns them on changes). |
| `npm run coverage` | Runs the tests and writes a coverage report to `coverage/`. |
| `npm run preview` | Serves the already-built production bundle locally for preview. |

Tests sit next to the code they cover (`*.test.ts` and `*.test.tsx`), with shared helpers in `src/test/`. GitHub Actions runs lint, typecheck, tests, and build for client changes on `main` and in pull requests (`.github/workflows/client.yml`).

## Project Structure

```text
client/
├── public/                 # Static assets served as-is
├── src/
│   ├── api/                # Fetch wrapper and auth/project/todo/sprint/AI API functions
│   ├── components/         # Shared controls, labels, dialogs, and layout components
│   │   └── layout/         # Headers, sidebar-related elements, and toast integration
│   ├── demo/               # Demo mode: in-browser API, sample data, and notice
│   ├── features/           # Feature screens and feature-specific components
│   │   ├── ai/
│   │   ├── auth/
│   │   ├── backlog/
│   │   ├── board/
│   │   ├── projects/
│   │   └── sprints/
│   ├── hooks/              # Query hooks, mutations, and feature data helpers
│   ├── layouts/            # Authenticated and root layout components
│   ├── lib/                # Shared utilities, including toast helpers
│   ├── pages/              # Standalone route pages such as not-found
│   ├── test/               # Test setup, fixtures, and mock server
│   ├── theme/              # MUI theme, palette typing, and theme mode state
│   ├── types/              # Shared API and domain types
│   ├── main.tsx            # React entry point and top-level providers
│   ├── router.tsx          # Browser route definitions and route guards
│   └── index.css           # Global reset and theme-aware CSS variables
├── index.html              # HTML shell and early theme initialization
├── package.json            # Dependencies and scripts
└── vite.config.ts          # Vite configuration
```

`src/main.tsx` mounts the theme and query providers and the router. `src/App.tsx` installs the authentication provider around routed content. Route definitions are centralized in `src/router.tsx`; individual feature folders own their page-specific UI, while shared components and hooks are reused across routes.

## Backend Integration

`src/api/client.ts` is the shared HTTP layer. It uses the Fetch API, reads `VITE_API_URL` (or its localhost default), serializes JSON requests, and attaches the saved session token to protected requests. It converts API error responses into a typed `ApiError`, including field-level validation details where supplied, and handles unauthorized responses through a registered authentication callback.

Feature API modules in `src/api/` define typed requests for authentication, projects, todos, sprints, and AI. TanStack Query hooks use those functions to load server state, run mutations, and invalidate or update related cached data after changes. The main endpoint groups used by the client include:

- `/auth/*` for registration, login, and the current user.
- `/projects/*`, `/todos/*`, and `/sprints/*` for project and work management.
- `/ai/*` and project/sprint AI routes for assistant status, todo generation, sprint planning, chat, and sprint summaries.

The AI interface is a client for the backend's AI routes. Model provider configuration, keys, and mock-versus-real execution are managed by the backend.

## Known Issues and Limitations

- There are unit and component tests, but no end-to-end tests.
- Outside demo mode, the app requires the backend to be running and reachable at the configured API URL.
- AI output depends on backend mode and configuration; mock mode is not the same as a live model response.
- The client code does not persist the AI chat transcript as conversation history.

No other confirmed frontend functional issues are documented here. Browser compatibility beyond the supported Node/Vite development toolchain has not been specified by the client project.

