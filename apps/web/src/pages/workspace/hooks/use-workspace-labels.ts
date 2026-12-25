import type { WorkspaceLabel } from '@/features/workspaces/types/workspace-label.types.ts'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import {
  createWorkspaceLabel,
  deleteWorkspaceLabel,
  getWorkspaceLabels,
  updateWorkspaceLabel,
  type CreateWorkspaceLabelInput,
} from '@/features/workspaces/services/workspaces.service.ts'

export function useWorkspaceLabels(workspaceId: string | undefined) {
  const [labels, setLabels] = useState<WorkspaceLabel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!workspaceId) return

    let isActive = true

    async function loadLabels(id: string) {
      try {
        setLoading(true)
        setError('')
        const result = await getWorkspaceLabels(id)

        if (isActive) setLabels(result)
      } catch (cause) {
        if (isActive) {
          setError(cause instanceof Error ? cause.message : 'Unable to load workspace labels.')
        }
      } finally {
        if (isActive) setLoading(false)
      }
    }

    void loadLabels(workspaceId)

    return () => {
      isActive = false
    }
  }, [workspaceId, reloadKey])

  function reload() {
    setReloadKey((key) => key + 1)
  }

  async function saveLabel(input: CreateWorkspaceLabelInput, labelId?: string) {
    if (!workspaceId) return

    if (labelId) {
      const { label } = await updateWorkspaceLabel(workspaceId, labelId, input)
      setLabels((current) => current.map((item) => (item.id === label.id ? label : item)))
      toast.success('Label updated')
    } else {
      const { label } = await createWorkspaceLabel(workspaceId, input)
      setLabels((current) => [...current, label])
      toast.success('Label created')
    }
  }

  async function deleteLabel(labelId: string) {
    if (!workspaceId) return

    try {
      await deleteWorkspaceLabel(workspaceId, labelId)
      setLabels((current) => current.filter((item) => item.id !== labelId))
      toast.success('Label deleted')
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Unable to delete label.')
    }
  }

  return { labels, loading, error, reload, saveLabel, deleteLabel }
}
