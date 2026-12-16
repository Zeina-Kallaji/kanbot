<p align="center"><img src="design/logo/kanbot-logo.png" alt="Kanbot" width="360"></p>

# Kanbot

> **Your sprint board with an AI teammate.** A personal todo app built around agile sprints (backlog → sprint → board) with a simple AI assistant that writes todos, plans sprints and summarises them.

**[Try the live demo →](https://kanbot-tan.vercel.app)** On the login page choose **Just looking around?** to open a sample project, no account needed. The demo runs fully in your browser: changes are saved only on your device, and the AI answers come from simple rules instead of a real model.

## What it does

- **Projects and backlog:** create todos with a type, priority, story points and labels, then search, filter and drag them into sprints.
- **Sprints:** plan, start and complete a sprint, and look back at past ones.
- **Board:** drag todos through To do, In progress, In review and Done, one column at a time.
- **AI assistant:** turns an idea into todos, suggests a sprint that fits your capacity, summarises a sprint and answers questions about the project.
- **Light and dark mode**, on phones, tablets and desktops.

## Repository

| Folder | What it is |
|---|---|
| [`client/`](client/) | React 19 + TypeScript + Vite app with Material UI, TanStack Query and dnd-kit |
| [`server/`](server/) | Express 5 + TypeScript API: auth (JWT), projects, backlog, sprints, board, AI assistant (mock or real LLM) |
| [`docs/`](docs/) | Requirements and implementation plan, in English and Arabic |
| [`design/`](design/) | Low-fidelity wireframes and the logo |

## Documents

| | English | العربية |
|---|---|---|
| Requirements | [REQUIREMENTS.en.md](docs/REQUIREMENTS.en.md) | [REQUIREMENTS.ar.md](docs/REQUIREMENTS.ar.md) |
| Implementation plan + API design | [IMPLEMENTATION-PLAN.en.md](docs/IMPLEMENTATION-PLAN.en.md) | [IMPLEMENTATION-PLAN.ar.md](docs/IMPLEMENTATION-PLAN.ar.md) |

API contract (all request and response types): [`server/src/types/api.ts`](server/src/types/api.ts)

## Quick start

Start the API:

```bash
cd server
npm install
cp .env.example .env   # AI runs in free mock mode until you add AI_API_KEY
npm run seed           # demo@kanbot.dev / password123
npm run dev            # → http://localhost:4000/api/health
```

Then the app, in a second terminal:

```bash
cd client
npm install
npm run dev            # → http://localhost:5173
```

To run the app without the API, set `VITE_DEMO_MODE=true` in `client/.env.local`. The [client README](client/README.md) covers the architecture, design decisions and tests.

## Design

- `design/wireframes/*.png`: 12 greyscale wireframes (flow + 11 screens). They show content and layout only.
- `design/logo/`: icon and logo (SVG + PNG, light and dark).
- `design/kanbot.figcraft` (source) and `design/kanbot.fig` (experimental Figma export).
