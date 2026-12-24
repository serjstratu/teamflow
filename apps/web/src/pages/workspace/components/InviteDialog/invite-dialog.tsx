import type { FormEvent } from 'react'

import { Send, UserCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { inviteWorkspaceMember } from '@/features/workspaces/services/workspaces.service.ts'
import { Dialog } from '@/shared/components'

import shared from '../../workspace-shared.module.css'
import styles from './invite-dialog.module.css'

interface InviteDialogProps {
  workspaceId: string
  workspaceName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onInvited: () => void
}

export function InviteDialog({
  workspaceId,
  workspaceName,
  open,
  onOpenChange,
  onInvited,
}: InviteDialogProps) {
  const [mode, setMode] = useState<'existing' | 'new'>('existing')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function changeMode(next: 'existing' | 'new') {
    setMode(next)
    setError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setBusy(true)
    setError('')
    const form = event.currentTarget
    const formData = new FormData(form)
    const email = String(formData.get('email') ?? '')
      .trim()
      .toLowerCase()
    const invitee =
      mode === 'existing'
        ? { email }
        : {
            username: String(formData.get('username') ?? '')
              .trim()
              .toLowerCase(),
            email,
            firstName: String(formData.get('firstName') ?? '').trim(),
            lastName: String(formData.get('lastName') ?? '').trim(),
          }

    try {
      await inviteWorkspaceMember(workspaceId, invitee)
      form.reset()
      setMode('existing')
      onOpenChange(false)
      toast.success('Invitation sent', {
        description: `${email} was added to ${workspaceName}.`,
      })
      onInvited()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to invite this user.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen)
        if (!nextOpen) changeMode('existing')
      }}
      title="Invite a teammate"
      description="They’ll receive an email with activation or sign-in instructions."
      size="medium"
    >
      <form
        className={styles.inviteForm}
        data-testid="workspace-invite-form"
        onSubmit={handleSubmit}
      >
        <div className={styles.inviteModes} aria-label="Account type">
          <button
            type="button"
            aria-pressed={mode === 'existing'}
            disabled={busy}
            onClick={() => changeMode('existing')}
          >
            <UserCheck size={16} aria-hidden="true" />
            Existing account
          </button>
          <button
            type="button"
            aria-pressed={mode === 'new'}
            disabled={busy}
            onClick={() => changeMode('new')}
          >
            <UserPlus size={16} aria-hidden="true" />
            New account
          </button>
        </div>

        {mode === 'new' && (
          <>
            <label>
              First name
              <input
                name="firstName"
                autoComplete="given-name"
                maxLength={80}
                required
                disabled={busy}
              />
            </label>
            <label>
              Last name
              <input
                name="lastName"
                autoComplete="family-name"
                maxLength={80}
                required
                disabled={busy}
              />
            </label>
          </>
        )}

        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            disabled={busy}
          />
        </label>

        {mode === 'new' && (
          <label>
            Username
            <input
              name="username"
              autoComplete="username"
              minLength={3}
              maxLength={32}
              pattern="[a-zA-Z0-9._-]+"
              required
              disabled={busy}
            />
          </label>
        )}

        {error && (
          <p className={styles.inviteError} role="alert">
            {error}
          </p>
        )}

        <button type="submit" className={shared.submitButton} disabled={busy}>
          <Send size={16} aria-hidden="true" />
          {busy ? 'Sending invitation…' : 'Send invitation'}
        </button>
      </form>
    </Dialog>
  )
}
