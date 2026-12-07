import {
    CheckCircle2,
    CircleDashed,
    ClipboardList,
    Users,
    ArrowUpRight,
    Clock3,
} from 'lucide-react'
import {
    dashboardStats,
    recentTasks,
} from './dashboard.data'

import './dashboard.css'

const statIcons = {
    total: ClipboardList,
    completed: CheckCircle2,
    'in-progress': CircleDashed,
    team: Users,
}

export function Dashboard() {
    return (
        <div className="dashboard-page">
            <section className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        WORKSPACE OVERVIEW
                    </span>
                    <h1>Dashboard</h1>
                    <p>
                        Welcome back! Here's what's happening
                        with your team.
                    </p>
                </div>
            </section>

            <section className="stats-grid">
                {dashboardStats.map((stat) => {
                    const Icon = statIcons[
                        stat.id as keyof typeof statIcons
                        ]

                    return (
                        <article className="stat-card" key={stat.id}>
                            <div className="stat-card-header">
                                <span>{stat.label}</span>
                                <div className="stat-icon">
                                    <Icon size={19} />
                                </div>
                            </div>

                            <strong>{stat.value}</strong>

                            <span className="stat-description">
                                {stat.description}
                            </span>
                        </article>
                    )
                })}
            </section>

            <section className="recent-tasks">
                <div className="section-heading">
                    <div>
                        <h2>Recent tasks</h2>
                        <p>Latest activity across your workspace</p>
                    </div>

                    <a href="/tasks">
                        View all
                        <ArrowUpRight size={16} />
                    </a>
                </div>

                <div className="task-list">
                    {recentTasks.map((task) => (
                        <article className="task-row" key={task.id}>
                            <div className="task-main">
                                <strong>{task.title}</strong>
                                <span>{task.project}</span>
                            </div>

                            <span
                                className={`task-priority priority-${task.priority}`}
                            >
                                {task.priority}
                            </span>

                            <span
                                className={`task-status status-${task.status
                                    .toLowerCase()
                                    .replace(' ', '-')}`}
                            >
                                {task.status}
                            </span>

                            <span className="task-assignee">
                                {task.assignee}
                            </span>
                        </article>
                    ))}
                </div>
            </section>

            <section className="dashboard-bottom">
                <div className="welcome-card">
                    <div className="welcome-card-icon">
                        <Clock3 size={22} />
                    </div>

                    <div>
                        <h3>Keep your team moving</h3>
                        <p>
                            Stay organized, track progress and
                            keep everyone on the same page.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    )
}

export default Dashboard
