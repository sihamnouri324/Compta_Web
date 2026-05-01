import { AlertTriangle, X } from 'lucide-react'
import { useState } from 'react'

// ─── Pagination ───────────────────────────────────────────────────────────────
export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.last_page <= 1) return null

  const { current_page, last_page, total, per_page } = meta
  const from = (current_page - 1) * per_page + 1
  const to   = Math.min(current_page * per_page, total)

  // Build visible page range (max 5 pages shown)
  const getPages = () => {
    const delta = 2
    const range = []
    for (let i = Math.max(1, current_page - delta); i <= Math.min(last_page, current_page + delta); i++) {
      range.push(i)
    }
    return range
  }

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor: 'var(--border)' }}>
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        Affichage <strong>{from}–{to}</strong> sur <strong>{total}</strong> résultats
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(current_page - 1)}
          disabled={current_page === 1}
          className="btn btn-secondary btn-sm disabled:opacity-40"
        >← Préc</button>

        {current_page > 3 && (
          <>
            <button onClick={() => onPageChange(1)} className="btn btn-secondary btn-sm">1</button>
            {current_page > 4 && <span className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>…</span>}
          </>
        )}

        {getPages().map(p => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className="btn btn-sm w-8 h-8 p-0 font-medium transition-all"
            style={p === current_page
              ? { background: 'var(--primary)', color: 'white', border: 'none' }
              : { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)' }
            }
          >{p}</button>
        ))}

        {current_page < last_page - 2 && (
          <>
            {current_page < last_page - 3 && <span className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>…</span>}
            <button onClick={() => onPageChange(last_page)} className="btn btn-secondary btn-sm">{last_page}</button>
          </>
        )}

        <button
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page === last_page}
          className="btn btn-secondary btn-sm disabled:opacity-40"
        >Suiv →</button>
      </div>
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, subtitle, action, actionLabel }) {
  return (
    <div className="text-center py-16 px-4">
      {Icon && (
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
             style={{ background: 'var(--surface-2)' }}>
          <Icon size={28} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
        </div>
      )}
      <p className="text-base font-semibold mb-1" style={{ color: 'var(--text)' }}>{title}</p>
      {subtitle && <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>}
      {action && (
        <button onClick={action} className="btn btn-primary">
          {actionLabel || 'Ajouter'}
        </button>
      )}
    </div>
  )
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────
export function ConfirmDialog({ title, message, confirmLabel = 'Confirmer', onConfirm, onCancel, danger = true }) {
  const [loading, setLoading] = useState(false)

  const handleConfirm = async () => {
    setLoading(true)
    try { await onConfirm() } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="modal" style={{ maxWidth: 400 }}>
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
               style={{ background: danger ? '#fef2f2' : '#f0f9ff' }}>
            <AlertTriangle size={20} style={{ color: danger ? 'var(--danger)' : 'var(--primary)' }} />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-base mb-1" style={{ color: 'var(--text)' }}>{title}</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{message}</p>
          </div>
          <button onClick={onCancel} className="btn-icon flex-shrink-0">
            <X size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>
        <div className="flex gap-3 justify-end mt-6">
          <button onClick={onCancel} className="btn btn-secondary" disabled={loading}>Annuler</button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="btn"
            style={{ background: danger ? 'var(--danger)' : 'var(--primary)', color: 'white' }}
          >
            {loading ? 'Suppression...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
export function StatusBadge({ status }) {
  const labels = {
    paid:      'Payée',
    pending:   'En attente',
    overdue:   'En retard',
    draft:     'Brouillon',
    cancelled: 'Annulée',
    active:    'Actif',
    inactive:  'Inactif',
  }
  return <span className={`badge badge-${status}`}>{labels[status] ?? status}</span>
}

// ─── Skeleton Rows ────────────────────────────────────────────────────────────
export function SkeletonRows({ rows = 5, cols = 5 }) {
  return Array(rows).fill(0).map((_, i) => (
    <tr key={i}>
      {Array(cols).fill(0).map((_, j) => (
        <td key={j}>
          <div className="skeleton h-4 rounded" style={{ width: j === cols - 1 ? '60%' : '85%' }} />
        </td>
      ))}
    </tr>
  ))
}

// ─── Loading Spinner ──────────────────────────────────────────────────────────
export function Spinner({ size = 20 }) {
  return (
    <svg
      width={size} height={size}
      viewBox="0 0 24 24" fill="none"
      style={{ animation: 'spin 0.8s linear infinite', color: 'var(--primary)' }}
    >
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.2" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

// ─── Stats Card ───────────────────────────────────────────────────────────────
export function StatsCard({ label, value, icon: Icon, color = 'var(--primary)', trend, loading }) {
  if (loading) {
    return (
      <div className="metric-card">
        <div className="skeleton h-3 w-20 mb-3 rounded" />
        <div className="skeleton h-8 w-28 rounded" />
      </div>
    )
  }

  return (
    <div className="metric-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="metric-label">{label}</p>
          <p className="metric-value" style={{ color }}>{value}</p>
        </div>
        {Icon && (
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
               style={{ background: `${color}18` }}>
            <Icon size={20} style={{ color }} />
          </div>
        )}
      </div>
      {trend != null && (
        <p className="metric-sub mt-2" style={{ color: trend >= 0 ? '#10b981' : '#ef4444' }}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% vs mois précédent
        </p>
      )}
    </div>
  )
}
