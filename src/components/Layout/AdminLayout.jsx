import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { useTenant } from '../../contexts/TenantContext'
import {
  HomeIcon,
  DocumentTextIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline'

export default function AdminLayout({ children }) {
  const { i18n } = useTranslation()
  const { logout, profile } = useAuth()
  const { tenant } = useTenant()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: HomeIcon },
    { path: '/admin/forms', label: 'Formulários', icon: DocumentTextIcon },
    { path: '/admin/settings', label: 'Configurações', icon: Cog6ToothIcon },
  ]

  const isActive = (path) =>
    path === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(path)

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside
        className="w-64 flex flex-col fixed inset-y-0 left-0 z-30"
        style={{ background: 'linear-gradient(160deg, #1e1b4b 0%, #312e81 50%, #4c1d95 100%)' }}
      >
        {/* Brand */}
        <div className="px-6 py-6 border-b border-white/10">
          {tenant?.logoUrl ? (
            <img src={tenant.logoUrl} alt="Logo" className="h-14 w-full object-contain object-left" />
          ) : (
            <div>
              <p className="text-white font-bold text-lg leading-tight">{tenant?.name || 'Cliente+'}</p>
              <p className="text-indigo-300 text-xs mt-0.5">Pesquisa de Satisfação</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive(path)
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-indigo-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {label}
              {isActive(path) && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-300" />
              )}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-3 py-4 border-t border-white/10 space-y-1">
          <button
            onClick={() => i18n.changeLanguage(i18n.language === 'pt-BR' ? 'en' : 'pt-BR')}
            className="w-full text-left flex items-center gap-2 px-4 py-2 rounded-xl text-xs text-indigo-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            {i18n.language === 'pt-BR' ? '🇺🇸 English' : '🇧🇷 Português'}
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-indigo-200 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5" />
            Sair
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between sticky top-0 z-20">
          <div>
            <p className="text-sm font-semibold text-slate-800">{tenant?.name}</p>
            <p className="text-xs text-slate-400">{profile?.email}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Ativo
          </span>
        </header>

        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
