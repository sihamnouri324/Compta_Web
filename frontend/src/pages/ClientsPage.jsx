import { useState, useEffect, useCallback } from 'react'
import { clientsApi } from '../services/api'
import { formatCurrency, formatDate } from '../utils/format'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Search, Edit2, Trash2, Eye, X, User, Mail, Phone, MapPin } from 'lucide-react'

const EMPTY_FORM = { name: '', email: '', phone: '', address: '', city: '', country: 'Morocco', tax_number: '', notes: '', is_active: true }

function ClientModal({ client, onClose, onSaved }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    defaultValues: client || EMPTY_FORM
  })

  const onSubmit = async (data) => {
    try {
      if (client?.id) {
        await clientsApi.update(client.id, data)
        toast.success('Client mis à jour')
      } else {
        await clientsApi.create(data)
        toast.success('Client créé')
      }
      onSaved()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
            {client ? 'Modifier le client' : 'Nouveau client'}
          </h2>
          <button onClick={onClose} className="btn-icon"><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Nom *</label>
              <input {...register('name', { required: 'Nom requis' })}
                     className={`form-input ${errors.name ? 'error' : ''}`} placeholder="Acme Corporation" />
              {errors.name && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Email</label>
              <input {...register('email', { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Email invalide' } })}
                     className={`form-input ${errors.email ? 'error' : ''}`} placeholder="contact@client.com" type="email" />
              {errors.email && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Téléphone</label>
              <input {...register('phone')} className="form-input" placeholder="+212 6XX XXX XXX" />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Adresse</label>
              <input {...register('address')} className="form-input" placeholder="123 Rue Mohammed V" />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Ville</label>
              <input {...register('city')} className="form-input" placeholder="Casablanca" />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Pays</label>
              <input {...register('country')} className="form-input" placeholder="Morocco" />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>N° IF / ICE</label>
              <input {...register('tax_number')} className="form-input" placeholder="IF: XXXXXXX" />
            </div>

            <div className="flex items-center gap-2 pt-4">
              <input type="checkbox" {...register('is_active')} id="is_active" className="rounded" />
              <label htmlFor="is_active" className="text-sm" style={{ color: 'var(--text)' }}>Client actif</label>
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Notes</label>
              <textarea {...register('notes')} className="form-input" rows={2} placeholder="Notes internes..." />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary">Annuler</button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement...' : client ? 'Mettre à jour' : 'Créer le client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ClientDetailModal({ client, onClose, onEdit }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
                 style={{ background: 'var(--primary)' }}>
              {client.name.charAt(0)}
            </div>
            <div>
              <h2 className="font-bold text-lg" style={{ color: 'var(--text)' }}>{client.name}</h2>
              <span className={`badge ${client.is_active ? 'badge-paid' : 'badge-cancelled'}`}>
                {client.is_active ? 'Actif' : 'Inactif'}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon"><X size={18} /></button>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {client.email && (
            <div className="flex items-center gap-2">
              <Mail size={16} style={{ color: 'var(--primary)' }} />
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Email</p>
                <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>{client.email}</p>
              </div>
            </div>
          )}
          {client.phone && (
            <div className="flex items-center gap-2">
              <Phone size={16} style={{ color: 'var(--primary)' }} />
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Téléphone</p>
                <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>{client.phone}</p>
              </div>
            </div>
          )}
          {(client.address || client.city) && (
            <div className="flex items-center gap-2 col-span-2">
              <MapPin size={16} style={{ color: 'var(--primary)' }} />
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Adresse</p>
                <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                  {[client.address, client.city, client.country].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 p-4 rounded-xl mb-6" style={{ background: 'var(--surface-2)' }}>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total facturé</p>
            <p className="text-lg font-bold" style={{ color: 'var(--primary)' }}>
              {formatCurrency(client.invoices_sum_total_ttc || 0)}
            </p>
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Nombre de factures</p>
            <p className="text-lg font-bold" style={{ color: 'var(--text)' }}>{client.invoices_count || 0}</p>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => { onClose(); onEdit(client) }} className="btn btn-primary flex-1">
            <Edit2 size={15} /> Modifier
          </button>
          <button onClick={onClose} className="btn btn-secondary">Fermer</button>
        </div>
      </div>
    </div>
  )
}

export default function ClientsPage() {
  const [clients, setClients]   = useState([])
  const [meta,    setMeta]      = useState({})
  const [loading, setLoading]   = useState(true)
  const [search,  setSearch]    = useState('')
  const [page,    setPage]      = useState(1)
  const [modal,   setModal]     = useState(null)  // null | 'create' | 'edit' | 'view'
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await clientsApi.list({ search, page, per_page: 12 })
      setClients(data.data)
      setMeta(data.meta)
    } catch {}
    finally { setLoading(false) }
  }, [search, page])

  useEffect(() => { load() }, [load])

  const handleDelete = async (client) => {
    if (!confirm(`Supprimer le client "${client.name}" ?`)) return
    try {
      await clientsApi.delete(client.id)
      toast.success('Client supprimé')
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible de supprimer')
    }
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-subtitle">{meta.total || 0} clients enregistrés</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setSelected(null); setModal('create') }}>
          <Plus size={16} /> Nouveau client
        </button>
      </div>

      {/* Search */}
      <div className="card mb-6">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            className="form-input pl-9"
            placeholder="Rechercher par nom, email, téléphone..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="card">
              <div className="flex items-center gap-3 mb-3">
                <div className="skeleton w-10 h-10 rounded-full" />
                <div className="flex-1"><div className="skeleton h-4 w-32 mb-2 rounded" /><div className="skeleton h-3 w-24 rounded" /></div>
              </div>
              <div className="skeleton h-3 w-40 rounded mb-2" /><div className="skeleton h-3 w-28 rounded" />
            </div>
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="card text-center py-16">
          <User size={40} className="mx-auto mb-3 opacity-30" style={{ color: 'var(--text-muted)' }} />
          <p className="text-lg font-medium" style={{ color: 'var(--text)' }}>Aucun client trouvé</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            {search ? 'Modifiez votre recherche' : 'Créez votre premier client'}
          </p>
          {!search && (
            <button className="btn btn-primary mt-4" onClick={() => setModal('create')}>
              <Plus size={16} /> Ajouter un client
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clients.map(client => (
              <div key={client.id} className="card hover:shadow-md transition-all group cursor-pointer"
                   onClick={() => { setSelected(client); setModal('view') }}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0"
                         style={{ background: `hsl(${client.id * 47 % 360}, 65%, 55%)` }}>
                      {client.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{client.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{client.city || client.country}</p>
                    </div>
                  </div>
                  <span className={`badge ${client.is_active ? 'badge-paid' : 'badge-cancelled'}`}>
                    {client.is_active ? 'Actif' : 'Inactif'}
                  </span>
                </div>

                {client.email && (
                  <div className="flex items-center gap-1.5 mb-1.5" onClick={e => e.stopPropagation()}>
                    <Mail size={12} style={{ color: 'var(--text-muted)' }} />
                    <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{client.email}</span>
                  </div>
                )}
                {client.phone && (
                  <div className="flex items-center gap-1.5 mb-3">
                    <Phone size={12} style={{ color: 'var(--text-muted)' }} />
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{client.phone}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3" style={{ borderTop: '1px solid var(--border)' }}>
                  <div>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{client.invoices_count || 0} factures</p>
                    <p className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>
                      {formatCurrency(client.invoices_sum_total_ttc || 0)}
                    </p>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                    <button className="btn btn-icon btn-sm" title="Modifier"
                            onClick={() => { setSelected(client); setModal('edit') }}>
                      <Edit2 size={14} style={{ color: 'var(--text-muted)' }} />
                    </button>
                    <button className="btn btn-icon btn-sm" title="Supprimer"
                            onClick={() => handleDelete(client)}>
                      <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {meta.last_page > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              {Array.from({ length: meta.last_page }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${p === page ? 'text-white' : ''}`}
                        style={p === page ? { background: 'var(--primary)', color: 'white' } : { color: 'var(--text-muted)' }}>
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {(modal === 'create' || modal === 'edit') && (
        <ClientModal
          client={modal === 'edit' ? selected : null}
          onClose={() => setModal(null)}
          onSaved={load}
        />
      )}
      {modal === 'view' && selected && (
        <ClientDetailModal
          client={selected}
          onClose={() => setModal(null)}
          onEdit={(c) => { setSelected(c); setModal('edit') }}
        />
      )}
    </div>
  )
}
