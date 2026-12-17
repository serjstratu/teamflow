# TeamFlow API

The API is a NestJS modular monolith using Prisma 7 and PostgreSQL. It serves
session-authenticated endpoints for accounts, Workspaces, projects, and tasks.

## Run locally

Install dependencies from the repository root, then start PostgreSQL:

```bash
pnpm install
docker compose up -d postgres
```

Create `apps/api/.env` with the database and mail settings. The local database
created by `compose.yaml` uses:

```dotenv
DATABASE_URL=postgresql://teamflow:teamflow_local@127.0.0.1:5434/teamflow?schema=public
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your_username
SMTP_PASSWORD=your_password
SMTP_FROM=TeamFlow <hello@example.com>
APP_URL=http://localhost:5173
```

SMTP settings are required when the API starts because account activation and
Workspace invitations send email. Use a mail sandbox for local development.
Then apply migrations and start the API:

```bash
pnpm --filter api db:migrate
pnpm --filter api dev
```

The API listens on port `3000` by default. To run both API and web app, use
`pnpm dev` from the repository root. Swagger UI is available at
<http://localhost:3000/api/docs>, or through the Vite proxy at
<http://localhost:5173/api/docs>.

## Local demo users

The seed script inserts demo accounts only when `DATABASE_URL` points to a
loopback host. Run it from the API package:

```bash
pnpm --filter api exec node prisma/seed.mjs
```

Development credentials for the seeded platform admin are username `serj` and
password `123456`. These credentials are for a local database only; do not use
them in a shared or production environment. The seed creates users, not demo
Workspaces.

## API overview

Authenticated endpoints use the session cookie established by login. Public
activation endpoints do not require a session.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Sign in with username and password |
| `GET` | `/api/auth/me` | Get the current session user |
| `POST` | `/api/auth/logout` | End the current session |
| `POST` | `/api/auth/verify-email` | Verify an activation token |
| `POST` | `/api/auth/set-password` | Set a password after verification |
| `POST` | `/api/users` | Create a user; platform `ADMIN` only |
| `GET` | `/api/workspaces` | List the current user's active Workspaces |
| `POST` | `/api/workspaces` | Create a Workspace; creator becomes `OWNER` |
| `GET` | `/api/workspaces/:id` | Get a Workspace and its active members |
| `POST` | `/api/workspaces/:id/invitations` | Invite a member; Workspace `OWNER` or `ADMIN` |
| `POST` | `/api/workspaces/:id/projects` | Create a project |
| `GET` | `/api/workspaces/:id/projects` | List accessible projects |
| `GET` | `/api/workspaces/:id/projects/:projectId` | Get an accessible project |
| `PATCH` | `/api/workspaces/:id/projects/:projectId` | Update a project |
| `GET` | `/workspaces/:id/projects/:projectId/tasks` | List project tasks |
| `POST` | `/workspaces/:id/projects/:projectId/tasks` | Create a task |
| `GET` | `/workspaces/:id/projects/:projectId/tasks/:taskId` | Get a task |
| `PATCH` | `/workspaces/:id/projects/:projectId/tasks/:taskId` | Update a task |
| `DELETE` | `/workspaces/:id/projects/:projectId/tasks/:taskId` | Soft-delete a task |

`TasksController` currently declares routes without the `/api` prefix. The Vite
development proxy forwards `/api`; when connecting a browser client to task
routes, align the route prefix or proxy configuration first.

Project visibility is `WORKSPACE` or `RESTRICTED`. Workspace access and project
visibility are checked in the backend; restricted projects require explicit
project membership. Task operations also verify active Workspace membership,
project access, and that the task belongs to the requested project. Deletes set
`deletedAt` rather than removing the record.

## Database and generated client

Prisma schema and migrations are under `prisma/`. The generated client is
written to `src/generated/prisma` and is ignored by Git; run the generation
command after dependency installation or schema changes if needed:

```bash
pnpm --filter api exec prisma generate
```

Useful database commands:

```bash
pnpm --filter api db:migrate
pnpm --filter api db:seed
```

`db:seed` is configured by the Prisma seed settings; for the explicit local
demo-user seed, use the command in the [Local demo users](#local-demo-users)
section.

## Development commands

```bash
pnpm --filter api dev
pnpm --filter api build
pnpm --filter api lint
pnpm --filter api type-check
pnpm --filter api test
pnpm --filter api test:e2e
pnpm --filter api test:cov
```

The API unit tests use Vitest. `test:e2e` runs the API's configured integration
suite; the browser Playwright suite is run from the repository root with
`pnpm test:e2e`.
