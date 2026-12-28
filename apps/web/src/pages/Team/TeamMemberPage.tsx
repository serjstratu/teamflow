import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    Circle,
    Clock3,
    ListTodo,
    RefreshCw,
} from 'lucide-react'

import { getWorkspaceTeamMember } from '@/features/team/services/team.service.ts'
import type { TeamMember, TeamTask } from '@/features/team/types/team.types.ts'
import { Avatar, Badge, Loader } from '@/shared/components'
import styles from './team-member-page.module.css'
import { avatarUrl } from "@/utils/avatar-url.ts";

const statusLabels = {
    TODO: 'To do',
    IN_PROGRESS: 'In progress',
    DONE: 'Done',
} as const

const statusVariants = {
    TODO: 'default',
    IN_PROGRESS: 'info',
    DONE: 'success',
} as const

const priorityLabels = {
    URGENT: 'Urgent',
    IMPORTANT: 'Important',
    NOT_URGENT: 'Not urgent',
} as const

const priorityVariants = {
    URGENT: 'danger',
    IMPORTANT: 'warning',
    NOT_URGENT: 'default',
} as const

function formatDate(value: string | null): string {
    if (!value) return '—'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return '—'

    return new Intl.DateTimeFormat(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(date)
}

function getMemberName(member: TeamMember): string {
    return `${member.user.firstName} ${member.user.lastName}`.trim()
}

function TaskRow({ task }: { task: TeamTask }) {
    return (
        <tr>
            <td>
                <div className={styles.taskTitle}>
                    <span>{task.title}</span>

                    {task.isMain && (
                        <Badge variant="info" size="sm">
                            Main
                        </Badge>
                    )}
                </div>
                <span className={styles.projectName}>
                    {task.project.name}
                </span>
            </td>

            <td>
                <Badge
                    variant={statusVariants[task.status]}
                    size="sm"
                >
                    {statusLabels[task.status]}
                </Badge>
            </td>

            <td>
                <Badge
                    variant={priorityVariants[task.priority]}
                    size="sm"
                >
                    {priorityLabels[task.priority]}
                </Badge>
            </td>

            <td className={styles.dateCell}>
                <CalendarDays size={14} />
                {formatDate(task.dueDate)}
            </td>
        </tr>
    )
}

export function TeamMemberPage() {
    const { workspaceId, userId } = useParams<{
        workspaceId: string
        userId: string
    }>()

    const [member, setMember] = useState<TeamMember | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [isNotFound, setIsNotFound] = useState(false)
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        let isActive = true

        async function loadMember() {
            if (!workspaceId || !userId) {
                setError('Workspace or member was not specified.')
                setIsLoading(false)
                return
            }

            setIsLoading(true)
            setError(null)
            setIsNotFound(false)
            setMember(null)

            try {
                const response = await getWorkspaceTeamMember(workspaceId, userId)

                if (!isActive) return

                if (!response) {
                    setIsNotFound(true)
                    return
                }

                setMember(response.member)
            } catch (err) {
                if (!isActive) return

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Failed to load team member.',
                )
            } finally {
                if (isActive) {
                    setIsLoading(false)
                }
            }
        }

        void loadMember()

        return () => {
            isActive = false
        }
    }, [workspaceId, userId, reloadKey])

    if (isLoading) {
        return (
            <div className={styles.stateCard}>
                <Loader label="Loading team member" />
            </div>
        )
    }

    if (error) {
        return (
            <div className={styles.stateCard}>
                <p>{error}</p>

                <button
                    type="button"
                    className={styles.retryButton}
                    onClick={() => setReloadKey((key) => key + 1)}
                >
                    <RefreshCw size={15} />
                    Try again
                </button>
            </div>
        )
    }

    if (isNotFound || !member) {
        return (
            <div className={styles.stateCard}>
                <p>Team member not found.</p>
                <Link to="/team" className={styles.backLink}>
                    <ArrowLeft size={16} />
                    Back to team
                </Link>
            </div>
        )
    }

    const { workload } = member

    return (
        <main className={styles.page}>
            <Link to="/team" className={styles.backLink}>
                <ArrowLeft size={16} />
                Back to team
            </Link>

            <section className={styles.profile}>
                <div className={styles.profileMain}>
                    <Avatar
                        firstName={member.user.firstName}
                        lastName={member.user.lastName}
                        src={avatarUrl(member.user.avatar)}
                        size="lg"
                    />

                    <div className={styles.memberInfo}>
                        <h1>{getMemberName(member)}</h1>
                        <p>@{member.user.username}</p>
                    </div>
                </div>

                <Badge
                    variant={
                        member.role === 'OWNER'
                            ? 'success'
                            : member.role === 'ADMIN'
                                ? 'info'
                                : 'default'
                    }
                >
                    {member.role}
                </Badge>
            </section>

            <section className={styles.workloadSection}>
                <div className={styles.sectionHeader}>
                    <div>
                        <h2>Workload overview</h2>
                        <p>Task distribution for this team member</p>
                    </div>

                    <span className={styles.currentWorkload}>
                        {workload.current} active
                    </span>
                </div>

                <div className={styles.statsGrid}>
                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>
                            <ListTodo size={18} />
                        </div>
                        <span className={styles.statValue}>
                            {workload.total}
                        </span>
                        <span className={styles.statLabel}>Total tasks</span>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>
                            <Circle size={18} />
                        </div>
                        <span className={styles.statValue}>
                            {workload.todo}
                        </span>
                        <span className={styles.statLabel}>To do</span>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>
                            <Clock3 size={18} />
                        </div>
                        <span className={styles.statValue}>
                            {workload.inProgress}
                        </span>
                        <span className={styles.statLabel}>In progress</span>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>
                            <CheckCircle2 size={18} />
                        </div>
                        <span className={styles.statValue}>
                            {workload.done}
                        </span>
                        <span className={styles.statLabel}>Done</span>
                    </div>
                </div>
            </section>

            <section className={styles.tasksSection}>
                <div className={styles.sectionHeader}>
                    <div>
                        <h2>Assigned tasks</h2>
                        <p>Tasks assigned to {member.user.firstName}</p>
                    </div>

                    <span className={styles.taskCount}>
                        {member.tasks.length} tasks
                    </span>
                </div>

                {member.tasks.length === 0 ? (
                    <div className={styles.emptyState}>
                        <ListTodo size={24} />
                        <p>No tasks assigned yet.</p>
                    </div>
                ) : (
                    <div className={styles.tableWrapper}>
                        <table className={styles.table}>
                            <thead>
                            <tr>
                                <th>Task</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th>Due date</th>
                            </tr>
                            </thead>

                            <tbody>
                            {member.tasks.map((task) => (
                                <TaskRow key={task.id} task={task} />
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    )
}
