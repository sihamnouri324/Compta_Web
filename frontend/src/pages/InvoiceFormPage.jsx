import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { invoicesApi, clientsApi } from '../services/api'
import { formatCurrency, calcTotals } from '../utils/format'
import toast from 'react-hot-toast'
import { Plus, Trash2, ArrowLeft, Save, FileText } from 'lucide-react'

const EMPTY_ITEM = { description: '', quantity: 1, unit_price: 0 }

const TVA_OPTIONS = [0, 7, 10, 14, 20]

export default function InvoiceFormPage() {
  const { id }       = useParams()
  const navigate     = useNavigate()
  const isEdit       = !!id
  const [clients, setClients]   = useState([])
  const [saving,  setSaving]    = useState(false)
  const [totals,  setTotals]    = useState({ totalHt: 0, tvaAmount: 0, totalTtc: 0 })

  const { register, control, handleSubmit, watch, setValue, reset,
          formState: { errors } } = useForm({
    defaultValues: {
      client_id:     '',
      date:          new Date().toISOString().split('T')[0],
      due_date:      '',
      status:        'draft',
      tva_rate:      20,
      notes:         '',
      payment_terms: '',
      items:         [{ ...EMPTY_ITEM }],
    }
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const watchItems   = watch('items')
  const watchTvaRate = watch('tva_rate')

  // Auto-recalc totals
  useEffect(() => {
    setTotals(calcTotals(watchItems || [], watchTvaRate))
  }, [watchItems, watchTvaRate])

  // Load clients
  useEffect(() => {
    clientsApi.list({ per_page: 100 }).then(({ data }) => setClients(data.data))
  }, [])

  // Load invoice for edit
  useEffect(() => {
    if (!isEdit) return
    invoicesApi.get(id).then(({ data }) => {
      const inv = data.data
      reset({
        client_id:     inv.client_id,
        date:          inv.date,
        due_date:      inv.due_date || '',
        status:        inv.status,
        tva_rate:      inv.tva_rate,
        notes:         inv.notes || '',
        payment_terms: inv.payment_terms || '',
        items: inv.items?.length ? inv.items.map(it => ({
          description: it.description,
          quantity:    it.quantity,
          unit_price:  it.unit_price,
        })) : [{ ...EMPTY_ITEM }],
      })
    }).catch(() => { toast.error('Facture introuvable'); navigate('/invoices') })
  }, [id])

  const onSubmit = async (formData) => {
    setSaving(true)
    try {
      if (isEdit) {
        await invoicesApi.update(id, formData)
        toast.success('Facture mise à jour ✓')
      } else {
        await invoicesApi.create(formData)
        toast.success('Facture créée ✓')
      }
      navigate('/invoices')
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de l\'enregistrement'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const lineTotal = (item) => {
    const q = parseFloat(item.quantity) || 0
    const p = parseFloat(item.unit_price) || 0
    return q * p
  }

  return (
    <div className="animate-fade-in max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/invoices')} className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Retour
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Modifier la facture' : 'Nouvelle facture'}</h1>
          <p className="page-subtitle">{isEdit ? `Édition de ${id}` : 'Créez une nouvelle facture'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Main form */}
          <div className="lg:col-span-2 space-y-6">

            {/* Client & Date */}
            <div className="card">
              <h2 className="font-semibold text-sm mb-4" style={{ color: 'var(--text)' }}>
                Informations de facturation
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Client *</label>
                  <select {...register('client_id', { required: 'Client requis' })}
                          className={`form-input ${errors.client_id ? 'error' : ''}`}>
                    <option value="">Sélectionner un client...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  {errors.client_id && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.client_id.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Date d'émission *</label>
                  <input type="date" {...register('date', { required: 'Date requise' })}
                         className={`form-input ${errors.date ? 'error' : ''}`} />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Date d'échéance</label>
                  <input type="date" {...register('due_date')} className="form-input" />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Statut</label>
                  <select {...register('status')} className="form-input">
                    <option value="draft">Brouillon</option>
                    <option value="pending">En attente</option>
                    <option value="paid">Payée</option>
                    <option value="overdue">En retard</option>
                    <option value="cancelled">Annulée</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Taux TVA (%)</label>
                  <select {...register('tva_rate', { valueAsNumber: true })} className="form-input">
                    {TVA_OPTIONS.map(r => <option key={r} value={r}>{r}%</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Conditions de paiement</label>
                  <input {...register('payment_terms')} className="form-input" placeholder="ex: 30 jours net" />
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-sm" style={{ color: 'var(--text)' }}>Articles / Prestations</h2>
                <button type="button" className="btn btn-secondary btn-sm"
                        onClick={() => append({ ...EMPTY_ITEM })}>
                  <Plus size={14} /> Ajouter une ligne
                </button>
              </div>

              {/* Header row */}
              <div className="grid gap-2 mb-2" style={{ gridTemplateColumns: '1fr 80px 100px 90px 32px' }}>
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Description</span>
                <span className="text-xs font-medium text-center" style={{ color: 'var(--text-muted)' }}>Qté</span>
                <span className="text-xs font-medium text-center" style={{ color: 'var(--text-muted)' }}>Prix unit.</span>
                <span className="text-xs font-medium text-right" style={{ color: 'var(--text-muted)' }}>Total</span>
                <span />
              </div>

              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="grid gap-2 items-center p-2 rounded-lg transition-colors"
                       style={{ gridTemplateColumns: '1fr 80px 100px 90px 32px', background: 'var(--surface-2)' }}>
                    <input
                      {...register(`items.${index}.description`, { required: true })}
                      className={`form-input text-sm ${errors.items?.[index]?.description ? 'error' : ''}`}
                      placeholder="Description du service..."
                    />
                    <input
                      {...register(`items.${index}.quantity`, { required: true, min: 0.01, valueAsNumber: true })}
                      type="number" step="0.01" min="0.01"
                      className="form-input text-sm text-center"
                    />
                    <input
                      {...register(`items.${index}.unit_price`, { required: true, min: 0, valueAsNumber: true })}
                      type="number" step="0.01" min="0"
                      className="form-input text-sm text-right"
                    />
                    <div className="text-right">
                      <span className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>
                        {lineTotal(watchItems?.[index] || {}).toFixed(2)}
                      </span>
                    </div>
                    <button type="button" onClick={() => fields.length > 1 && remove(index)}
                            disabled={fields.length === 1} className="btn btn-icon btn-sm"
                            style={{ color: fields.length === 1 ? 'var(--border)' : 'var(--danger)' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="card">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Notes / Conditions</label>
              <textarea {...register('notes')} className="form-input" rows={3}
                        placeholder="Notes pour le client, conditions de paiement..." />
            </div>
          </div>

          {/* Sidebar — Totals & Actions */}
          <div className="space-y-4">
            {/* Totals Card */}
            <div className="card sticky top-24">
              <h2 className="font-semibold text-sm mb-4" style={{ color: 'var(--text)' }}>Récapitulatif</h2>

              <div className="space-y-3">
                <div className="flex justify-between items-center py-2" style={{ borderBottom: '1px solid var(--border)' }}>
                  <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Sous-total HT</span>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                    {formatCurrency(totals.totalHt)}
                  </span>
                </div>

                <div className="flex justify-between items-center py-2" style={{ borderBottom: '1px solid var(--border)' }}>
                  <span className="text-sm" style={{ color: 'var(--text-muted)' }}>TVA ({watchTvaRate}%)</span>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                    {formatCurrency(totals.tvaAmount)}
                  </span>
                </div>

                <div className="flex justify-between items-center py-3 rounded-xl px-3"
                     style={{ background: 'rgba(67,97,238,0.08)' }}>
                  <span className="text-sm font-bold" style={{ color: 'var(--primary)' }}>Total TTC</span>
                  <span className="text-xl font-bold" style={{ color: 'var(--primary)' }}>
                    {formatCurrency(totals.totalTtc)}
                  </span>
                </div>
              </div>

              <div className="mt-4 text-xs p-3 rounded-lg" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
                📌 TTC = HT + (HT × TVA / 100)
              </div>

              <div className="flex flex-col gap-2 mt-6">
                <button type="submit" className="btn btn-primary w-full" disabled={saving}>
                  <Save size={16} />
                  {saving ? 'Enregistrement...' : isEdit ? 'Mettre à jour' : 'Créer la facture'}
                </button>
                <button type="button" className="btn btn-secondary w-full"
                        onClick={() => navigate('/invoices')}>
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
