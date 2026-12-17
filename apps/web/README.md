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
| `/tasks` | Task page placeholder | Signed in |
| `/projects` | Browse and manage workspace projects | Signed in |
| `/team` | Team page | Signed in |
| `/workspaces` | List accessible workspaces | Signed in |
| `/workspaces/:id` | View one workspace, its active members, and invite members | Signed in |
| `/settings` | Settings page | Signed in |

Signed-in routes are wrapped by `ProtectedRoute` and share `DashboardLayout`.
The workspace list lives in `src/pages/workspaces`; a single workspace page
lives in `src/pages/workspace`. Shared domain types, API calls, and components
belong in `src/features`.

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
pnpm --filter web exec vitest run src/pages/workspaces/workspaces-page.test.tsx
```

The Playwright browser suite is configured at the repository root and is run
with `pnpm test:e2e`.
