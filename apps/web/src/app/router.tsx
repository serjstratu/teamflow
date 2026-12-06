import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { PublicRoute } from '../features/auth/components/PublicRoute'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { DashboardPage } from '../pages/Dashboard/DashboardPage.tsx'
import { LoginPage } from '../pages/Login/LoginPage.tsx'
import { ProjectsPage } from '../pages/ProjectsPage'
import { SettingsPage } from '../pages/SettingsPage'
import { TasksPage } from '../pages/TasksPage'
import { TeamPage } from '../pages/Team/TeamPage.tsx'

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
                        element: <DashboardPage />,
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