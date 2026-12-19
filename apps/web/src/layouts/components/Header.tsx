import { LayoutDashboard, CheckSquare, FolderKanban, Layers, Users, Settings, ChevronLeft, ChevronRight } from 'lucide-react'
import { NavLink } from 'react-router-dom'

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
    label: 'workspaces',
    path: '/workspaces',
    icon: Layers,
  },
  {
    label: 'Settings',
    path: '/settings',
    icon: Settings,
  },
]

export function Header({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const toggleLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar'

  return (
    <header className="dashboard-header">
      <div className="sidebar-heading">
        {!collapsed && <h2>TeamFlow</h2>}
        <button type="button" className="sidebar-toggle" onClick={onToggle} aria-label={toggleLabel} title={toggleLabel} aria-expanded={!collapsed}>
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      <nav aria-label="Main navigation">
        {navigation.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              aria-label={item.label}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              <Icon size={18} strokeWidth={1.8} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>
    </header>
  )
}
