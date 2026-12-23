import { useState } from 'react'
import { DangerZoneSettings, ProfileSettings, SecuritySettings } from '../../features/settings/components'
import './settings-page.css'

type SettingsTab = 'profile' | 'security' | 'danger'

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')

  return (
      <div className="settings-page">
        <div className="settings-page__header">
          <h1>Settings</h1>
          <p>Manage your account and workspaces.</p>
        </div>

        <nav className="settings-page__tabs">
          <button
              type="button"
              className={activeTab === 'profile' ? 'active' : ''}
              onClick={() => setActiveTab('profile')}
          >
            Profile
          </button>

          <button
              type="button"
              className={activeTab === 'security' ? 'active' : ''}
              onClick={() => setActiveTab('security')}
          >
            Security
          </button>
          <button
            type="button"
            className={activeTab === 'danger' ? 'active danger' : 'danger'}
            onClick={() => setActiveTab('danger')}
          >
            Danger zone
          </button>
        </nav>

          <div className="settings-page__content">
              {activeTab === 'profile' && <ProfileSettings />}
              {activeTab === 'security' && <SecuritySettings />}
              {activeTab === 'danger' && <DangerZoneSettings />}
          </div>
      </div>
  )
}
