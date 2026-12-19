import { RotateCw, Users } from 'lucide-react'
import type { TeamMember } from '../types/team.types.ts'
import { Avatar, Badge } from '../../../shared/components'
import styles from './team-list.module.css'

interface TeamListProps {
    team: TeamMember[]
    isLoading: boolean
    error: string
    onRetry: () => void
}

const roleVariants = {
    OWNER: 'success',
    ADMIN: 'info',
    MEMBER: 'default',
} as const

export function TeamList({team, isLoading, error, onRetry,}: TeamListProps) {
    if (isLoading) {
        return (
            <div className={styles.stateCard}>
                Loading team...
            </div>
        )
    }

    if (error) {
        return (
            <section className={styles.stateCard} role="alert">
                <p>{error}</p>
                <button type="button" onClick={onRetry}>
                    <RotateCw size={15} /> Try again
                </button>
            </section>
        )
    }

    if (team.length === 0) {
        return (
            <section className={styles.stateCard}>
                <Users size={24} />
                <h2>No team members found</h2>
                <p>Workspace members will appear here.</p>
            </section>
        )
    }

    return (
        <section className={styles.container}>
            <div className={styles.listHeader}>
                <div>
                    <h2>Workspace members</h2>
                    <p>{team.length} members</p>
                </div>
            </div>

            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                    <tr>
                        <th>Member</th>
                        <th>Role</th>
                        <th>Assigned tasks</th>
                        <th>Current workload</th>
                    </tr>
                    </thead>

                    <tbody>
                    {team.map((member) => (
                        <tr key={member.user.id}>
                            <td>
                                <div className={styles.member}>
                                    <Avatar
                                        firstName={member.user.firstName}
                                        lastName={member.user.lastName}
                                        size="md"
                                    />

                                    <div className={styles.memberInfo}>
                                            <span>
                                                {member.user.firstName} {member.user.lastName}
                                            </span>
                                        <small>@{member.user.username}</small>
                                    </div>
                                </div>
                            </td>

                            <td>
                                <Badge variant={roleVariants[member.role]}>
                                    {member.role}
                                </Badge>
                            </td>

                            <td>{member.workload.total}</td>

                            <td>
                                    <span className={styles.currentWorkload}>
                                        {member.workload.current}
                                    </span>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </section>
    )
}
