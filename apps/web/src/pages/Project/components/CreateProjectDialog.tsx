import type { FormEvent } from 'react'

import type { CreateProjectInput, ProjectVisibility } from '../../../types'

import { Building2, LockKeyhole } from 'lucide-react'
import { useState } from 'react'

import { Dialog, Select } from '../../../shared/components'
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
  const [visibility, setVisibility] = useState<ProjectVisibility>('WORKSPACE')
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

    if (await onSubmit(input)) {
      form.reset()
      setVisibility('WORKSPACE')
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setVisibility('WORKSPACE')
        onOpenChange(next)
      }}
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
        <div className={styles.selectField}>
          <span>Visibility</span>
          <Select<ProjectVisibility> name="visibility" ariaLabel="Visibility" value={visibility} onChange={setVisibility} disabled={isCreating}
            options={[
              { value: 'WORKSPACE', label: 'Workspace — visible to all members', icon: Building2 },
              { value: 'RESTRICTED', label: 'Restricted — only assigned members', icon: LockKeyhole, color: 'var(--color-warning)' },
            ]} />
        </div>
        <button className={styles.createSubmit} type="submit" disabled={isCreating}>
          {isCreating ? 'Creating…' : 'Create project'}
        </button>
      </form>
    </Dialog>
  )
}
