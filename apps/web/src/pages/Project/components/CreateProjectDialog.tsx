import type { FormEvent } from 'react'

import type { CreateProjectInput, ProjectVisibility } from '../../../types'

import { Dialog } from '../../../shared/components'
import styles from '../projects-page.module.css'

interface CreateProjectDialogProps {
  open: boolean
  workspaceName?: string
  isCreating: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (input: CreateProjectInput) => Promise<boolean>
}

export function CreateProjectDialog({
  open,
  workspaceName,
  isCreating,
  onOpenChange,
  onSubmit,
}: CreateProjectDialogProps) {
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const description = String(formData.get('description')).trim()
    const input: CreateProjectInput = {
      name: String(formData.get('name')).trim(),
      ...(description ? { description } : {}),
      visibility: String(formData.get('visibility')) as ProjectVisibility,
    }

    if (await onSubmit(input)) form.reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Create a project"
      description={`Add a project to ${workspaceName ?? 'this workspace'}.`}
      size="medium"
    >
      <form className={styles.createForm} onSubmit={handleSubmit}>
        <label>
          Project name
          <input name="name" maxLength={100} placeholder="e.g. Website redesign" required disabled={isCreating} />
        </label>
        <label>
          Description <span>(optional)</span>
          <textarea name="description" maxLength={1000} rows={3} placeholder="What is this project about?" disabled={isCreating} />
        </label>
        <label>
          Visibility
          <select name="visibility" defaultValue="WORKSPACE" disabled={isCreating}>
            <option value="WORKSPACE">Workspace — visible to all members</option>
            <option value="RESTRICTED">Restricted — only assigned members</option>
          </select>
        </label>
        <button className={styles.createSubmit} type="submit" disabled={isCreating}>
          {isCreating ? 'Creating…' : 'Create project'}
        </button>
      </form>
    </Dialog>
  )
}
