import { Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { deleteWorkspace, getWorkspaces } from '../../../workspaces/services/workspaces.service'
import type { WorkspaceListItem } from '../../../workspaces/types/workspace.types'
import { Dialog } from '../../../../shared/components'
import styles from './danger-zone-settings.module.css'

export function DangerZoneSettings() {
  const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selected, setSelected] = useState<WorkspaceListItem | null>(null)
  const [confirmation, setConfirmation] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getWorkspaces()
      .then(({ workspaces: items }) => {
        if (active) setWorkspaces(items.filter((item) => item.members.some((member) => member.role === 'OWNER')))
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load workspaces.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [reloadKey])

  function closeDialog() {
    if (deleting) return
    setSelected(null)
    setConfirmation('')
    setDeleteError('')
  }

  async function handleDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || confirmation !== selected.name || deleting) return

    setDeleting(true)
    setDeleteError('')
    try {
      await deleteWorkspace(selected.id)
      setWorkspaces((items) => items.filter((item) => item.id !== selected.id))
      setSelected(null)
      setConfirmation('')
      toast.success('Workspace deleted.')
    } catch (cause) {
      setDeleteError(cause instanceof Error ? cause.message : 'Unable to delete workspace.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className={styles.zone} aria-labelledby="danger-zone-title">
      <div>
        <h2 id="danger-zone-title">Danger zone</h2>
        <p>Manage permanent workspace deletions.</p>
      </div>
      {loading && <p role="status">Loading workspaces…</p>}
      {error && <div role="alert">{error} <button type="button" onClick={() => setReloadKey((key) => key + 1)}>Retry</button></div>}
      {!loading && !error && workspaces.length === 0 && <p>You don't own any workspaces.</p>}
      {!loading && !error && workspaces.map((workspace) => (
        <div className={styles.row} key={workspace.id}>
          <div>
            <strong>{workspace.name}</strong>
            <p>Delete this workspace and its associated data.</p>
          </div>
          <button type="button" className={styles.dangerButton} onClick={() => setSelected(workspace)}>
            <Trash2 size={16} /> Delete workspace
          </button>
        </div>
      ))}

      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) closeDialog() }}
        title="Delete workspace" description="This action may permanently remove the workspace, its projects and tasks." size="small">
        {selected && <form className={styles.form} onSubmit={handleDelete}>
          <label>
            Type <strong>{selected.name}</strong> to confirm
            <input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={deleting} autoComplete="off" />
          </label>
          {deleteError && <p className={styles.error} role="alert">{deleteError}</p>}
          <div className={styles.actions}>
            <button type="button" className={styles.cancelButton} onClick={closeDialog} disabled={deleting}>Cancel</button>
            <button type="submit" className={styles.dangerButton} disabled={deleting || confirmation !== selected.name}>
              {deleting ? 'Deleting…' : 'Delete workspace'}
            </button>
          </div>
        </form>}
      </Dialog>
    </section>
  )
}
