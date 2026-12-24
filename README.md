# TeamFlow

TeamFlow is a workspace and project management app for small teams. The repository is a pnpm monorepo with a NestJS API and a React + TypeScript web app.

## What’s in the repo

- `apps/api` — NestJS REST API, Prisma ORM, PostgreSQL, authentication, workspaces, invitations, labels, projects, tasks, and team workload.
- `apps/web` — React + Vite frontend.
- `e2e` — Playwright end-to-end tests.
- `compose.yaml` — local PostgreSQL service.
- `PROJECT.md` — product requirements and implementation direction.

## Requirements

- Node.js 24 (the version used in CI)
- pnpm `^11.17.0`
- Docker, for the local PostgreSQL database

## Getting started

Install dependencies:

```bash
pnpm install
```

Start PostgreSQL:

```bash
docker compose up -d postgres
```

Create the API environment file and set SMTP credentials. The example targets a Mailtrap sandbox for development; sandbox messages are captured in Mailtrap rather than delivered to real inboxes.

```bash
cp apps/api/.env.example apps/api/.env
```

Add `DATABASE_URL` to `apps/api/.env`; the example file does not include it:

```text
postgresql://teamflow:teamflow_local@127.0.0.1:5434/teamflow?schema=public
```

Generate the Prisma client and apply database migrations:

```bash
pnpm --filter api exec prisma generate
pnpm --filter api db:migrate
```

Optionally add the local demo users described in the [API README](apps/api/README.md#local-demo-users):

```bash
pnpm --filter api db:seed
```

Start the API and web app in watch mode:

```bash
pnpm dev
```

The web app is available at [http://localhost:5173](http://localhost:5173). The API listens on port `3000` and is proxied by Vite under `/api`. Open the API docs through the same origin at [http://localhost:5173/api/docs](http://localhost:5173/api/docs) so browser session cookies are included.

## Useful commands

```bash
# Build all packages
pnpm build

# Lint all packages
pnpm lint

# Type-check all packages
pnpm type-check

# Format the repository, or only check formatting
pnpm format
pnpm format:check

# Run API unit tests
pnpm --filter api test

# Run web unit tests
pnpm --filter web test

# Run API integration tests
pnpm --filter api test:e2e

# Run browser end-to-end tests
pnpm test:e2e

# Open the Playwright report
pnpm test:e2e:report
```

Husky runs `pnpm lint` and `pnpm type-check` before each commit, and the API and
web unit tests before each push.

## E2E database

Create the local test database once if it does not exist:

```bash
docker exec teamflow-postgres createdb -U teamflow teamflow_test
cp apps/api/.env.e2e.example apps/api/.env.e2e
```

The example points to `teamflow_test` on port `5434`. Adjust the connection
settings in `.env.e2e` if your local PostgreSQL differs. E2E also accepts
`E2E_DATABASE_URL` from the environment, which takes precedence over the file.
Both API integration tests and Playwright apply migrations and seed demo users
in the test database before starting. They require a loopback PostgreSQL URL
whose database is named `teamflow_test`.

Playwright starts its own API and web servers on ports `3100` and `5187`.
Stop processes using those ports before running the suite. GitHub Actions uses
its own PostgreSQL service and the same test database name.

## Authentication and invitations

Sign-in uses an HTTP session cookie. Email activation links open `/activate?token=...`, where users confirm their email and set a password. Workspace owners and admins can invite teammates from a workspace page.

## Workspace labels

Workspace owners and admins manage labels on the workspace page. Each label has a
name, a color, and a category: `TYPE`, `AREA`, or `DISCIPLINE`. Labels can be
assigned to tasks on the Task board. A task can have several labels, but only one
from the `TYPE` category.

## More documentation

- [Product requirements](PROJECT.md)
- [Agent instructions](AGENTS.md)
- [API README](apps/api/README.md)
- [Web README](apps/web/README.md)
