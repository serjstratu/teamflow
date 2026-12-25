import type { Workspace } from '@/features/workspaces/types/workspace.types.ts'

import { ArrowLeft, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { useAuth } from '@/features/auth/hooks/useAuth.ts'
import { getWorkspace } from '@/features/workspaces/services/workspaces.service.ts'

import { InviteDialog, WorkspaceLabels, WorkspaceMembers, WorkspaceStats } from './components'
import { useWorkspaceLabels } from './hooks/use-workspace-labels.ts'
import styles from './workspace-page.module.css'
import shared from './workspace-shared.module.css'

export function WorkspacePage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const {
    labels,
    loading: labelsLoading,
    error: labelsError,
    reload: reloadLabels,
    saveLabel,
    deleteLabel,
  } = useWorkspaceLabels(id)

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
          setError(err instanceof Error ? err.message : 'Unable to load workspace.')
        }
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    void loadWorkspace()

    return () => {
      isActive = false
    }
  }, [id, reloadKey])

  if (isLoading) {
    return (
      <div className={styles.state} role="status" data-testid="workspace-loading">
        Loading workspace...
      </div>
    )
  }

  if (error || !workspace) {
    return (
      <div className={styles.state} data-testid="workspace-error">
        <p>{error ?? 'Workspace not found.'}</p>
        <Link to="/workspaces" className={styles.backLink}>
          <ArrowLeft size={16} />
          Back to workspaces
        </Link>
      </div>
    )
  }

  const role = workspace.members.find((member) => member.user.id === user?.id)?.role
  const canManage = role === 'OWNER' || role === 'ADMIN'

  return (
    <main className={styles.page} data-testid="workspace-page">
      <Link to="/workspaces" className={styles.backLink}>
        <ArrowLeft size={16} />
        Back to workspaces
      </Link>

      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>WORKSPACE</span>
          <h1 data-testid="workspace-title">{workspace.name}</h1>
          <p>Manage your workspace and team.</p>
        </div>
        {canManage && (
          <button
            type="button"
            className={shared.primaryButton}
            data-testid="workspace-invite-button"
            onClick={() => setInviteOpen(true)}
          >
            <UserPlus size={17} />
            Invite user
          </button>
        )}
      </header>

      <InviteDialog
        workspaceId={workspace.id}
        workspaceName={workspace.name}
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onInvited={() => setReloadKey((key) => key + 1)}
      />

      <WorkspaceStats workspace={workspace} role={role} />

      <WorkspaceLabels
        labels={labels}
        loading={labelsLoading}
        error={labelsError}
        onRetry={reloadLabels}
        canManage={canManage}
        onSave={saveLabel}
        onDelete={deleteLabel}
      />

      <WorkspaceMembers members={workspace.members} />
    </main>
  )
}
