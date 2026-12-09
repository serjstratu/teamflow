import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, UserRound, Users } from 'lucide-react'

import { useAuth } from '../../features/auth/hooks/useAuth'
import { getWorkspace } from '../../features/workspaces/services/workspaces.service'
import type { Workspace } from '../../features/workspaces/types/workspace.types'

import styles from './workspaces-page.module.css'

export function WorkspacePage() {
    const { id } = useParams()
    const { user } = useAuth()
    const [workspace, setWorkspace] = useState<Workspace | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let isActive = true

        async function loadWorkspace() {
            if (!id) {
                setError('Workspace ID is missing.')
                setIsLoading(false)
                return
            }

            try {
                setIsLoading(true)
                setError(null)
                const response = await getWorkspace(id)

                if (isActive) setWorkspace(response.workspace)
            } catch (err) {
                if (isActive) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Unable to load workspace.',
                    )
                }
            } finally {
                if (isActive) setIsLoading(false)
            }
        }

        void loadWorkspace()

        return () => {
            isActive = false
        }
    }, [id])

    if (isLoading) {
        return <div className={styles.state} role="status">Loading workspace...</div>
    }

    if (error || !workspace) {
        return (
            <div className={styles.state}>
                <p>{error ?? 'Workspace not found.'}</p>
                <Link to="/workspaces" className={styles.backLink}>
                    <ArrowLeft size={16} />
                    Back to workspaces
                </Link>
            </div>
        )
    }

    const currentMembership = workspace.members.find(
        (member) => member.user.id === user?.id,
    )
    const createdAt = new Intl.DateTimeFormat('en', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(workspace.createdAt))

    return (
        <main className={styles.page}>
            <Link to="/workspaces" className={styles.backLink}>
                <ArrowLeft size={16} />
                Back to workspaces
            </Link>

            <header className={styles.header}>
                <div>
                    <span className={styles.eyebrow}>WORKSPACE</span>
                    <h1>{workspace.name}</h1>
                    <p>Manage your workspace and team.</p>
                </div>
            </header>

            <section className={styles.stats} aria-label="Workspace details">
                <article className={styles.statCard}>
                    <div className={styles.statIcon}><UserRound size={20} /></div>
                    <div><span>Owner</span><strong>{workspace.owner.firstName} {workspace.owner.lastName}</strong></div>
                </article>
                <article className={styles.statCard}>
                    <div className={styles.statIcon}><Users size={20} /></div>
                    <div><span>Members</span><strong>{workspace.members.length}</strong></div>
                </article>
                <article className={styles.statCard}>
                    <div className={styles.statIcon}><CalendarDays size={20} /></div>
                    <div><span>Created</span><strong>{createdAt}</strong></div>
                </article>
                <article className={styles.statCard}>
                    <div className={styles.statIcon}><UserRound size={20} /></div>
                    <div><span>Your role</span><strong>{currentMembership?.role ?? 'Unknown'}</strong></div>
                </article>
            </section>
        </main>
    )
}
