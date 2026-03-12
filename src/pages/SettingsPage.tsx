import { useState } from 'react'
import { Save, Moon, Sun } from 'lucide-react'
import Toast, { type ToastType } from '../components/Toast'

export default function SettingsPage() {
  const [apiKey, setApiKey] = useState(localStorage.getItem('api_key') || '')
  const [storeUrls, setStoreUrls] = useState(localStorage.getItem('store_urls') === 'true')
  const [dataSharing, setDataSharing] = useState(localStorage.getItem('data_sharing') === 'true')
  const [theme, setTheme] = useState<'light' | 'dark'>(localStorage.getItem('theme') as 'light' | 'dark' || 'light')
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)

  const handleSave = () => {
    localStorage.setItem('api_key', apiKey)
    localStorage.setItem('store_urls', storeUrls.toString())
    localStorage.setItem('data_sharing', dataSharing.toString())
    localStorage.setItem('theme', theme)
    setToast({ message: 'Settings saved successfully', type: 'success' })
  }

  const handleThemeToggle = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    document.documentElement.classList.toggle('dark', newTheme === 'dark')
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-8">Settings</h1>

      <div className="space-y-6">
        {/* API Key */}
        <div className="glass-card">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">API Configuration</h2>
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
              API Key (Optional)
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your API key"
              className="input dark:bg-neutral-800/50 dark:text-white dark:border-neutral-700"
            />
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              If you have a user-specific API key, enter it here for authenticated requests.
            </p>
          </div>
        </div>

        {/* Privacy Settings */}
        <div className="glass-card">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Privacy & Data</h2>
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={storeUrls}
                onChange={(e) => setStoreUrls(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 bg-transparent border-neutral-300 dark:border-neutral-700"
              />
              <div>
                <span className="text-sm font-medium text-neutral-900 dark:text-white">Store analyzed URLs</span>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Save URLs in your analysis history for future reference.
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={dataSharing}
                onChange={(e) => setDataSharing(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 bg-transparent border-neutral-300 dark:border-neutral-700"
              />
              <div>
                <span className="text-sm font-medium text-neutral-900 dark:text-white">
                  Opt-in to data sharing for model improvement
                </span>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Help improve the ML model by sharing anonymized analysis data.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Appearance */}
        <div className="glass-card">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Appearance</h2>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-neutral-900 dark:text-white">Theme</span>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Switch between light and dark mode</p>
            </div>
            <button
              onClick={handleThemeToggle}
              className="btn btn-secondary flex items-center gap-2"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            </button>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button onClick={handleSave} className="btn btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            Save Settings
          </button>
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

