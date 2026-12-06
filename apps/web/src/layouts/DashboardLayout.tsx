import { Outlet } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import './DashboardLayout.css'

export function DashboardLayout() {
    return (
        <div className="dashboard-layout">
            <aside className="sidebar">
                <Header />
                <Footer />
            </aside>

            <main className="dashboard-content">
                <Outlet />
            </main>
        </div>
    )
}
