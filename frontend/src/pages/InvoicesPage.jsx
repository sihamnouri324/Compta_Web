import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { invoicesApi } from '../services/api'
import { formatCurrency, formatDate, statusBadge } from '../utils/format'
import toast from 'react-hot-toast'
import { Plus, FileText, Download, Edit2, Trash2, ChevronDown, Sheet } from 'lucide-react'

const STATUSES = [
  { value: '', label: 'Tous' },
  { value: 'draft', label: 'Brouillon' },
  { value: 'pending', label: 'En attente' },
  { value: 'paid', label: 'Payee' },
  { value: 'overdue', label: 'En retard' },
  { value: 'cancelled', label: 'Annulee' },
]

function StatusDropdown({ invoiceId, current, onChange }) {
  const [open, setOpen] = useState(false)
  const statuses = ['draft', 'pending', 'paid', 'overdue', 'cancelled']

  return (
    <div className="relative">
      <button
        onClick={e => { e.stopPropagation(); setOpen(o => !o) }}
        className="flex items-center gap-1"
      >
        <span className={`badge badge-${current}`}>{statusBadge(current).label}</span>
        <ChevronDown size={12} style={{ color: 'var(--text-muted)' }} />
      </button>
      {open && (
        <div className="absolute z-50 top-full left-0 mt-1 card shadow-xl py-1 min-w-32" onClick={e => e.stopPropagation()}>
          {statuses.map(s => (
            <button
              key={s}
              onClick={() => { onChange(invoiceId, s); setOpen(false) }}
              className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs hover:bg-surface-50 transition-colors ${s === current ? 'font-semibold' : ''}`}
              style={{ color: 'var(--text)' }}
            >
              <span className={`badge badge-${s}`}>{statusBadge(s).label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function InvoicesPage() {
  const navigate = useNavigate()
  const [invoices, setInvoices] = useState([])
  const [meta, setMeta] = useState({})
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ search: '', status: '', date_from: '', date_to: '' })
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await invoicesApi.list({ ...filters, page, per_page: 15 })
      setInvoices(data.data)
      setMeta(data.meta)
    } catch {}
    finally { setLoading(false) }
  }, [filters, page])

  useEffect(() => { load() }, [load])

  const handleFilter = (key, val) => {
    setFilters(f => ({ ...f, [key]: val }))
    setPage(1)
  }

  const handleDelete = async (inv) => {
    if (!confirm(`Supprimer la facture ${inv.invoice_number} ?`)) return
    try {
      await invoicesApi.delete(inv.id)
      toast.success('Facture supprimee')
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    }
  }

  const handleStatusChange = async (id, status) => {
    try {
      await invoicesApi.updateStatus(id, status)
      toast.success('Statut mis a jour')
      setInvoices(invs => invs.map(i => i.id === id ? { ...i, status } : i))
    } catch {
      toast.error('Erreur lors de la mise a jour')
    }
  }

  const triggerDownload = (data, type, filename) => {
    const url = URL.createObjectURL(new Blob([data], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadPdf = async (inv) => {
    try {
      const { data } = await invoicesApi.downloadPdf(inv.id)
      triggerDownload(data, 'application/pdf', `${inv.invoice_number}.pdf`)
      toast.success('PDF telecharge')
    } catch {
      toast.error('Erreur lors du telechargement')
    }
  }

  const handleDownloadExcel = async (inv) => {
    try {
      const { data } = await invoicesApi.downloadExcel(inv.id)
      triggerDownload(data, 'application/vnd.ms-excel', `${inv.invoice_number}.xls`)
      toast.success('Excel telecharge')
    } catch {
      toast.error('Erreur lors du telechargement Excel')
    }
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Factures</h1>
          <p className="page-subtitle">{meta.total || 0} factures au total</p>
        </div>
        <Link to="/invoices/new" className="btn btn-primary">
          <Plus size={16} /> Nouvelle facture
        </Link>
      </div>

      <div className="card mb-6">
        <div className="flex flex-wrap gap-3">
          <input
            className="form-input flex-1 min-w-48 text-sm"
            placeholder="Rechercher par numero ou client..."
            value={filters.search}
            onChange={e => handleFilter('search', e.target.value)}
          />
          <select className="form-input w-auto text-sm" value={filters.status} onChange={e => handleFilter('status', e.target.value)}>
            {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <input type="date" className="form-input w-auto text-sm" value={filters.date_from} onChange={e => handleFilter('date_from', e.target.value)} />
          <input type="date" className="form-input w-auto text-sm" value={filters.date_to} onChange={e => handleFilter('date_to', e.target.value)} />
          {(filters.search || filters.status || filters.date_from || filters.date_to) && (
            <button className="btn btn-secondary btn-sm" onClick={() => { setFilters({ search: '', status: '', date_from: '', date_to: '' }); setPage(1) }}>
              Effacer
            </button>
          )}
        </div>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Numero</th>
                <th>Client</th>
                <th>Date</th>
                <th>Echeance</th>
                <th>Statut</th>
                <th>HT</th>
                <th>TVA</th>
                <th style={{ textAlign: 'right' }}>TTC</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(8).fill(0).map((_, i) => (
                  <tr key={i}>
                    {Array(9).fill(0).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 rounded" style={{ width: j === 8 ? 60 : '80%' }} /></td>
                    ))}
                  </tr>
                ))
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-16">
                    <FileText size={36} className="mx-auto mb-3 opacity-20" style={{ color: 'var(--text-muted)' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Aucune facture trouvee</p>
                    <Link to="/invoices/new" className="btn btn-primary mt-4 inline-flex">
                      <Plus size={15} /> Creer une facture
                    </Link>
                  </td>
                </tr>
              ) : (
                invoices.map(inv => (
                  <tr key={inv.id}>
                    <td>
                      <span className="font-mono text-xs font-semibold" style={{ color: 'var(--primary)' }}>
                        {inv.invoice_number}
                      </span>
                    </td>
                    <td>
                      <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                        {inv.client?.name || '-'}
                      </span>
                    </td>
                    <td className="text-sm" style={{ color: 'var(--text-muted)' }}>{formatDate(inv.date)}</td>
                    <td className="text-sm" style={{ color: inv.status === 'overdue' ? 'var(--danger)' : 'var(--text-muted)' }}>
                      {formatDate(inv.due_date)}
                    </td>
                    <td>
                      <StatusDropdown invoiceId={inv.id} current={inv.status} onChange={handleStatusChange} />
                    </td>
                    <td className="text-sm" style={{ color: 'var(--text-muted)' }}>{formatCurrency(inv.total_ht)}</td>
                    <td className="text-sm" style={{ color: 'var(--text-muted)' }}>{inv.tva_rate}%</td>
                    <td className="text-right">
                      <span className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                        {formatCurrency(inv.total_ttc)}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-1 justify-end">
                        <button className="btn btn-icon btn-sm" title="Modifier" onClick={() => navigate(`/invoices/${inv.id}/edit`)}>
                          <Edit2 size={14} style={{ color: 'var(--text-muted)' }} />
                        </button>
                        <button className="btn btn-icon btn-sm" title="Telecharger PDF" onClick={() => handleDownloadPdf(inv)}>
                          <Download size={14} style={{ color: 'var(--text-muted)' }} />
                        </button>
                        <button className="btn btn-icon btn-sm" title="Telecharger Excel" onClick={() => handleDownloadExcel(inv)}>
                          <Sheet size={14} style={{ color: 'var(--text-muted)' }} />
                        </button>
                        <button className="btn btn-icon btn-sm" title="Supprimer" onClick={() => handleDelete(inv)}>
                          <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta.last_page > 1 && (
          <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid var(--border)' }}>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Page {meta.current_page} sur {meta.last_page} - {meta.total} resultats
            </p>
            <div className="flex gap-2">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Precedent</button>
              <button className="btn btn-secondary btn-sm" disabled={page === meta.last_page} onClick={() => setPage(p => p + 1)}>Suivant</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
