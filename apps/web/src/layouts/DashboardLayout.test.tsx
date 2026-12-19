import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DashboardLayout } from './DashboardLayout'

vi.mock('../features/auth/hooks/useAuth.ts', () => ({
  useAuth: () => ({ user: null, logout: vi.fn() }),
}))

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<h1>Dashboard page</h1>} />
          <Route path="/projects" element={<h1>Projects page</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('sidebar', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => cleanup())

  it('toggles labels and keeps navigation usable while collapsed', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('TeamFlow')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('title', 'Projects')
    expect(localStorage.getItem('teamflow.sidebar.collapsed')).toBe('true')

    await user.click(screen.getByRole('link', { name: 'Projects' }))
    expect(screen.getByRole('heading', { name: 'Projects page' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Expand sidebar' }))
    expect(screen.getByText('TeamFlow')).toBeInTheDocument()
    expect(localStorage.getItem('teamflow.sidebar.collapsed')).toBe('false')
  })

  it('restores the saved state on remount', () => {
    localStorage.setItem('teamflow.sidebar.collapsed', 'true')
    const layout = renderLayout()
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
    layout.unmount()

    localStorage.setItem('teamflow.sidebar.collapsed', 'false')
    renderLayout()
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
  })
})
