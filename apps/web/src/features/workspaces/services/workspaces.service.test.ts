import { afterEach, describe, expect, it, vi } from 'vitest'

import { deleteWorkspace } from './workspaces.service'

describe('deleteWorkspace', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends a delete request for the workspace', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)

    await expect(deleteWorkspace('workspace 1')).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith('/api/workspaces/workspace%201', {
      method: 'DELETE',
      credentials: 'include',
    })
  })

  it('returns the message from a failed response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ message: ['Unable to delete', 'workspace'] }),
    }))

    await expect(deleteWorkspace('workspace-1')).rejects.toThrow('Unable to delete workspace')
  })

  it('uses a fallback message when the response has no JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      json: async () => { throw new Error('Invalid JSON') },
    }))

    await expect(deleteWorkspace('workspace-1')).rejects.toThrow('Unable to delete workspace. Please try again.')
  })
})
