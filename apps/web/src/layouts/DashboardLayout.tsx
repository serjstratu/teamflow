import { Outlet } from 'react-router-dom'
import { useState } from 'react'

import { Footer } from './components/Footer'
import { Header } from './components/Header'
import './DashboardLayout.css'

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('teamflow.sidebar.collapsed') === 'true'
    } catch {
      return false
    }
  })

  function toggleSidebar() {
    const next = !collapsed
    setCollapsed(next)
    try {
      localStorage.setItem('teamflow.sidebar.collapsed', String(next))
    } catch {
      return false
    }
  }

  return (
    <div className="dashboard-layout">
      <aside className={collapsed ? 'sidebar sidebar-collapsed' : 'sidebar'}>
        <Header collapsed={collapsed} onToggle={toggleSidebar} />
        <Footer collapsed={collapsed} />
      </aside>

      <main className="dashboard-content">
        <Outlet />
      </main>
    </div>
  )
}
