import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { bug } from '../../test/workspace.fixtures.ts'
import { LabelDialog } from './label-dialog.tsx'

describe('LabelDialog', () => {
  it('locks the category of an existing label', () => {
    render(<LabelDialog label={bug} onClose={vi.fn()} onSave={vi.fn()} />)
    expect(screen.getByRole('dialog', { name: 'Edit label' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Bug')
    const category = screen.getByRole('combobox', { name: 'Category' })
    expect(category).toHaveTextContent('Type')
    expect(category).toBeDisabled()
  })

  it('rejects a blank name', async () => {
    const onSave = vi.fn()
    const user = userEvent.setup()
    render(<LabelDialog label={null} onClose={vi.fn()} onSave={onSave} />)
    await user.type(screen.getByLabelText('Name'), '   ')
    await user.click(screen.getByRole('button', { name: 'Create label' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Label name is required.')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('shows a save error and stays open', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <LabelDialog
        label={bug}
        onClose={onClose}
        onSave={vi.fn().mockRejectedValue(new Error('Label exists'))}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Label exists')
    expect(onClose).not.toHaveBeenCalled()
  })
})
