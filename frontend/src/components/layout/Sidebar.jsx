import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../context/authStore'
import toast from 'react-hot-toast'
import {
  LayoutDashboard, Users, FileText, Receipt,
  LogOut, User, Moon, Sun, ChevronRight, X, ScanLine
} from 'lucide-react'
import { useState, useEffect } from 'react'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Tableau de bord', exact: true },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/invoices', icon: FileText, label: 'Factures' },
  { to: '/expenses', icon: Receipt, label: 'Depenses' },
  { to: '/smart-scans', icon: ScanLine, label: 'SmartComptaScan' },
]

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  const toggleDark = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('theme', next ? 'dark' : 'light')
  }

  useEffect(() => {
    if (localStorage.getItem('theme') === 'dark') {
      setDark(true)
      document.documentElement.classList.add('dark')
    }
  }, [])

  const handleLogout = async () => {
    await logout()
    toast.success('Deconnexion reussie')
    navigate('/login')
  }

  const avatarColor = `hsl(${(user?.name?.charCodeAt(0) ?? 65) * 3 % 360}, 65%, 55%)`

  return (
    <>
      <aside
        className="fixed left-0 top-0 h-full z-50 flex flex-col transition-all duration-300 hidden md:flex"
        style={{
          width: collapsed ? '60px' : 'var(--sidebar-w)',
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
        }}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggle={onToggle}
          dark={dark}
          toggleDark={toggleDark}
          handleLogout={handleLogout}
          user={user}
          avatarColor={avatarColor}
          showClose={false}
        />
      </aside>

      <aside
        className="fixed left-0 top-0 h-full z-50 flex flex-col md:hidden transition-transform duration-300"
        style={{
          width: 'var(--sidebar-w)',
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
        }}
      >
        <SidebarContent
          collapsed={false}
          onToggle={onMobileClose}
          dark={dark}
          toggleDark={toggleDark}
          handleLogout={handleLogout}
          user={user}
          avatarColor={avatarColor}
          showClose={true}
          onClose={onMobileClose}
        />
      </aside>
    </>
  )
}

function SidebarContent({ collapsed, onToggle, dark, toggleDark, handleLogout, user, avatarColor, showClose, onClose }) {
  return (
    <>
      <div className="flex items-center h-16 px-4 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
        {!collapsed && (
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ background: 'var(--primary)' }}>C</div>
            <span className="font-bold text-sm tracking-tight truncate" style={{ color: 'var(--text)' }}>
              COMPTA<span style={{ color: 'var(--primary)' }}>Web</span>
            </span>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold mx-auto" style={{ background: 'var(--primary)' }}>C</div>
        )}
        {showClose ? (
          <button onClick={onClose} className="btn-icon ml-auto">
            <X size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
        ) : !collapsed && (
          <button onClick={onToggle} className="btn-icon ml-auto" title="Reduire">
            <ChevronRight size={16} style={{
              color: 'var(--text-muted)',
              transform: 'rotate(180deg)',
              transition: 'transform 0.3s',
            }} />
          </button>
        )}
        {collapsed && (
          <button onClick={onToggle} className="btn-icon absolute right-1 top-4" title="Agrandir">
            <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
        )}
      </div>

      <nav className="flex-1 p-2 overflow-y-auto space-y-0.5">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${isActive ? '' : 'hover:opacity-100'}`
            }
            style={({ isActive }) => ({
              color: isActive ? 'var(--primary)' : 'var(--text-muted)',
              background: isActive ? 'rgba(67,97,238,0.08)' : 'transparent',
              opacity: isActive ? 1 : 0.85,
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={18} style={{ flexShrink: 0, color: isActive ? 'var(--primary)' : 'var(--text-muted)' }} />
                {!collapsed && <span>{label}</span>}
                {!collapsed && isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: 'var(--primary)' }} />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-2 space-y-0.5 flex-shrink-0" style={{ borderTop: '1px solid var(--border)' }}>
        <button
          onClick={toggleDark}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-all hover:opacity-100"
          style={{ color: 'var(--text-muted)', opacity: 0.8 }}
          title={collapsed ? (dark ? 'Mode clair' : 'Mode sombre') : undefined}
        >
          {dark ? <Sun size={18} style={{ flexShrink: 0 }} /> : <Moon size={18} style={{ flexShrink: 0 }} />}
          {!collapsed && <span>{dark ? 'Mode clair' : 'Mode sombre'}</span>}
        </button>

        <NavLink
          to="/profile"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all hover:opacity-100"
          style={{ color: 'var(--text-muted)', opacity: 0.8 }}
          title={collapsed ? 'Profil' : undefined}
        >
          <User size={18} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Mon profil</span>}
        </NavLink>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
          style={{ color: '#ef4444' }}
          title={collapsed ? 'Deconnexion' : undefined}
        >
          <LogOut size={18} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Deconnexion</span>}
        </button>

        {!collapsed && user && (
          <div className="flex items-center gap-2.5 px-3 py-2.5 mt-1 rounded-xl" style={{ background: 'var(--surface-2)' }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: avatarColor }}>
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>{user.name}</p>
              <p className="text-xs truncate capitalize" style={{ color: 'var(--text-muted)' }}>{user.role}</p>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
