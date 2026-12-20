import { useState } from 'react'
import {ProfileSettings, SecuritySettings} from "../../features/settings/components";
import './settings-page.css'

type SettingsTab = 'profile' | 'security'

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')

  return (
      <div className="settings-page">
        <div className="settings-page__header">
          <h1>Settings</h1>
          <p>Manage your personal account settings.</p>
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
        </nav>

          <div className="settings-page__content">
              {activeTab === 'profile' && <ProfileSettings />}
              {activeTab === 'security' && <SecuritySettings />}
          </div>
      </div>
  )
}