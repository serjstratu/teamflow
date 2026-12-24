import type { CreateWorkspaceLabelInput } from '@/features/workspaces/services/workspaces.service.ts'
import type { WorkspaceLabel } from '@/features/workspaces/types/workspace-label.types.ts'
import type { FormEvent } from 'react'

import { Layers, Tag, Wrench } from 'lucide-react'
import { useState } from 'react'

import { Dialog, Select, type SelectOption } from '@/shared/components'

import shared from '../../workspace-shared.module.css'
import styles from './label-dialog.module.css'

const categoryOptions: SelectOption<WorkspaceLabel['category']>[] = [
  { value: 'TYPE', label: 'Type', icon: Tag },
  { value: 'AREA', label: 'Area', icon: Layers },
  { value: 'DISCIPLINE', label: 'Discipline', icon: Wrench },
]

interface LabelDialogProps {
  label: WorkspaceLabel | null
  onClose: () => void
  onSave: (input: CreateWorkspaceLabelInput) => Promise<void>
}

export function LabelDialog({ label, onClose, onSave }: LabelDialogProps) {
  const [category, setCategory] = useState<WorkspaceLabel['category']>(label?.category ?? 'AREA')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()

    if (!name) {
      setError('Label name is required.')
      return
    }

    setBusy(true)
    setError('')

    try {
      await onSave({ name, color: String(form.get('color') ?? '#64748b'), category })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save label.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={label ? 'Edit label' : 'Create label'}
      description="Manage labels used to organize tasks in this workspace."
      size="medium"
    >
      <form className={styles.labelForm} onSubmit={handleSubmit}>
        <label>
          Name
          <input
            name="name"
            type="text"
            maxLength={50}
            defaultValue={label?.name ?? ''}
            required
            disabled={busy}
            autoFocus
            placeholder="e.g. Bug, Frontend, Feature"
          />
        </label>

        <div className={styles.labelSelect}>
          <span>Category</span>
          <Select
            ariaLabel="Category"
            value={category}
            onChange={setCategory}
            options={categoryOptions}
            disabled={busy || Boolean(label)}
          />
        </div>

        <label>
          Color
          <input
            name="color"
            type="color"
            defaultValue={label?.color ?? '#64748b'}
            disabled={busy}
          />
        </label>

        {error && (
          <p className={styles.labelError} role="alert">
            {error}
          </p>
        )}

        <button type="submit" className={shared.submitButton} disabled={busy}>
          {busy ? 'Saving…' : label ? 'Save changes' : 'Create label'}
        </button>
      </form>
    </Dialog>
  )
}
