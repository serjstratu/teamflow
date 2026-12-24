import type { WorkspaceMember } from '@/features/workspaces/types/workspace.types.ts'

import shared from '../../workspace-shared.module.css'
import styles from './workspace-members.module.css'

interface WorkspaceMembersProps {
  members: WorkspaceMember[]
}

export function WorkspaceMembers({ members }: WorkspaceMembersProps) {
  return (
    <section
      className={shared.panel}
      aria-labelledby="workspace-members-title"
      data-testid="workspace-members"
    >
      <div className={shared.panelHeading}>
        <div>
          <h2 id="workspace-members-title">Workspace members</h2>
          <p>People who currently have access to this workspace.</p>
        </div>
        <span className={shared.count}>{members.length}</span>
      </div>

      {members.length > 0 ? (
        <ul className={styles.memberList}>
          {members.map(({ id, role, user }) => (
            <li className={styles.memberRow} key={id} data-testid="workspace-member-row">
              <div className={styles.memberAvatar} aria-hidden="true">
                {user.firstName.charAt(0)}
                {user.lastName.charAt(0)}
              </div>
              <div className={styles.memberIdentity}>
                <strong>
                  {user.firstName} {user.lastName}
                </strong>
                <span>@{user.username}</span>
              </div>
              <span className={styles.memberRole}>{role}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={shared.empty}>No members to display.</p>
      )}
    </section>
  )
}
