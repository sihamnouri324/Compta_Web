import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, FileText, Users, Menu } from 'lucide-react'
import { searchApi } from '../../services/api'
import { useAuthStore } from '../../context/authStore'
import { useDebounce } from '../../hooks/useApi'

export default function Header({ onMobileMenuToggle }) {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [query,    setQuery]    = useState('')
  const [results,  setResults]  = useState(null)
  const [loading,  setLoading]  = useState(false)
  const [open,     setOpen]     = useState(false)
  const wrapperRef = useRef(null)
  const inputRef   = useRef(null)
  const debounced  = useDebounce(query, 320)

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
      if (e.key === 'Escape') {
        setOpen(false)
        setQuery('')
        inputRef.current?.blur()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Run search when debounced query changes
  useEffect(() => {
    if (!debounced.trim()) { setResults(null); setOpen(false); return }
    setLoading(true)
    searchApi.global(debounced).then(({ data }) => {
      setResults(data.data)
      setOpen(true)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [debounced])

  const clear = () => { setQuery(''); setResults(null); setOpen(false) }

  return (
    <header
      className="sticky top-0 z-30 flex items-center gap-3 px-4 md:px-6 h-14 flex-shrink-0"
      style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}
    >
      {/* Mobile hamburger */}
      <button className="btn-icon md:hidden flex-shrink-0" onClick={onMobileMenuToggle}>
        <Menu size={20} style={{ color: 'var(--text-muted)' }} />
      </button>

      {/* Search bar */}
      <div ref={wrapperRef} className="relative flex-1 max-w-md">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-muted)' }} />
        <input
          ref={inputRef}
          className="form-input pl-9 pr-20 text-sm h-9"
          placeholder="Rechercher… (Ctrl+K)"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => results && setOpen(true)}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {loading && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                 style={{ animation: 'spin 0.8s linear infinite', color: 'var(--primary)' }}>
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.2"/>
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
            </svg>
          )}
          {query && (
            <button onClick={clear} className="p-0.5 rounded" style={{ color: 'var(--text-muted)' }}>
              <X size={13} />
            </button>
          )}
          {!query && (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-xs"
                 style={{ background: 'var(--surface-2)', color: 'var(--text-muted)', border: '1px solid var(--border)', fontFamily: 'monospace' }}>
              ⌘K
            </kbd>
          )}
        </div>

        {/* Dropdown results */}
        {open && results && (
          <div className="absolute top-full left-0 right-0 mt-1.5 card shadow-2xl z-50 p-2 max-h-80 overflow-y-auto"
               style={{ minWidth: 280 }}>
            {results.clients?.length > 0 && (
              <div className="mb-2">
                <p className="text-xs font-semibold px-2 py-1 uppercase tracking-wider"
                   style={{ color: 'var(--text-muted)' }}>Clients</p>
                {results.clients.map(c => (
                  <button
                    key={c.id}
                    onClick={() => { navigate('/clients'); clear() }}
                    className="flex items-center gap-2.5 w-full px-2 py-2 rounded-lg text-sm text-left transition-colors hover:bg-surface-50"
                    style={{ color: 'var(--text)' }}
                  >
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                         style={{ background: 'var(--primary)' }}>{c.name.charAt(0)}</div>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{c.name}</p>
                      {c.email && <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{c.email}</p>}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {results.invoices?.length > 0 && (
              <div>
                <p className="text-xs font-semibold px-2 py-1 uppercase tracking-wider"
                   style={{ color: 'var(--text-muted)' }}>Factures</p>
                {results.invoices.map(inv => (
                  <button
                    key={inv.id}
                    onClick={() => { navigate('/invoices'); clear() }}
                    className="flex items-center gap-2.5 w-full px-2 py-2 rounded-lg text-sm text-left transition-colors hover:bg-surface-50"
                    style={{ color: 'var(--text)' }}
                  >
                    <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
                         style={{ background: 'rgba(67,97,238,0.1)' }}>
                      <FileText size={12} style={{ color: 'var(--primary)' }} />
                    </div>
                    <div>
                      <p className="font-mono font-semibold" style={{ color: 'var(--primary)' }}>{inv.invoice_number}</p>
                      {inv.client && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{inv.client.name}</p>}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {!results.clients?.length && !results.invoices?.length && (
              <div className="text-center py-6">
                <Search size={24} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--text-muted)' }} />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Aucun résultat pour "{query}"</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: user chip */}
      <div className="ml-auto flex items-center gap-3 flex-shrink-0">
        <div className="hidden sm:flex items-center gap-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
               style={{ background: `hsl(${(user?.name?.charCodeAt(0) ?? 65) * 3 % 360}, 65%, 55%)` }}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
            {user?.name?.split(' ')[0]}
          </span>
        </div>
      </div>
    </header>
  )
}
