import type { Workspace } from '@/features/workspaces/types/workspace.types.ts'

import {
  ArrowLeft,
  CalendarDays,
  Layers,
  Pencil,
  Plus,
  Tag,
  Trash2,
  UserPlus,
  UserRound,
  Users,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'

import { useAuth } from '@/features/auth/hooks/useAuth.ts'
import {
  createWorkspaceLabel,
  deleteWorkspaceLabel,
  getWorkspace,
  getWorkspaceLabels,
  inviteWorkspaceMember,
  updateWorkspaceLabel,
} from '@/features/workspaces/services/workspaces.service.ts'
import { Dialog, Select, type SelectOption } from '@/shared/components'
import styles from './workspace-page.module.css'
import type { WorkspaceLabel } from '@/features/workspaces/types/workspace-label.types.ts'

const labelCategoryOptions: SelectOption<WorkspaceLabel['category']>[] = [
  { value: 'TYPE', label: 'Type', icon: Tag },
  { value: 'AREA', label: 'Area', icon: Layers },
  { value: 'DISCIPLINE', label: 'Discipline', icon: Wrench },
]

export function WorkspacePage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteBusy, setInviteBusy] = useState(false)
  const [inviteError, setInviteError] = useState('')
  const [inviteMode, setInviteMode] = useState<'existing' | 'new'>('existing')
  const [reloadKey, setReloadKey] = useState(0)

  const [labels, setLabels] = useState<WorkspaceLabel[]>([])
  const [labelsLoading, setLabelsLoading] = useState(true)
  const [labelDialogOpen, setLabelDialogOpen] = useState(false)
  const [editingLabel, setEditingLabel] = useState<WorkspaceLabel | null>(null)
  const [labelCategory, setLabelCategory] = useState<WorkspaceLabel['category']>('AREA')
  const [labelBusy, setLabelBusy] = useState(false)
  const [labelError, setLabelError] = useState('')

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

  useEffect(() => {
    if (!id) return

    let isActive = true

    async function loadLabels() {
      try {
        setLabelsLoading(true)
        const result = await getWorkspaceLabels(id!)

        if (isActive) setLabels(result)
      } catch (cause) {
        if (isActive) {
          toast.error(
              cause instanceof Error ? cause.message : 'Unable to load workspace labels.',
          )
        }
      } finally {
        if (isActive) setLabelsLoading(false)
      }
    }

    void loadLabels()

    return () => {
      isActive = false
    }
  }, [id])

  function openLabelDialog(label: WorkspaceLabel | null = null) {
    setEditingLabel(label)
    setLabelCategory(label?.category ?? 'AREA')
    setLabelError('')
    setLabelDialogOpen(true)
  }

  async function handleLabelSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id) return

    const form = new FormData(event.currentTarget)

    const input = {
      name: String(form.get('name') ?? '').trim(),
      color: String(form.get('color') ?? '#64748b'),
      category: labelCategory,
    }

    if (!input.name) {
      setLabelError('Label name is required.')
      return
    }

    setLabelBusy(true)
    setLabelError('')

    try {
      if (editingLabel) {
        const updated = await updateWorkspaceLabel(id, editingLabel.id, input)

        setLabels((current) =>
            current.map((label) => label.id === updated.label.id ? updated.label : label),
        )
        toast.success('Label updated')
      } else {
        const created = await createWorkspaceLabel(id, input)

        setLabels((current) => [...current, created.label])
        toast.success('Label created')
      }

      setLabelDialogOpen(false)
      setEditingLabel(null)
    } catch (cause) {
      setLabelError(cause instanceof Error ? cause.message : 'Unable to save label.')
    } finally {
      setLabelBusy(false)
    }
  }

  async function handleLabelDelete(label: WorkspaceLabel) {
    if (!id || !window.confirm(`Delete label "${label.name}"?`)) return

    try {
      await deleteWorkspaceLabel(id, label.id)
      setLabels((current) => current.filter((item) => item.id !== label.id))
      toast.success('Label deleted')
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Unable to delete label.')
    }
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id) return

    setInviteBusy(true)
    setInviteError('')
    const form = event.currentTarget
    const formData = new FormData(form)
    const email = String(formData.get('email') ?? '').trim().toLowerCase()
    const invitee = inviteMode === 'existing' ? { email } : {
      username: String(formData.get('username') ?? '').trim().toLowerCase(),
      email,
      firstName: String(formData.get('firstName') ?? '').trim(),
      lastName: String(formData.get('lastName') ?? '').trim(),
    }

    try {
      await inviteWorkspaceMember(id, invitee)
      form.reset()
      setInviteOpen(false)
      setInviteMode('existing')
      toast.success('Invitation sent', {
        description: `${email} was added to ${workspace?.name ?? 'the workspace'}.`,
      })
      setReloadKey((key) => key + 1)
    } catch (cause) {
      setInviteError(cause instanceof Error ? cause.message : 'Unable to invite this user.')
    } finally {
      setInviteBusy(false)
    }
  }

  if (isLoading) {
    return (
      <div className={styles.state} role="status" data-testid="workspace-loading">
        Loading workspace...
      </div>
    )
  }

  if (error || !workspace) {
    return (
      <div className={styles.state} data-testid="workspace-error">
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
    <main className={styles.page} data-testid="workspace-page">
      <Link to="/workspaces" className={styles.backLink}>
        <ArrowLeft size={16} />
        Back to workspaces
      </Link>

      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>WORKSPACE</span>
          <h1 data-testid="workspace-title">{workspace.name}</h1>
          <p>Manage your workspace and team.</p>
        </div>
        {(currentMembership?.role === 'OWNER' || currentMembership?.role === 'ADMIN') && (
          <button
            type="button"
            className={styles.inviteButton}
            data-testid="workspace-invite-button"
            onClick={() => setInviteOpen(true)}
          >
            <UserPlus size={17} />
            Invite user
          </button>
        )}
      </header>

      <Dialog
        open={inviteOpen}
        onOpenChange={(open) => {
          setInviteOpen(open)
          if (!open) { setInviteMode('existing'); setInviteError('') }
        }}
        title="Invite a teammate"
        description="They’ll receive an email with activation or sign-in instructions."
        size="medium"
      >
          <form className={styles.inviteForm} data-testid="workspace-invite-form" onSubmit={handleInvite}>
            <div className={styles.inviteModes} aria-label="Account type">
              <button type="button" aria-pressed={inviteMode === 'existing'} disabled={inviteBusy}
                onClick={() => { setInviteMode('existing'); setInviteError('') }}>Existing account</button>
              <button type="button" aria-pressed={inviteMode === 'new'} disabled={inviteBusy}
                onClick={() => { setInviteMode('new'); setInviteError('') }}>New account</button>
            </div>
            {inviteMode === 'new' && <>
              <label>
                First name
                <input name="firstName" autoComplete="given-name" maxLength={80} required disabled={inviteBusy} />
              </label>
              <label>
                Last name
                <input name="lastName" autoComplete="family-name" maxLength={80} required disabled={inviteBusy} />
              </label>
            </>}
            <label>
              Email
              <input name="email" type="email" autoComplete="email" maxLength={254} required disabled={inviteBusy} />
            </label>
            {inviteMode === 'new' && <label>
              Username
              <input name="username" autoComplete="username" minLength={3} maxLength={32} pattern="[a-zA-Z0-9._-]+" required disabled={inviteBusy} />
            </label>}
            {inviteError && <p className={styles.inviteError} role="alert">{inviteError}</p>}
            <button type="submit" className={styles.inviteSubmit} disabled={inviteBusy}>
              {inviteBusy ? 'Sending invitation…' : 'Send invitation'}
            </button>
          </form>
      </Dialog>

      <Dialog
          open={labelDialogOpen}
          onOpenChange={(open) => {
            setLabelDialogOpen(open)
            if (!open) {
              setEditingLabel(null)
              setLabelError('')
            }
          }}
          title={editingLabel ? 'Edit label' : 'Create label'}
          description="Manage labels used to organize tasks in this workspace."
          size="medium"
      >
        <form className={styles.labelForm} onSubmit={handleLabelSubmit}>
          <label>
            Name
            <input
                name="name"
                type="text"
                maxLength={50}
                defaultValue={editingLabel?.name ?? ''}
                required
                disabled={labelBusy}
                autoFocus
                placeholder="e.g. Bug, Frontend, Feature"
            />
          </label>

          <div className={styles.labelSelect}>
            <span>Category</span>
            <Select
                ariaLabel="Category"
                value={labelCategory}
                onChange={setLabelCategory}
                options={labelCategoryOptions}
                disabled={labelBusy || Boolean(editingLabel)}
            />
          </div>

          <label>
            Color
            <input
                name="color"
                type="color"
                defaultValue={editingLabel?.color ?? '#64748b'}
                disabled={labelBusy}
            />
          </label>

          {labelError && (
              <p className={styles.labelError} role="alert">
                {labelError}
              </p>
          )}

          <button
              type="submit"
              className={styles.inviteSubmit}
              disabled={labelBusy}
          >
            {labelBusy
                ? 'Saving…'
                : editingLabel
                    ? 'Save changes'
                    : 'Create label'}
          </button>
        </form>
      </Dialog>

      <section className={styles.stats} aria-label="Workspace details" data-testid="workspace-stats">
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

      <section
          className={styles.membersSection}
          aria-labelledby="workspace-labels-title"
          data-testid="workspace-labels"
      >
        <div className={styles.membersHeading}>
          <div>
            <h2 id="workspace-labels-title">Workspace labels</h2>
            <p>Labels available for tasks across this workspace.</p>
          </div>

          <div className={styles.labelHeadingActions}>
            <span className={styles.memberCount}>{labels.length}</span>

            {(currentMembership?.role === 'OWNER' ||
                currentMembership?.role === 'ADMIN') && (
                <button
                    type="button"
                    className={styles.inviteButton}
                    onClick={() => openLabelDialog()}
                    data-testid="workspace-create-label"
                >
                  <Plus size={16} />
                  Add label
                </button>
            )}
          </div>
        </div>

        {labelsLoading ? (
            <p className={styles.noMembers} role="status">
              Loading labels…
            </p>
        ) : labels.length === 0 ? (
            <p className={styles.noMembers}>
              No labels created yet.
            </p>
        ) : (
            <div className={styles.labelCategories}>
              {(['TYPE', 'AREA', 'DISCIPLINE'] as const).map((category) => {
                const categoryLabels = labels.filter(
                    (label) => label.category === category,
                )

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

                              {(currentMembership?.role === 'OWNER' ||
                                  currentMembership?.role === 'ADMIN') && (
                                  <div className={styles.labelActions}>
                                    <button
                                        type="button"
                                        aria-label={`Edit ${label.name}`}
                                        onClick={() => openLabelDialog(label)}
                                    >
                                      <Pencil size={15} />
                                    </button>

                                    <button
                                        type="button"
                                        aria-label={`Delete ${label.name}`}
                                        onClick={() => void handleLabelDelete(label)}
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
      </section>

      <section className={styles.membersSection} aria-labelledby="workspace-members-title" data-testid="workspace-members">
        <div className={styles.membersHeading}>
          <div>
            <h2 id="workspace-members-title">Workspace members</h2>
            <p>People who currently have access to this workspace.</p>
          </div>
          <span className={styles.memberCount}>{workspace.members.length}</span>
        </div>

        {workspace.members.length > 0 ? (
          <ul className={styles.memberList}>
            {workspace.members.map((member) => (
              <li className={styles.memberRow} key={member.id} data-testid="workspace-member-row">
                <div className={styles.memberAvatar} aria-hidden="true">
                  {member.user.firstName.charAt(0)}{member.user.lastName.charAt(0)}
                </div>
                <div className={styles.memberIdentity}>
                  <strong>{member.user.firstName} {member.user.lastName}</strong>
                  <span>@{member.user.username}</span>
                </div>
                <span className={styles.memberRole}>{member.role}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.noMembers}>No members to display.</p>
        )}
      </section>
    </main>
  )
}
