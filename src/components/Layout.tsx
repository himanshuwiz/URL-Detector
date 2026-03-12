import { Link, useLocation } from 'react-router-dom'
import { Shield, Home, Search, History, BarChart3, Settings, HelpCircle, Mail, FileText, LogOut, LogIn, Crown } from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import { ReactNode } from 'react'
import clsx from 'clsx'
import { useAuth } from '../context/AuthContext'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const { user, logout } = useAuth()

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/analyze', label: 'Analyze', icon: Search },
    { path: '/history', label: 'History', icon: History, protected: true },
    { path: '/dashboard', label: 'Dashboard', icon: BarChart3, protected: true },
    { path: '/email-scanner', label: 'Email', icon: Mail, protected: true },
    { path: '/bulk', label: 'Bulk', icon: FileText, protected: true },
    { path: '/settings', label: 'Settings', icon: Settings },
    { path: '/help', label: 'Help', icon: HelpCircle },
  ]

  const visibleNavItems = navItems.filter(item => !item.protected || user)

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white dark:bg-[#0B0F19] border-b border-neutral-200 dark:border-neutral-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center space-x-2 group">
              <Shield className="w-10 h-10 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform duration-300" />
              <div className="flex flex-col -space-y-1">
                <span className="text-xl font-black text-neutral-900 dark:text-white leading-none tracking-tight">URL</span>
                <span className="text-xl font-black text-neutral-900 dark:text-white leading-none tracking-tight">Detector</span>
              </div>
            </Link>
            <nav className="hidden md:flex space-x-1 items-center">
              {visibleNavItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={clsx(
                      'flex items-center space-x-1 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-300',
                      isActive
                        ? 'bg-blue-50/50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 backdrop-blur-sm'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100/50 dark:hover:bg-neutral-800/50 hover:text-neutral-900 dark:hover:text-neutral-100'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
              <div className="pl-4 ml-2 border-l border-neutral-200 dark:border-neutral-800 flex items-center gap-4">
                {user ? (
                  <div className="flex items-center gap-3">
                    {user.tier === 'free' && (
                      <Link
                        to="/pricing"
                        className="hidden lg:flex items-center gap-2 px-4 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-xl text-sm font-bold transition-all border border-amber-200"
                      >
                        <Crown className="w-4 h-4 fill-amber-700" />
                        Upgrade
                      </Link>
                    )}
                    <div className="flex flex-col items-end">
                      <span className="text-sm font-bold text-neutral-900 dark:text-white truncate max-w-[150px]">
                        {user.username || user.email.split('@')[0]}
                      </span>
                      <span className={clsx(
                        "text-[10px] px-1.5 rounded uppercase font-bold tracking-wider",
                        user.tier === 'pro' ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"
                      )}>
                        {user.tier}
                      </span>
                    </div>
                    <button
                      onClick={logout}
                      className="p-2 text-neutral-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Logout"
                    >
                      <LogOut className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link to="/login" className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-blue-600 dark:hover:text-blue-400">
                      <LogIn className="w-4 h-4" />
                      Sign In
                    </Link>
                    <Link to="/register" className="btn btn-primary px-4 py-1.5 text-sm">
                      Sign Up
                    </Link>
                  </div>
                )}
                <div className="border-l border-neutral-200 dark:border-neutral-800 pl-4 h-6 flex items-center">
                  <ThemeToggle />
                </div>
              </div>
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="bg-white dark:bg-[#0B0F19] border-t border-neutral-200 dark:border-neutral-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-neutral-500 dark:text-neutral-400">
            © 2026 URL Phishing Detector. ML-powered link analysis for your safety.
          </p>
        </div>
      </footer>
    </div>
  )
}

