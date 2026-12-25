import type { WorkspaceListItem } from '@/features/workspaces/types/workspace.types.ts'

import type { FormEvent } from 'react'

import { Building2, Plus, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { WorkspaceCard } from '../../features/workspaces/components/WorkspaceCard'
import { createWorkspace, getWorkspaces } from '@/features/workspaces/services/workspaces.service.ts'
import { Dialog, Loader } from '@/shared/components'
import styles from './workspaces-page.module.css'

export function WorkspacesPage() {
  const navigate = useNavigate()
  const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  function handleCreateOpenChange(open: boolean) {
    setCreateOpen(open)
    if (!open) setCreateError(null)
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    if (!name) {
      setCreateError('Workspace name is required.')
      return
    }
    setIsCreating(true)
    setCreateError(null)
    try {
      const { workspace } = await createWorkspace(name)
      navigate(`/workspaces/${workspace.id}`)
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create workspace. Please try again.')
    } finally {
      setIsCreating(false)
    }
  }

  useEffect(() => {
    let active = true

    getWorkspaces()
      .then((response) => {
        if (active) setWorkspaces(response.workspaces)
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load workspaces. Please try again.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>TEAMFLOW / ORGANIZATION</span>
          <h1>Workspaces</h1>
          <p>One place for every team you work with.</p>
        </div>
        <button type="button" className={styles.createButton} onClick={() => setCreateOpen(true)}>
          <Plus size={17} /> Create workspace
        </button>
      </header>

      {!isLoading && !error && workspaces.length > 0 && (
        <section className={styles.overview} aria-label="Workspace overview">
          <article className={styles.overviewCard}>
            <span>Available to you</span>
            <strong>{workspaces.length}</strong>
            <small>{workspaces.length === 1 ? 'workspace' : 'workspaces'}</small>
          </article>
          <article className={styles.overviewCard}>
            <span>Owned by you</span>
            <strong>{workspaces.filter((workspace) => workspace.members[0]?.role === 'OWNER').length}</strong>
            <small>your teams</small>
          </article>
          <article className={styles.overviewCard}>
            <span>Across your teams</span>
            <strong>{workspaces.reduce((sum, workspace) => sum + workspace._count.members, 0)}</strong>
            <small>active memberships</small>
          </article>
        </section>
      )}

      <Dialog open={createOpen} onOpenChange={handleCreateOpenChange} title="Create a workspace" description="Set up a space for your company and team." size="small">
        <form className={styles.createForm} onSubmit={handleCreate}>
          <label htmlFor="workspace-name">Workspace name</label>
          <input id="workspace-name" name="name" maxLength={100} placeholder="e.g. Acme Studio" required autoFocus disabled={isCreating} />
          {createError && <p className={styles.createError} role="alert">{createError}</p>}
          <button type="submit" className={styles.createButton} disabled={isCreating}>
            {isCreating ? 'Creating…' : 'Create workspace'}
          </button>
        </form>
      </Dialog>

      {isLoading ? (
        <div className={styles.state}>
          <Loader label="Loading your workspaces" />
        </div>
      ) : error ? (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true)
              setError(null)
              setReloadKey((key) => key + 1)
            }}
          >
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
          {workspaces.map((workspace: WorkspaceListItem) => (
            <WorkspaceCard key={workspace.id} workspace={workspace} />
          ))}
        </section>
      )}

      {!isLoading && !error && workspaces.length > 0 && (
        <div className={styles.listNote}>
          <UsersRound size={16} />
          <span>Membership and project totals include active workspace records.</span>
        </div>
      )}
    </main>
  )
}
