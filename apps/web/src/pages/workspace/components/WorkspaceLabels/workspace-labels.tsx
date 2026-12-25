import type { CreateWorkspaceLabelInput } from '@/features/workspaces/services/workspaces.service.ts'
import type { WorkspaceLabel } from '@/features/workspaces/types/workspace-label.types.ts'

import { Pencil, Plus, RotateCw, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { LabelDialog } from '@/pages/workspace/components'

import shared from '../../workspace-shared.module.css'
import styles from './workspace-labels.module.css'

interface WorkspaceLabelsProps {
  labels: WorkspaceLabel[]
  loading: boolean
  error: string
  onRetry: () => void
  canManage: boolean
  onSave: (input: CreateWorkspaceLabelInput, labelId?: string) => Promise<void>
  onDelete: (labelId: string) => Promise<void>
}

export function WorkspaceLabels({
  labels,
  loading,
  error,
  onRetry,
  canManage,
  onSave,
  onDelete,
}: WorkspaceLabelsProps) {
  const [dialog, setDialog] = useState<{ label: WorkspaceLabel | null } | null>(null)

  function handleDelete(label: WorkspaceLabel) {
    if (window.confirm(`Delete label "${label.name}"?`)) void onDelete(label.id)
  }

  return (
    <section
      className={shared.panel}
      aria-labelledby="workspace-labels-title"
      data-testid="workspace-labels"
    >
      <div className={shared.panelHeading}>
        <div>
          <h2 id="workspace-labels-title">Workspace labels</h2>
          <p>Labels available for tasks across this workspace.</p>
        </div>

        {!error && (
          <div className={styles.labelHeadingActions}>
            <span className={shared.count}>{labels.length}</span>

            {canManage && (
              <button
                type="button"
                className={shared.primaryButton}
                onClick={() => setDialog({ label: null })}
                data-testid="workspace-create-label"
              >
                <Plus size={16} />
                Add label
              </button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <p className={shared.empty} role="status">
          Loading labels…
        </p>
      ) : error ? (
        <div className={styles.loadError} role="alert">
          <p>{error}</p>
          <button type="button" className={shared.primaryButton} onClick={onRetry}>
            <RotateCw size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : labels.length === 0 ? (
        <p className={shared.empty}>No labels created yet.</p>
      ) : (
        <div className={styles.labelCategories}>
          {(['TYPE', 'AREA', 'DISCIPLINE'] as const).map((category) => {
            const categoryLabels = labels.filter((label) => label.category === category)

            if (categoryLabels.length === 0) return null

            return (
              <div className={styles.labelCategory} key={category}>
                <h3>{category}</h3>

                <div className={styles.labelList}>
                  {categoryLabels.map((label) => (
                    <div className={styles.labelRow} key={label.id}>
                      <span
                        className={styles.labelColor}
                        style={{ backgroundColor: label.color }}
                        aria-hidden="true"
                      />

                      <span className={styles.labelName}>{label.name}</span>

                      {canManage && (
                        <div className={styles.labelActions}>
                          <button
                            type="button"
                            aria-label={`Edit ${label.name}`}
                            onClick={() => setDialog({ label })}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            aria-label={`Delete ${label.name}`}
                            onClick={() => handleDelete(label)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {dialog && (
        <LabelDialog
          label={dialog.label}
          onClose={() => setDialog(null)}
          onSave={(input) => onSave(input, dialog.label?.id)}
        />
      )}
    </section>
  )
}
