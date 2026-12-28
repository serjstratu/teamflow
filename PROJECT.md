# TeamFlow — Business & Architecture Specification

**Version:** 0.3  
**Product:** SaaS for Small Companies

## 1. Product vision

TeamFlow is a lightweight SaaS platform for small companies (5–50 employees).

It provides:

- Company and employee management.
- Project organization.
- Task assignment and tracking.
- Team collaboration.
- Visibility into project progress and employee workload.

Product principles:

- Simplicity over complexity.
- Self-service company onboarding.
- Secure multi-tenant architecture.
- Clear ownership and responsibility.
- No unnecessary enterprise features.

## 2. Business model

- One company = one Workspace.
- A user can belong to multiple Workspaces.
- Workspace is the customer and future billing boundary.
- SaaS subscription with plans based on active seats.
- Free, Starter and Business plans are proposed, subject to validation.
- Billing is deferred; architecture should support future subscriptions.

## 3. Account and onboarding model

1. User registers with email and password.
2. User creates a Workspace.
3. Creator becomes Workspace OWNER.
4. Owner invites employees.
5. Employees activate their accounts.
6. Company creates projects and assigns tasks.

Existing accounts can be invited without creating duplicate users.

Platform administrators are separate from customer Workspace administrators.

## 4. Access model

### Workspace roles

- OWNER — full Workspace ownership and subscription management.
- ADMIN — employee and project administration.
- MEMBER — normal workspace participation.

### Project visibility

`WORKSPACE`

- Visible to all active Workspace members.
- ProjectMember records are not required for access.

`RESTRICTED`

- Visible only to explicitly assigned ProjectMembers.
- Workspace roles do not automatically grant content access.

Project creators must have access to their projects.

Project membership must be validated against Workspace membership.

## 5. Domain model

The current Prisma schema contains `User`, `UserAvatar`, `EmailVerificationToken`,
`Workspace`, `WorkspaceMember`, `Project`, `ProjectMember`, and `Task`.

Current project fields include `visibility`, `status`, and `createdById`.
Current task fields include `title`, `description`, `status`, `priority`,
`createdById`, `dueDate`, and `deletedAt`. Tasks support multiple assignees and
an optional main assignee. Due dates are calendar dates without a time of day.
The deletion actor remains deferred.

Proposed future entities include `Subscription`, `Plan`, `TaskComment`,
`TaskActivity`, `TaskSubtask`, and `Notification`. Workspace `slug`, logo,
timezone, and lifecycle status remain future candidates, not current schema
fields.

## 6. Multi-tenancy

Initial architecture: shared PostgreSQL database and shared schema.

All customer-owned data must be associated with a Workspace directly or through its parent resource.

Authorization must be enforced by the backend.

Never trust client-provided workspaceId or projectId as proof of access.

All project and task queries must enforce tenant boundaries and project visibility.

## 7. Backend architecture

NestJS modular monolith:

- Auth
- Users
- PlatformAdmin
- Workspaces
- WorkspaceMembers
- Invitations
- Projects
- ProjectMembers
- Tasks
- Dashboard

The current backend is a NestJS modular monolith with Prisma and PostgreSQL.
Feature modules currently include Auth, Users, Workspaces, Projects, Tasks,
Email, and Prisma. Keep authorization in backend services and guards, and keep
service behavior covered by focused tests.

All customer data access must validate the active user's Workspace membership.
Project and Task operations must also validate project visibility and keep every
query scoped to the supplied Workspace and parent resource.

## 8. Frontend architecture

Main navigation:

- Dashboard
- My Tasks
- Projects
- Team
- Workspace Settings

The frontend is React + TypeScript + Vite, with React Router and feature-level
API services. Users may belong to multiple Workspaces; the workspace list is
the entry point for opening an individual Workspace.

Page ownership follows the route's scope:

- `apps/web/src/pages/workspaces` — list and selection of Workspaces.
- `apps/web/src/pages/workspace` — one Workspace, its members, details, and
  invitation UI.
- `apps/web/src/features` — domain types, reusable feature components, and API
  services used by pages.

Project pages:

- Overview
- Board
- Members
- Settings

Restricted projects display a lock indicator.

## 9. Current implementation

Implemented in the repository:

- Session-based sign-in, current-user lookup, sign-out, email verification, and
  password setup for account activation.
- Profile pictures. Users upload or remove their own picture in Settings; the
  web app crops it to a square of at most 512 px. The API accepts JPG, PNG, and
  WebP up to 2 MB and stores the image in PostgreSQL (`UserAvatar`). A picture
  is visible only to its owner and to people who share an active Workspace.
- Workspace creation, listing, detail view, active member list, and email
  invitations. Workspace owners and admins can invite members.
- Project creation, listing, detail lookup, update, and project-member service
  operations in the API. Projects support `WORKSPACE` and `RESTRICTED`
  visibility and lifecycle statuses.
- Task create, list, read, update, and soft-delete operations in the API. Every
  operation checks active Workspace membership and project access.
- `POST /api/users` for platform administrators. The API input does not accept
  a role, so callers cannot promote themselves through that endpoint.
- Local demo-user seed data for development only.

The web app has account activation, sign-in, Workspace list/detail and member
views, a basic Projects page, and a project Task board at `/tasks`. The board
supports creating, editing, filtering, and deleting tasks. The board shows
assignees and lets users select a main assignee. Task details open from the board
and support editing the title, description, status, priority, assignees, labels,
and due date. A task can have several workspace labels but only one `TYPE` label.

## 10. Implementation roadmap

1. Extend the Task board with further confirmed task features.
2. Improve Workspace member and project-member management flows.
3. Expand dashboard data and project progress views.
4. Add comments and activity as product scope is
   confirmed.
5. Prepare deployment and production security configuration.

Billing, subscriptions and advanced features remain deferred.

## 11. Development principles

- Keep the modular monolith.
- No microservices.
- No speculative abstractions.
- Implement in small increments.
- Add authorization tests for both allowed and denied access.
- Update this specification when business decisions change.

**Current priority:** Deliver the Task experience incrementally while
maintaining Workspace isolation and Hybrid Project Access.
