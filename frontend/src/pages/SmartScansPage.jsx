import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { smartScansApi } from '../services/api'
import { formatCurrency, formatDate } from '../utils/format'
import { Brain, Camera, Download, FileArchive, FileUp, ScanSearch, Sparkles } from 'lucide-react'

const TYPE_LABELS = {
  vente: 'Vente',
  achat: 'Achat',
  cnss: 'CNSS',
  banque: 'Banque',
  autre: 'Autre',
}

const TYPE_BADGES = {
  vente: 'badge-paid',
  achat: 'badge-pending',
  cnss: 'badge-overdue',
  banque: 'badge-draft',
  autre: 'badge-cancelled',
}

function triggerDownload(data, type, filename) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function StatCard({ icon: Icon, title, value, sub, color }) {
  return (
    <div className="card" style={{ padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div className="metric-label">{title}</div>
          <div className="metric-value" style={{ fontSize: 28, color }}>{value}</div>
          {sub && <div className="metric-sub">{sub}</div>}
        </div>
        <div style={{ width: 42, height: 42, borderRadius: 12, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={20} style={{ color }} />
        </div>
      </div>
    </div>
  )
}

export default function SmartScansPage() {
  const [documents, setDocuments] = useState([])
  const [meta, setMeta] = useState({})
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [uploading, setUploading] = useState(false)
  const [filters, setFilters] = useState({ search: '', type: '', status: '', date_from: '', date_to: '' })
  const [form, setForm] = useState({ source_type: 'upload', ocr_text: '', document: null })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await smartScansApi.list({ ...filters, page, per_page: 12 })
      setDocuments(data.data)
      setMeta(data.meta)
      setStats(data.stats)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }, [filters, page])

  useEffect(() => {
    load()
  }, [load])

  const handleAnalyze = async (e) => {
    e.preventDefault()
    const payload = new FormData()
    payload.append('source_type', form.source_type)
    if (form.ocr_text) payload.append('ocr_text', form.ocr_text)
    if (form.document) payload.append('document', form.document)

    setUploading(true)
    try {
      await smartScansApi.create(payload)
      toast.success('Document analyse avec succes')
      setForm({ source_type: 'upload', ocr_text: '', document: null })
      setPage(1)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Analyse impossible')
    } finally {
      setUploading(false)
    }
  }

  const handleImport = async (document) => {
    try {
      await smartScansApi.import(document.id)
      toast.success('Document importe dans la comptabilite')
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import impossible')
    }
  }

  const handleExport = async () => {
    try {
      const { data } = await smartScansApi.export(filters)
      triggerDownload(data, 'text/csv;charset=utf-8', 'smart-compta-scan.csv')
      toast.success('Export CSV telecharge')
    } catch {
      toast.error('Erreur lors de l export')
    }
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">SmartComptaScan</h1>
          <p className="page-subtitle">Camera ou upload, analyse heuristique, classement et import vers vos ecritures</p>
        </div>
        <button className="btn btn-secondary" onClick={handleExport}>
          <Download size={16} /> Export Excel/CSV
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, #f8fbff 0%, #eefdf7 100%)', borderColor: '#d9ece3' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 18 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 999, background: '#ffffffcc', border: '1px solid #dbe7df', fontSize: 12, fontWeight: 700, color: '#0f766e', marginBottom: 12 }}>
              <Sparkles size={14} /> Pipeline intelligent
            </div>
            <h2 style={{ fontSize: 28, lineHeight: 1.1, fontWeight: 800, marginBottom: 10, color: '#12372a' }}>
              Scanner, comprendre, classer et injecter vos documents comptables
            </h2>
            <p style={{ color: '#365448', maxWidth: 650, fontSize: 14, lineHeight: 1.7 }}>
              SmartComptaScan archive chaque facture, detecte son type, extrait les montants et vous permet d importer la piece en facture client ou depense en un clic.
            </p>
          </div>

          <div className="card" style={{ padding: 16, background: '#ffffffd8', borderColor: '#d7ebe1' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
              <StatCard icon={FileArchive} title="Archives" value={stats.total_documents ?? 0} sub="Documents scannes" color="#0f766e" />
              <StatCard icon={ScanSearch} title="A traiter" value={stats.pending_imports ?? 0} sub="Imports en attente" color="#d97706" />
              <StatCard icon={Brain} title="Ventes" value={stats.total_ventes ?? 0} sub="Factures client detectees" color="#4361ee" />
              <StatCard icon={Camera} title="Achats" value={stats.total_achats ?? 0} sub="Pieces fournisseur detectees" color="#dc2626" />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.4fr', gap: 20, marginBottom: 22 }}>
        <form className="card" onSubmit={handleAnalyze}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>Analyser un document</h2>
            <span className="badge badge-draft">{form.source_type === 'camera' ? 'Camera' : 'Upload'}</span>
          </div>

          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <label className="metric-label">Source</label>
              <select className="form-input" value={form.source_type} onChange={e => setForm(f => ({ ...f, source_type: e.target.value }))}>
                <option value="upload">Upload</option>
                <option value="camera">Camera</option>
              </select>
            </div>

            <div>
              <label className="metric-label">Document</label>
              <label className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', padding: 14, borderStyle: 'dashed', background: 'var(--surface-2)' }}>
                <FileUp size={18} style={{ color: 'var(--primary)' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{form.document?.name || 'Choisir une image, un PDF ou un TXT'}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Le fichier sera archive et rattache a l analyse</div>
                </div>
                <input type="file" accept=".jpg,.jpeg,.png,.pdf,.txt" style={{ display: 'none' }} onChange={e => setForm(f => ({ ...f, document: e.target.files?.[0] || null }))} />
              </label>
            </div>

            <div>
              <label className="metric-label">Texte OCR ou notes</label>
              <textarea
                className="form-input"
                rows={8}
                placeholder="Exemple: Facture client, Societe Atlas, Date 30/04/2026, HT 1000, TVA 200, TTC 1200..."
                value={form.ocr_text}
                onChange={e => setForm(f => ({ ...f, ocr_text: e.target.value }))}
              />
            </div>

            <button className="btn btn-primary" type="submit" disabled={uploading}>
              <Sparkles size={16} /> {uploading ? 'Analyse en cours...' : 'Analyser et archiver'}
            </button>
          </div>
        </form>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>Automatisation disponible</h2>
            <span className="badge badge-paid">Ready</span>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {[
              'Upload ou capture de la facture',
              'OCR textuel ou notes de lecture',
              'Classification vente / achat / CNSS / banque',
              'Extraction HT / TVA / TTC / date / reference',
              'Import direct vers facture ou depense',
              'Export CSV compatible Excel',
            ].map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#0f766e', flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: 'var(--text)' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="flex flex-wrap gap-3">
          <input className="form-input flex-1 min-w-48 text-sm" placeholder="Rechercher par nom, reference ou texte..." value={filters.search} onChange={e => { setFilters(f => ({ ...f, search: e.target.value })); setPage(1) }} />
          <select className="form-input w-auto text-sm" value={filters.type} onChange={e => { setFilters(f => ({ ...f, type: e.target.value })); setPage(1) }}>
            <option value="">Tous les types</option>
            {Object.entries(TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select className="form-input w-auto text-sm" value={filters.status} onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1) }}>
            <option value="">Tous les statuts</option>
            <option value="analyzed">Analyses</option>
            <option value="imported">Importes</option>
          </select>
          <input type="date" className="form-input w-auto text-sm" value={filters.date_from} onChange={e => { setFilters(f => ({ ...f, date_from: e.target.value })); setPage(1) }} />
          <input type="date" className="form-input w-auto text-sm" value={filters.date_to} onChange={e => { setFilters(f => ({ ...f, date_to: e.target.value })); setPage(1) }} />
        </div>
      </div>

      <div style={{ display: 'grid', gap: 14 }}>
        {loading ? (
          Array(4).fill(0).map((_, i) => (
            <div key={i} className="card">
              <div className="skeleton h-5 w-52 mb-4 rounded" />
              <div className="skeleton h-4 w-full mb-2 rounded" />
              <div className="skeleton h-4 w-3/4 rounded" />
            </div>
          ))
        ) : documents.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <ScanSearch size={42} style={{ color: 'var(--text-muted)', opacity: 0.35, margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Aucun document analyse</h3>
            <p style={{ color: 'var(--text-muted)', maxWidth: 500, margin: '0 auto' }}>
              Commencez par uploader une facture ou coller un texte OCR pour creer votre premiere archive intelligente.
            </p>
          </div>
        ) : documents.map((document) => (
          <div key={document.id} className="card" style={{ padding: 18 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 18 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <span className={`badge ${TYPE_BADGES[document.document_type] || 'badge-draft'}`}>{TYPE_LABELS[document.document_type] || document.document_type}</span>
                  <span className={`badge ${document.status === 'imported' ? 'badge-paid' : 'badge-pending'}`}>{document.status}</span>
                  <span className="badge badge-draft">{Math.round(document.confidence_score || 0)}% confiance</span>
                </div>

                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
                  {document.company_name || document.reference_number || document.original_name || 'Document scanne'}
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 12 }}>
                  <div className="card" style={{ padding: 12, background: 'var(--surface-2)' }}>
                    <div className="metric-label">Date</div>
                    <div style={{ fontWeight: 700 }}>{formatDate(document.document_date)}</div>
                  </div>
                  <div className="card" style={{ padding: 12, background: 'var(--surface-2)' }}>
                    <div className="metric-label">Reference</div>
                    <div style={{ fontWeight: 700 }}>{document.reference_number || '-'}</div>
                  </div>
                  <div className="card" style={{ padding: 12, background: 'var(--surface-2)' }}>
                    <div className="metric-label">Montant TTC</div>
                    <div style={{ fontWeight: 700 }}>{formatCurrency(document.amount_ttc || 0)}</div>
                  </div>
                  <div className="card" style={{ padding: 12, background: 'var(--surface-2)' }}>
                    <div className="metric-label">Paiement</div>
                    <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>{document.payment_method || '-'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(document.meta?.keywords || []).map((keyword) => (
                    <span key={keyword} className="badge badge-draft">{keyword}</span>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="card" style={{ padding: 14, background: 'var(--surface-2)' }}>
                  <div className="metric-label">Extraction</div>
                  <div style={{ display: 'grid', gap: 6, fontSize: 13 }}>
                    <div>HT: <strong>{formatCurrency(document.amount_ht || 0)}</strong></div>
                    <div>TVA: <strong>{formatCurrency(document.tva_amount || 0)}</strong></div>
                    <div>TTC: <strong>{formatCurrency(document.amount_ttc || 0)}</strong></div>
                    <div>Cible: <strong>{document.target_model === 'invoice' ? 'Facture' : 'Depense'}</strong></div>
                  </div>
                </div>

                <div className="card" style={{ padding: 14, background: 'var(--surface-2)' }}>
                  <div className="metric-label">Archive</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    {document.original_name || 'Sans fichier joint'}
                    {document.file_path && <div>{document.file_path}</div>}
                  </div>
                </div>

                <button className="btn btn-primary" disabled={document.status === 'imported'} onClick={() => handleImport(document)}>
                  <Brain size={16} /> {document.status === 'imported' ? 'Deja importe' : `Importer vers ${document.target_model === 'invoice' ? 'facture' : 'depense'}`}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {meta.last_page > 1 && (
        <div className="card" style={{ marginTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Page {meta.current_page} sur {meta.last_page} - {meta.total} documents
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Precedent</button>
            <button className="btn btn-secondary btn-sm" disabled={page === meta.last_page} onClick={() => setPage(p => p + 1)}>Suivant</button>
          </div>
        </div>
      )}
    </div>
  )
}
