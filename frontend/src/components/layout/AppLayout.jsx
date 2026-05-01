import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'

export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const location = useLocation()

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname])

  // Restore collapsed preference
  useEffect(() => {
    const saved = localStorage.getItem('sidebar-collapsed')
    if (saved === 'true') setSidebarCollapsed(true)
  }, [])

  const toggleCollapsed = () => {
    const next = !sidebarCollapsed
    setSidebarCollapsed(next)
    localStorage.setItem('sidebar-collapsed', String(next))
  }

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }}
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={toggleCollapsed}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main */}
      <main
        className="flex flex-col min-h-screen transition-all duration-300"
        style={{
          marginLeft: window.innerWidth < 768 ? 0 : (sidebarCollapsed ? '60px' : 'var(--sidebar-w)'),
        }}
      >
        <Header onMobileMenuToggle={() => setMobileSidebarOpen(o => !o)} />
        <div className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </div>
        <footer className="py-4 text-center text-xs" style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
          COMPTAWeb © {new Date().getFullYear()} — Système de gestion comptable
        </footer>
      </main>
    </div>
  )
}
