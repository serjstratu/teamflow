# TeamFlow Web

The TeamFlow browser app is built with React, TypeScript, Vite, and React
Router. It uses the API through same-origin `/api` requests during development.

## Run locally

From the repository root, start both applications:

```bash
pnpm dev
```

The web app runs at <http://localhost:5173>. Vite proxies `/api` to
`http://localhost:3000` by default. To use another API origin, set
`VITE_API_PROXY_TARGET` before starting Vite.

Install dependencies from the repository root with `pnpm install`. The API and
PostgreSQL must also be running; see the [API README](../api/README.md) and the
[root README](../../README.md).

## Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/login` | Sign in | Public |
| `/activate?token=...` | Verify email and set an account password | Public |
| `/dashboard` | Dashboard | Signed in |
| `/tasks` | Task board: create, edit, filter, label, assign, and delete tasks | Signed in |
| `/projects` | Browse and manage workspace projects | Signed in |
| `/team` | Team members and their workload | Signed in |
| `/team/:workspaceId/members/:userId` | One team member and their tasks | Signed in |
| `/workspaces` | List accessible workspaces | Signed in |
| `/workspaces/:id` | View one workspace, invite members, and manage labels | Signed in |
| `/settings` | Profile, password, and workspace deletion | Signed in |

Signed-in routes are wrapped by `ProtectedRoute` and share `DashboardLayout`.
The workspace list lives in `src/pages/workspaces`; a single workspace page
lives in `src/pages/workspace`. Domain types, API calls, and
domain components belong in `src/features`; generic UI components such as
`Dialog`, `Select`, and `Loader` belong in `src/shared/components`. Import from
`src` with the `@/` alias.

## Task board

The board lives in `src/pages/Task`:

- `TasksPage.tsx` loads data, keeps page state, and saves changes.
- `components/` contains the toolbar, board, column, card, labels, assignees,
  details, and create/edit dialog. Each has its own CSS module and test file.
- `tasks-page.module.css` styles the page itself; `task-shared.module.css` holds the
  buttons and form actions used by the page and its dialogs.
- `constants/` and `utils/` hold status and priority options and formatting helpers.
- `test/task.fixtures.ts` contains shared test data.

Users can assign several workspace labels to a task but only one `TYPE` label;
choosing another `TYPE` label replaces the previous one. Workspace owners and
admins manage the available labels on `/workspaces/:id`.

## Workspace page

The single workspace page in `src/pages/workspace` follows the same structure:
`workspace-page.tsx` loads the workspace, `hooks/use-workspace-labels.ts` loads and
changes its labels, and `components/` contains the stats, labels, members, and the
invite and label dialogs. `workspace-shared.module.css` holds the panel and button
styles used by several of them.

## Authentication and API calls

Authentication uses a server session. Requests that need the session cookie set
`credentials: 'include'`. Authenticated API calls are implemented in
`src/features/*/services`; keep request and error handling there instead of
embedding fetch logic in page components.

Account activation calls `POST /api/auth/verify-email` and
`POST /api/auth/set-password`. Workspace invitation is available to Workspace
owners and admins from `/workspaces/:id`.

## Styles

Global design tokens are defined in `src/styles/variables.css`. Prefer these
CSS variables for colors, spacing, borders, and radii instead of introducing
inline color literals. Page-specific styles use CSS modules where available.

## Commands

Run from the repository root:

```bash
pnpm --filter web dev
pnpm --filter web build
pnpm --filter web lint
pnpm --filter web type-check
pnpm --filter web test
pnpm --filter web test:watch
pnpm --filter web test:coverage
```

Tests use Vitest, jsdom, and React Testing Library. For a single test file:

```bash
pnpm --filter web exec vitest run src/pages/Task/TasksPage.test.tsx
```

The Playwright browser suite is configured at the repository root and is run
with `pnpm test:e2e`.
