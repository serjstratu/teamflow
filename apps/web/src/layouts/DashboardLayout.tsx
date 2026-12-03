import { NavLink, Outlet } from 'react-router-dom'

const navigation = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Tasks', path: '/tasks' },
    { label: 'Projects', path: '/projects' },
    { label: 'Team', path: '/team' },
    { label: 'Settings', path: '/settings' },
]

export function DashboardLayout() {
    return (
        <div className="dashboard-layout">
            <aside className="sidebar">
                <h2>TeamFlow</h2>

                <nav>
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                isActive ? 'nav-link active' : 'nav-link'
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>
            </aside>

            <main className="dashboard-content">
                <Outlet />
            </main>
        </div>
    )
}