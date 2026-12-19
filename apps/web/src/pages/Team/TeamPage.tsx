import { Building2, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'

import type { WorkspaceListItem } from '../../features/workspaces/types/workspace.types.ts'
import type { TeamMember } from '../../features/team/types/team.types.ts'

import { getWorkspaces } from '../../features/workspaces/services/workspaces.service.ts'
import { getWorkspaceTeam } from '../../features/team/services/team.service.ts'
import { Select } from '../../shared/components'
import { TeamList } from '../../features/team/components/TeamList.tsx'

import styles from './team-page.module.css'

export function TeamPage() {
  const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([])
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('')
  const [team, setTeam] = useState<TeamMember[]>([])

  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState(true)
  const [loadedTeamQueryKey, setLoadedTeamQueryKey] = useState('')

  const [workspaceError, setWorkspaceError] = useState('')
  const [teamError, setTeamError] = useState('')

  const [workspaceReloadKey, setWorkspaceReloadKey] = useState(0)
  const [teamReloadKey, setTeamReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    getWorkspaces()
        .then(({ workspaces: results }) => {
          if (!active) return

          setWorkspaces(results)
          setWorkspaceError('')
          setSelectedWorkspaceId((current) => current || results[0]?.id || '')
        })
        .catch((cause: unknown) => {
          if (!active) return

          setWorkspaceError(
              cause instanceof Error
                  ? cause.message
                  : 'Unable to load workspaces.',
          )
        })
        .finally(() => {
          if (active) setIsLoadingWorkspaces(false)
        })

    return () => {
      active = false
    }
  }, [workspaceReloadKey])

  useEffect(() => {
    if (!selectedWorkspaceId) return

    let active = true
    const queryKey = `${selectedWorkspaceId}:${teamReloadKey}`

    getWorkspaceTeam(selectedWorkspaceId)
        .then(({ team: results }) => {
          if (!active) return

          setTeam(results)
          setTeamError('')
          setLoadedTeamQueryKey(queryKey)
        })
        .catch((cause: unknown) => {
          if (!active) return

          setTeamError(
              cause instanceof Error
                  ? cause.message
                  : 'Unable to load team.',
          )
          setLoadedTeamQueryKey(queryKey)
        })

    return () => {
      active = false
    }
  }, [selectedWorkspaceId, teamReloadKey])
    workspaces.find(
        (workspace) => workspace.id === selectedWorkspaceId,
    );

    const teamQueryKey = `${selectedWorkspaceId}:${teamReloadKey}`
    const isLoadingTeam =
      Boolean(selectedWorkspaceId) &&
      loadedTeamQueryKey !== teamQueryKey

  return (
      <main className={styles.page}>
        <header className={styles.header}>
          <div>
            <span className={styles.eyebrow}>WORKSPACE</span>
            <h1>Team</h1>
            <p>Manage your workspace members and their workload.</p>
          </div>

          <Select
              ariaLabel="Select workspace"
              value={selectedWorkspaceId}
              onChange={setSelectedWorkspaceId}
              placeholder="No workspaces"
              disabled={isLoadingWorkspaces || workspaces.length === 0}
              options={workspaces.map((workspace) => ({
                value: workspace.id,
                label: workspace.name,
                icon: Building2,
              }))}
          />
        </header>

        {workspaceError ? (
            <section className={styles.stateCard} role="alert">
              <p>{workspaceError}</p>
              <button
                  type="button"
                  onClick={() => {
                    setIsLoadingWorkspaces(true)
                    setWorkspaceReloadKey((key) => key + 1)
                  }}
              >
                <RotateCw size={15} /> Try again
              </button>
            </section>
        ) : !isLoadingWorkspaces && workspaces.length === 0 ? (
            <section className={styles.stateCard}>
                    <span className={styles.stateIcon}>
                        <Building2 size={22} />
                    </span>
              <h2>Create or join a workspace first</h2>
              <p>
                Your team members will appear here once you have a workspace.
              </p>
            </section>
        ) : (
            <TeamList
                workspaceId={selectedWorkspaceId}
                team={team}
                isLoading={isLoadingWorkspaces || isLoadingTeam}
                error={teamError}
                onRetry={() => setTeamReloadKey((key) => key + 1)}
            />
        )}
      </main>
  )
}

export default TeamPage
