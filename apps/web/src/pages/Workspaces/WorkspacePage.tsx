import type { Workspace } from '../../features/workspaces/types/workspace.types'

import { ArrowLeft, CalendarDays, UserPlus, UserRound, Users, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'

import { useAuth } from '../../features/auth/hooks/useAuth'
import { getWorkspace, inviteWorkspaceMember } from '../../features/workspaces/services/workspaces.service'
import styles from './workspaces-page.module.css'

export function WorkspacePage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteBusy, setInviteBusy] = useState(false)
  const [inviteError, setInviteError] = useState('')
  const [inviteSuccess, setInviteSuccess] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isActive = true

    async function loadWorkspace() {
      if (!id) {
        setError('Workspace ID is missing.')
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setError(null)
        const response = await getWorkspace(id)

        if (isActive) setWorkspace(response.workspace)
      } catch (err) {
        if (isActive) {
          setError(err instanceof Error ? err.message : 'Unable to load workspace.')
        }
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    void loadWorkspace()

    return () => {
      isActive = false
    }
  }, [id, reloadKey])

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id) return

    setInviteBusy(true)
    setInviteError('')
    setInviteSuccess('')
    const form = event.currentTarget
    const formData = new FormData(form)

    try {
      await inviteWorkspaceMember(id, {
        username: String(formData.get('username')).trim().toLowerCase(),
        email: String(formData.get('email')).trim().toLowerCase(),
        firstName: String(formData.get('firstName')).trim(),
        lastName: String(formData.get('lastName')).trim(),
      })
      setInviteSuccess('Invitation sent. The user has been added to this workspace.')
      form.reset()
      setReloadKey((key) => key + 1)
    } catch (cause) {
      setInviteError(cause instanceof Error ? cause.message : 'Unable to invite this user.')
    } finally {
      setInviteBusy(false)
    }
  }

  if (isLoading) {
    return (
      <div className={styles.state} role="status">
        Loading workspace...
      </div>
    )
  }

  if (error || !workspace) {
    return (
      <div className={styles.state}>
        <p>{error ?? 'Workspace not found.'}</p>
        <Link to="/workspaces" className={styles.backLink}>
          <ArrowLeft size={16} />
          Back to workspaces
        </Link>
      </div>
    )
  }

  const currentMembership = workspace.members.find((member) => member.user.id === user?.id)
  const createdAt = new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(workspace.createdAt))

  return (
    <main className={styles.page}>
      <Link to="/workspaces" className={styles.backLink}>
        <ArrowLeft size={16} />
        Back to workspaces
      </Link>

      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>WORKSPACE</span>
          <h1>{workspace.name}</h1>
          <p>Manage your workspace and team.</p>
        </div>
        {(currentMembership?.role === 'OWNER' || currentMembership?.role === 'ADMIN') && (
          <button
            type="button"
            className={styles.inviteButton}
            onClick={() => {
              setInviteOpen((open) => !open)
              setInviteError('')
            }}
          >
            {inviteOpen ? <X size={17} /> : <UserPlus size={17} />}
            {inviteOpen ? 'Close' : 'Invite user'}
          </button>
        )}
      </header>

      {inviteOpen && (
        <section className={styles.invitePanel} aria-labelledby="invite-heading">
          <div className={styles.invitePanelHeading}>
            <div>
              <h2 id="invite-heading">Invite a teammate</h2>
              <p>They’ll receive an email with activation or sign-in instructions.</p>
            </div>
          </div>
          <form className={styles.inviteForm} onSubmit={handleInvite}>
            <label>
              First name
              <input name="firstName" autoComplete="given-name" maxLength={80} required disabled={inviteBusy} />
            </label>
            <label>
              Last name
              <input name="lastName" autoComplete="family-name" maxLength={80} required disabled={inviteBusy} />
            </label>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" maxLength={254} required disabled={inviteBusy} />
            </label>
            <label>
              Username
              <input name="username" autoComplete="username" minLength={3} maxLength={32} pattern="[a-zA-Z0-9._-]+" required disabled={inviteBusy} />
            </label>
            {inviteError && <p className={styles.inviteError} role="alert">{inviteError}</p>}
            {inviteSuccess && <p className={styles.inviteSuccess} role="status">{inviteSuccess}</p>}
            <button type="submit" className={styles.inviteSubmit} disabled={inviteBusy}>
              {inviteBusy ? 'Sending invitation…' : 'Send invitation'}
            </button>
          </form>
        </section>
      )}

      <section className={styles.stats} aria-label="Workspace details">
        <article className={styles.statCard}>
          <div className={styles.statIcon}>
            <UserRound size={20} />
          </div>
          <div>
            <span>Owner</span>
            <strong>
              {workspace.owner.firstName} {workspace.owner.lastName}
            </strong>
          </div>
        </article>
        <article className={styles.statCard}>
          <div className={styles.statIcon}>
            <Users size={20} />
          </div>
          <div>
            <span>Members</span>
            <strong>{workspace.members.length}</strong>
          </div>
        </article>
        <article className={styles.statCard}>
          <div className={styles.statIcon}>
            <CalendarDays size={20} />
          </div>
          <div>
            <span>Created</span>
            <strong>{createdAt}</strong>
          </div>
        </article>
        <article className={styles.statCard}>
          <div className={styles.statIcon}>
            <UserRound size={20} />
          </div>
          <div>
            <span>Your role</span>
            <strong>{currentMembership?.role ?? 'Unknown'}</strong>
          </div>
        </article>
      </section>
    </main>
  )
}
