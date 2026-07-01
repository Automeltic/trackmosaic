import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  return (
    <div className="h-full overflow-auto">
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Settings</h1>

        <div className="flex gap-6">
          <div className="w-48">
            <nav className="space-y-1">
              {[
                { id: 'profile', label: 'Profile' },
                { id: 'teams', label: 'Teams' },
                { id: 'integrations', label: 'Integrations' },
                { id: 'api', label: 'API' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-400 hover:bg-surface-hover'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex-1">
            {activeTab === 'profile' && (
              <div className="card p-6">
                <h2 className="text-lg font-semibold mb-4">Profile Settings</h2>

                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-full bg-primary-500 flex items-center justify-center text-2xl font-medium">
                    {user?.displayName?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div>
                    <h3 className="font-semibold">{user?.displayName || 'User'}</h3>
                    <p className="text-sm text-gray-400">{user?.email}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="label">Display Name</label>
                    <input
                      type="text"
                      defaultValue={user?.displayName}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Email</label>
                    <input
                      type="email"
                      defaultValue={user?.email}
                      className="input"
                      disabled
                    />
                  </div>

                  <div>
                    <label className="label">Avatar URL</label>
                    <input
                      type="url"
                      placeholder="https://example.com/avatar.jpg"
                      className="input"
                    />
                  </div>

                  <button className="btn-primary">Save Changes</button>
                </div>
              </div>
            )}

            {activeTab === 'teams' && (
              <div className="card p-6">
                <h2 className="text-lg font-semibold mb-4">Team Management</h2>
                <p className="text-gray-400">
                  Manage your teams and team members.
                </p>
              </div>
            )}

            {activeTab === 'integrations' && (
              <div className="card p-6">
                <h2 className="text-lg font-semibold mb-4">Integrations</h2>

                <div className="space-y-4">
                  {[
                    { name: 'GitHub', icon: '🐙', description: 'Sync issues and pull requests' },
                    { name: 'Slack', icon: '💬', description: 'Post updates and receive commands' },
                    { name: 'Jira', icon: '📋', description: 'Bidirectional issue sync' },
                  ].map((integration) => (
                    <div
                      key={integration.name}
                      className="flex items-center justify-between p-4 bg-surface-hover rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{integration.icon}</span>
                        <div>
                          <h3 className="font-medium">{integration.name}</h3>
                          <p className="text-sm text-gray-400">{integration.description}</p>
                        </div>
                      </div>
                      <button className="btn-secondary text-sm">
                        Connect
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'api' && (
              <div className="card p-6">
                <h2 className="text-lg font-semibold mb-4">API Access</h2>
                <p className="text-gray-400 mb-4">
                  Use these API credentials to integrate with external tools.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="label">API Key</label>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        value="sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                        className="input font-mono"
                        readOnly
                      />
                      <button className="btn-secondary">Regenerate</button>
                    </div>
                  </div>

                  <div>
                    <label className="label">GraphQL Endpoint</label>
                    <code className="block p-3 bg-background rounded-lg text-sm font-mono">
                      http://localhost:3001/graphql
                    </code>
                  </div>

                  <div>
                    <label className="label">WebSocket Endpoint</label>
                    <code className="block p-3 bg-background rounded-lg text-sm font-mono">
                      ws://localhost:3001
                    </code>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
