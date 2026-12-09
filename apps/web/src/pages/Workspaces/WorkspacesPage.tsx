import { useCallback, useEffect, useState } from 'react'
import { Building2, FolderKanban } from 'lucide-react'

import { WorkspaceCard } from '../../features/workspaces/components/WorkspaceCard'
import { getWorkspaces } from '../../features/workspaces/services/workspaces.service'
import type { WorkspaceListItem } from '../../features/workspaces/types/workspace.types'

import styles from './workspaces-page.module.css'

export function WorkspacesPage() {
    const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)

    const loadWorkspaces = useCallback(async () => {
        try {
            setIsLoading(true)
            setError(null)
            const response = await getWorkspaces()
            setWorkspaces(response.workspaces)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to load workspaces. Please try again.',
            )
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        void loadWorkspaces()
    }, [loadWorkspaces, reloadKey])

    return (
        <main className={styles.page}>
            <header className={styles.header}>
                <div>
                    <span className={styles.eyebrow}>YOUR TEAM SPACES</span>
                    <h1>Workspaces</h1>
                    <p>All the workspaces you can access in one place.</p>
                </div>
            </header>

            {isLoading ? (
                <div className={styles.state} role="status">
                    Loading your workspaces...
                </div>
            ) : error ? (
                <div className={styles.error} role="alert">
                    <p>{error}</p>
                    <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                        Try again
                    </button>
                </div>
            ) : workspaces.length === 0 ? (
                <section className={styles.empty}>
                    <div className={styles.emptyIcon}>
                        <Building2 size={23} />
                    </div>
                    <h2>No workspaces yet</h2>
                    <p>Workspaces you create or join will appear here.</p>
                </section>
            ) : (
                <section className={styles.grid} aria-label="Your workspaces">
                    {workspaces.map((workspace) => (
                        <WorkspaceCard key={workspace.id} workspace={workspace} />
                    ))}
                </section>
            )}

            {!isLoading && !error && workspaces.length > 0 && (
                <div className={styles.listNote}>
                    <FolderKanban size={16} />
                    <span>{workspaces.length} {workspaces.length === 1 ? 'workspace' : 'workspaces'}</span>
                </div>
            )}
        </main>
    )
}
