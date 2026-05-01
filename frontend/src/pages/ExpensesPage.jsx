import { useState, useEffect, useCallback } from 'react'
import { expensesApi } from '../services/api'
import { formatCurrency, formatDate } from '../utils/format'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Trash2, Edit2, Receipt, X, TrendingDown } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const CATEGORY_LABELS = {
  transport:     '🚗 Transport',
  matériel:      '💻 Matériel',
  logiciel:      '📦 Logiciel',
  communication: '📱 Communication',
  repas:         '🍽 Repas',
  formation:     '📚 Formation',
  marketing:     '📣 Marketing',
  loyer:         '🏢 Loyer',
  assurance:     '🛡 Assurance',
  salaires:      '👥 Salaires',
  services:      '⚙️ Services',
  autre:         '📋 Autre',
}

function ExpenseModal({ expense, onClose, onSaved }) {
  const [categories, setCategories] = useState(Object.keys(CATEGORY_LABELS))
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: expense || {
      category: 'transport',
      description: '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      is_deductible: true,
      notes: '',
    }
  })

  const onSubmit = async (data) => {
    try {
      if (expense?.id) {
        await expensesApi.update(expense.id, data)
        toast.success('Dépense mise à jour')
      } else {
        await expensesApi.create(data)
        toast.success('Dépense enregistrée')
      }
      onSaved()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
            {expense ? 'Modifier la dépense' : 'Nouvelle dépense'}
          </h2>
          <button onClick={onClose} className="btn-icon"><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Catégorie *</label>
            <select {...register('category', { required: true })} className="form-input">
              {categories.map(c => (
                <option key={c} value={c}>{CATEGORY_LABELS[c] || c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Description *</label>
            <input {...register('description', { required: 'Description requise' })}
                   className={`form-input ${errors.description ? 'error' : ''}`}
                   placeholder="Description de la dépense..." />
            {errors.description && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Montant (MAD) *</label>
              <input type="number" step="0.01" min="0.01"
                     {...register('amount', { required: 'Montant requis', min: { value: 0.01, message: 'Minimum 0.01' } })}
                     className={`form-input ${errors.amount ? 'error' : ''}`} placeholder="0.00" />
              {errors.amount && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.amount.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Date *</label>
              <input type="date" {...register('date', { required: true })} className="form-input" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" {...register('is_deductible')} id="is_deductible" />
            <label htmlFor="is_deductible" className="text-sm" style={{ color: 'var(--text)' }}>
              Dépense déductible fiscalement
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Notes</label>
            <textarea {...register('notes')} className="form-input" rows={2} placeholder="Notes optionnelles..." />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary">Annuler</button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement...' : expense ? 'Mettre à jour' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([])
  const [meta,     setMeta]     = useState({})
  const [loading,  setLoading]  = useState(true)
  const [filters,  setFilters]  = useState({ category: '', date_from: '', date_to: '', search: '' })
  const [page,     setPage]     = useState(1)
  const [modal,    setModal]    = useState(false)
  const [selected, setSelected] = useState(null)
  const [chartData, setChartData] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await expensesApi.list({ ...filters, page, per_page: 15 })
      setExpenses(data.data)
      setMeta(data.meta)
    } catch {}
    finally { setLoading(false) }
  }, [filters, page])

  useEffect(() => { load() }, [load])

  // Build chart from category totals
  useEffect(() => {
    if (!expenses.length) return
    const totals = {}
    expenses.forEach(e => {
      totals[e.category] = (totals[e.category] || 0) + parseFloat(e.amount)
    })
    setChartData(
      Object.entries(totals)
        .map(([category, total]) => ({ category: CATEGORY_LABELS[category] || category, total: Math.round(total) }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 8)
    )
  }, [expenses])

  const handleDelete = async (expense) => {
    if (!confirm('Supprimer cette dépense ?')) return
    try {
      await expensesApi.delete(expense.id)
      toast.success('Dépense supprimée')
      load()
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  const totalAmount = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0)

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dépenses</h1>
          <p className="page-subtitle">{meta.total || 0} dépenses — {formatCurrency(meta.sum || 0)}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setSelected(null); setModal(true) }}>
          <Plus size={16} /> Nouvelle dépense
        </button>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="card mb-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Dépenses par catégorie</h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="category" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickFormatter={v => `${v/1000}k`} />
              <Tooltip
                formatter={v => [formatCurrency(v), 'Montant']}
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }}
              />
              <Bar dataKey="total" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-3">
          <input className="form-input flex-1 min-w-48 text-sm" placeholder="Rechercher..."
                 value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
          <select className="form-input w-auto text-sm" value={filters.category}
                  onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}>
            <option value="">Toutes catégories</option>
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <input type="date" className="form-input w-auto text-sm" value={filters.date_from}
                 onChange={e => setFilters(f => ({ ...f, date_from: e.target.value }))} />
          <input type="date" className="form-input w-auto text-sm" value={filters.date_to}
                 onChange={e => setFilters(f => ({ ...f, date_to: e.target.value }))} />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Catégorie</th>
                <th>Description</th>
                <th>Date</th>
                <th>Déductible</th>
                <th style={{ textAlign: 'right' }}>Montant</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(6).fill(0).map((_, i) => (
                  <tr key={i}>{Array(6).fill(0).map((_, j) => (
                    <td key={j}><div className="skeleton h-4 rounded" /></td>
                  ))}</tr>
                ))
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-14">
                    <TrendingDown size={36} className="mx-auto mb-3 opacity-20" style={{ color: 'var(--text-muted)' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Aucune dépense trouvée</p>
                    <button className="btn btn-primary mt-4" onClick={() => setModal(true)}>
                      <Plus size={15} /> Ajouter une dépense
                    </button>
                  </td>
                </tr>
              ) : (
                expenses.map(exp => (
                  <tr key={exp.id}>
                    <td>
                      <span className="text-sm">{CATEGORY_LABELS[exp.category] || exp.category}</span>
                    </td>
                    <td>
                      <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                        {exp.description}
                      </span>
                      {exp.notes && (
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{exp.notes}</p>
                      )}
                    </td>
                    <td className="text-sm" style={{ color: 'var(--text-muted)' }}>{formatDate(exp.date)}</td>
                    <td>
                      <span className={`badge ${exp.is_deductible ? 'badge-paid' : 'badge-draft'}`}>
                        {exp.is_deductible ? 'Oui' : 'Non'}
                      </span>
                    </td>
                    <td className="text-right">
                      <span className="text-sm font-bold" style={{ color: 'var(--danger)' }}>
                        {formatCurrency(exp.amount)}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1 justify-end">
                        <button className="btn btn-icon btn-sm"
                                onClick={() => { setSelected(exp); setModal(true) }}>
                          <Edit2 size={14} style={{ color: 'var(--text-muted)' }} />
                        </button>
                        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(exp)}>
                          <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {expenses.length > 0 && (
              <tfoot>
                <tr style={{ background: 'var(--surface-2)' }}>
                  <td colSpan={4} className="text-sm font-semibold px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                    Total ({expenses.length} dépenses affichées)
                  </td>
                  <td className="text-right px-4 py-3">
                    <span className="text-sm font-bold" style={{ color: 'var(--danger)' }}>
                      {formatCurrency(totalAmount)}
                    </span>
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {meta.last_page > 1 && (
          <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid var(--border)' }}>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Page {meta.current_page} / {meta.last_page}
            </p>
            <div className="flex gap-2">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Précédent</button>
              <button className="btn btn-secondary btn-sm" disabled={page === meta.last_page} onClick={() => setPage(p => p + 1)}>Suivant →</button>
            </div>
          </div>
        )}
      </div>

      {modal && (
        <ExpenseModal
          expense={selected}
          onClose={() => { setModal(false); setSelected(null) }}
          onSaved={load}
        />
      )}
    </div>
  )
}
