import { createBrowserRouter, Navigate } from 'react-router-dom'

import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { PublicRoute } from '../features/auth/components/PublicRoute'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { ProjectsPage } from '../pages/Project/ProjectsPage.tsx'
import { SettingsPage } from '../pages/Settings/settings-page.tsx'
import { TasksPage } from '../pages/Task/TasksPage.tsx'
import { TeamPage } from '../pages/Team/TeamPage.tsx'
import { WorkspacePage } from '../pages/workspace/workspace-page.tsx'
import { WorkspacesPage } from '../pages/workspaces/workspaces-page.tsx'
import { Activate, LoginPage, Dashboard } from '../pages'
import {TeamMemberPage} from "../pages/Team/TeamMemberPage.tsx";

export const router = createBrowserRouter([
  {
    path: '/activate',
    element: <Activate />,
  },
  {
    element: <PublicRoute />,
    children: [
      {
        path: '/login',
        element: <LoginPage />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <DashboardLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: 'dashboard',
            element: <Dashboard />,
          },
          {
            path: 'tasks',
            element: <TasksPage />,
          },
          {
            path: 'projects',
            element: <ProjectsPage />,
          },
          {
            path: 'team',
            element: <TeamPage />,
          },
          {
            path: 'team/:workspaceId/members/:userId',
            element: <TeamMemberPage />,
          },
          {
            path: 'workspaces',
            element: <WorkspacesPage />,
          },
          {
            path: 'workspaces/:id',
            element: <WorkspacePage />,
          },
          {
            path: 'settings',
            element: <SettingsPage />,
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
])
