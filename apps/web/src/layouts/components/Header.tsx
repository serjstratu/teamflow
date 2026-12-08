import { NavLink } from 'react-router-dom'
import {
    LayoutDashboard,
    CheckSquare,
    FolderKanban,
    Layers,
    Users,
    Settings,
} from 'lucide-react'
import './Header.css'

const navigation = [
    {
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
    },
    {
        label: 'Tasks',
        path: '/tasks',
        icon: CheckSquare,
    },
    {
        label: 'Projects',
        path: '/projects',
        icon: FolderKanban,
    },
    {
        label: 'Team',
        path: '/team',
        icon: Users,
    },
    {
        label: 'Workspaces',
        path: '/workspaces',
        icon: Layers,
    },
    {
        label: 'Settings',
        path: '/settings',
        icon: Settings,
    },
]

export function Header() {
    return (
        <header className="dashboard-header">
            <h2>TeamFlow</h2>

            <nav>
                {navigation.map((item) => {
                    const Icon = item.icon

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                isActive ? 'nav-link active' : 'nav-link'
                            }
                        >
                            <Icon size={18} strokeWidth={1.8} />
                            <span>{item.label}</span>
                        </NavLink>
                    )
                })}
            </nav>
        </header>
    )
}
