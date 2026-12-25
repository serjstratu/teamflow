import { act, renderHook, waitFor } from '@testing-library/react'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createWorkspaceLabel,
  deleteWorkspaceLabel,
  getWorkspaceLabels,
  updateWorkspaceLabel,
} from '@/features/workspaces/services/workspaces.service.ts'

import { bug, frontend } from '../test/workspace.fixtures.ts'
import { useWorkspaceLabels } from './use-workspace-labels.ts'

vi.mock('@/features/workspaces/services/workspaces.service.ts', () => ({
  createWorkspaceLabel: vi.fn(),
  deleteWorkspaceLabel: vi.fn(),
  getWorkspaceLabels: vi.fn(),
  updateWorkspaceLabel: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

async function setup() {
  const { result } = renderHook(() => useWorkspaceLabels('workspace-1'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  return result
}

describe('useWorkspaceLabels', () => {
  beforeEach(() => {
    vi.mocked(getWorkspaceLabels).mockResolvedValue([bug])
  })

  it('loads, creates, updates and deletes labels', async () => {
    const result = await setup()
    expect(getWorkspaceLabels).toHaveBeenCalledWith('workspace-1')
    expect(result.current.labels).toEqual([bug])

    const input = { name: 'Frontend', color: '#0000ff', category: 'AREA' as const }
    vi.mocked(createWorkspaceLabel).mockResolvedValue({ label: frontend })
    await act(() => result.current.saveLabel(input))
    expect(createWorkspaceLabel).toHaveBeenCalledWith('workspace-1', input)
    expect(result.current.labels).toEqual([bug, frontend])

    const renamed = { ...bug, name: 'Defect' }
    vi.mocked(updateWorkspaceLabel).mockResolvedValue({ label: renamed })
    await act(() => result.current.saveLabel(renamed, bug.id))
    expect(result.current.labels).toEqual([renamed, frontend])

    vi.mocked(deleteWorkspaceLabel).mockResolvedValue(undefined)
    await act(() => result.current.deleteLabel(bug.id))
    expect(result.current.labels).toEqual([frontend])
  })

  it('reports a load error and recovers on reload', async () => {
    vi.mocked(getWorkspaceLabels).mockRejectedValueOnce(new Error('Load failed'))
    const result = await setup()
    expect(result.current.error).toBe('Load failed')
    expect(result.current.labels).toEqual([])

    act(() => result.current.reload())
    await waitFor(() => expect(result.current.labels).toEqual([bug]))
    expect(result.current.error).toBe('')
  })

  it('keeps the label when deletion fails', async () => {
    vi.mocked(deleteWorkspaceLabel).mockRejectedValue(new Error('Delete failed'))
    const result = await setup()
    await act(() => result.current.deleteLabel(bug.id))
    expect(toast.error).toHaveBeenCalledWith('Delete failed')
    expect(result.current.labels).toEqual([bug])
  })

  it('passes save errors to the caller', async () => {
    vi.mocked(createWorkspaceLabel).mockRejectedValue(new Error('Label exists'))
    const result = await setup()
    await expect(result.current.saveLabel(frontend)).rejects.toThrow('Label exists')
    expect(result.current.labels).toEqual([bug])
  })
})
