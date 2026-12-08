import { useEffect, useState } from 'react'
import { getWorkspaces } from '../../features/workspaces/services/workspaces.service'
import type { WorkspaceListItem } from '../../features/workspaces/types/workspace.types'

import { WorkspaceCard } from '../../features/workspaces/components/WorkspaceCard'

import styles from './workspaces-page.module.css'

export function WorkspacesPage() {
    const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let active = true

        getWorkspaces()
            .then(({ workspaces }) => {
                if (active) {
                    setWorkspaces(workspaces)
                }
            })
            .catch((error: unknown) => {
                if (active) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : 'Something went wrong.',
                    )
                }
            })
            .finally(() => {
                if (active) {
                    setIsLoading(false)
                }
            })

        return () => {
            active = false
        }
    }, [])

    return (
        <main className={styles.page}>
            <div className={styles.header}>
                <div>
                    <h1>Workspaces</h1>
                    <p>Manage your workspaces and teams.</p>
                </div>
            </div>

            {isLoading && (
                <div className={styles.state}>
                    Loading workspaces...
                </div>
            )}

            {!isLoading && error && (
                <div className={styles.error}>
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                    >
                        Try again
                    </button>
                </div>
            )}

            {!isLoading && !error && workspaces.length === 0 && (
                <div className={styles.empty}>
                    <h2>No workspaces yet</h2>
                    <p>
                        You don't belong to any workspaces yet.
                        Create one to get started.
                    </p>
                </div>
            )}

            {!isLoading && !error && workspaces.length > 0 && (
                <div className={styles.grid}>
                    {workspaces.map((workspace) => (
                        <WorkspaceCard
                            key={workspace.id}
                            workspace={workspace}
                        />
                    ))}
                </div>
            )}
        </main>
    )
}
