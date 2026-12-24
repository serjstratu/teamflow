import type { ComponentProps } from 'react'

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getAssignableMembers } from '@/features/tasks/services/tasks.service.ts'
import { getWorkspaceLabels } from '@/features/workspaces/services/workspaces.service.ts'

import { anna, bug, feature, frontend, makeTask, sam } from '../../test/task.fixtures.ts'
import { TaskDialog } from './task-dialog.tsx'

vi.mock('@/features/tasks/services/tasks.service.ts', () => ({ getAssignableMembers: vi.fn() }))
vi.mock('@/features/workspaces/services/workspaces.service.ts', () => ({
  getWorkspaceLabels: vi.fn(),
}))

function setup(overrides: Partial<ComponentProps<typeof TaskDialog>> = {}) {
  const onSave = vi.fn<(form: FormData) => Promise<void>>().mockResolvedValue()
  const onDelete = vi.fn<() => Promise<void>>().mockResolvedValue()
  const onOpenChange = vi.fn()
  render(
    <TaskDialog
      task={null}
      workspaceId="workspace-1"
      projectId="project-1"
      open
      onOpenChange={onOpenChange}
      onSave={onSave}
      onDelete={onDelete}
      {...overrides}
    />,
  )
  return { user: userEvent.setup(), onSave, onDelete, onOpenChange }
}

describe('TaskDialog', () => {
  beforeEach(() => {
    vi.mocked(getAssignableMembers).mockResolvedValue({ assignees: [anna, sam] })
    vi.mocked(getWorkspaceLabels).mockResolvedValue([bug, feature, frontend])
  })

  it('loads labels for the workspace and submits the selected ones', async () => {
    const { user, onSave, onOpenChange } = setup()
    await user.click(await screen.findByRole('checkbox', { name: 'Bug' }))
    await user.click(screen.getByRole('checkbox', { name: 'Frontend' }))
    await user.type(screen.getByLabelText('Title'), 'Fix login')
    await user.click(screen.getByRole('button', { name: 'Create task' }))

    expect(getWorkspaceLabels).toHaveBeenCalledWith('workspace-1')
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    const form = onSave.mock.calls[0][0]
    expect(form.get('title')).toBe('Fix login')
    expect(form.getAll('labelIds')).toEqual([bug.id, frontend.id])
  })

  it('keeps only one TYPE label and leaves other categories alone', async () => {
    const { user } = setup({ task: makeTask({ labels: [bug, frontend] }) })
    const bugBox = await screen.findByRole('checkbox', { name: 'Bug' })
    expect(bugBox).toBeChecked()
    await user.click(screen.getByRole('checkbox', { name: 'Feature' }))
    expect(screen.getByRole('checkbox', { name: 'Feature' })).toBeChecked()
    expect(bugBox).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Frontend' })).toBeChecked()
  })

  it('allows clearing all labels', async () => {
    const { user, onSave } = setup({ task: makeTask({ labels: [bug] }) })
    await user.click(await screen.findByRole('checkbox', { name: 'Bug' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    expect(onSave.mock.calls[0][0].getAll('labelIds')).toEqual([])
  })

  it('shows the empty labels state', async () => {
    vi.mocked(getWorkspaceLabels).mockResolvedValue([])
    setup()
    expect(await screen.findByText('No labels available in this workspace.')).toBeInTheDocument()
  })

  it('blocks saving when labels fail to load, so existing labels are not lost', async () => {
    vi.mocked(getWorkspaceLabels).mockRejectedValue(new Error('Labels failed'))
    setup({ task: makeTask({ labels: [bug] }) })
    expect(await screen.findByText('Labels failed')).toBeInTheDocument()
    expect(await screen.findByRole('checkbox', { name: 'Anna Lee' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('retries loading members', async () => {
    vi.mocked(getAssignableMembers).mockRejectedValueOnce(new Error('Members failed'))
    const { user } = setup()
    expect(await screen.findByText('Members failed')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('checkbox', { name: 'Anna Lee' })).toBeInTheDocument()
  })

  it('keeps unavailable assignees visible and clears the main assignee when removed', async () => {
    vi.mocked(getAssignableMembers).mockResolvedValue({ assignees: [anna] })
    const { user, onSave } = setup({
      task: makeTask({ assignees: [{ userId: sam.id, isMain: true, user: sam }] }),
    })
    const unavailable = await screen.findByRole('checkbox', { name: 'Sam Fox (unavailable)' })
    await user.click(unavailable)
    expect(unavailable).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    const form = onSave.mock.calls[0][0]
    expect(form.getAll('assignees')).toEqual([])
    expect(form.get('mainAssigneeId')).toBe('')
  })

  it('shows a save error and stays open', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Save failed'))
    const { user, onOpenChange } = setup({ task: makeTask(), onSave })
    await screen.findByRole('checkbox', { name: 'Bug' })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Save failed')).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('deletes only after confirmation', async () => {
    const { user, onDelete, onOpenChange } = setup({ task: makeTask() })
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onDelete).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }))
    expect(onDelete).toHaveBeenCalledOnce()
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('hides status and delete for a new task', async () => {
    setup()
    await screen.findByRole('checkbox', { name: 'Bug' })
    expect(screen.queryByRole('combobox', { name: 'Status' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })
})
