import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { PublicRoute } from '../features/auth/components/PublicRoute'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { Dashboard } from '../pages/Dashboard/Dashboard.tsx'
import { LoginPage } from '../pages/Login/LoginPage.tsx'
import { ProjectsPage } from '../pages/ProjectsPage'
import { SettingsPage } from '../pages/SettingsPage'
import { TasksPage } from '../pages/TasksPage'
import { TeamPage } from '../pages/Team/TeamPage.tsx'
import { WorkspacesPage } from "../pages/Workspaces/WorkspacesPage.tsx";
import { WorkspacePage } from '../pages/Workspaces/WorkspacePage'

export const router = createBrowserRouter([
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