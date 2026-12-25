import type { ComponentProps } from 'react'

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { bug, frontend } from '../../test/workspace.fixtures.ts'
import { WorkspaceLabels } from './workspace-labels.tsx'

function setup(overrides: Partial<ComponentProps<typeof WorkspaceLabels>> = {}) {
  const onSave = vi.fn().mockResolvedValue(undefined)
  const onDelete = vi.fn().mockResolvedValue(undefined)
  render(
    <WorkspaceLabels
      labels={[bug, frontend]}
      loading={false}
      error=""
      onRetry={vi.fn()}
      canManage
      onSave={onSave}
      onDelete={onDelete}
      {...overrides}
    />,
  )
  return { user: userEvent.setup(), onSave, onDelete }
}

describe('WorkspaceLabels', () => {
  it('groups labels by category and skips empty categories', () => {
    setup()
    expect(screen.getByRole('heading', { name: 'TYPE' }).parentElement).toHaveTextContent('Bug')
    expect(screen.getByRole('heading', { name: 'AREA' }).parentElement).toHaveTextContent(
      'Frontend',
    )
    expect(screen.queryByRole('heading', { name: 'DISCIPLINE' })).not.toBeInTheDocument()
  })

  it('shows the loading and empty states', () => {
    setup({ labels: [], loading: true })
    expect(screen.getByRole('status')).toHaveTextContent('Loading labels…')
    setup({ labels: [] })
    expect(screen.getByText('No labels created yet.')).toBeInTheDocument()
  })

  it('shows a load error with retry instead of the empty state', async () => {
    const onRetry = vi.fn()
    const { user } = setup({ labels: [], error: 'Load failed', onRetry })
    expect(screen.getByRole('alert')).toHaveTextContent('Load failed')
    expect(screen.queryByText('No labels created yet.')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add label' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('hides management actions from regular members', () => {
    setup({ canManage: false })
    expect(screen.getByText('Bug')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('saves a new label without an ID and an edited label with its ID', async () => {
    const { user, onSave } = setup()
    await user.click(screen.getByRole('button', { name: 'Add label' }))
    await user.type(screen.getByLabelText('Name'), 'Backend')
    await user.click(screen.getByRole('button', { name: 'Create label' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onSave).toHaveBeenLastCalledWith(
      { name: 'Backend', color: '#64748b', category: 'AREA' },
      undefined,
    )

    await user.click(screen.getByRole('button', { name: 'Edit Bug' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onSave).toHaveBeenLastCalledWith(
      { name: 'Bug', color: '#ff0000', category: 'TYPE' },
      bug.id,
    )
  })

  it('deletes a label only after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { user, onDelete } = setup()
    await user.click(screen.getByRole('button', { name: 'Delete Bug' }))
    expect(onDelete).not.toHaveBeenCalled()
    confirm.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Delete Bug' }))
    expect(onDelete).toHaveBeenCalledExactlyOnceWith(bug.id)
  })
})
