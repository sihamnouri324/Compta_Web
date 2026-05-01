import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../services/api'
import { formatCurrency, formatDate, statusBadge } from '../utils/format'
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { TrendingUp, TrendingDown, Users, DollarSign, ArrowRight, Activity, ScanSearch } from 'lucide-react'

const COLORS = ['#4361ee', '#0f766e', '#d97706', '#dc2626', '#7c3aed', '#0891b2']

function MetricCard({ label, value, sub, icon: Icon, color, loading }) {
  if (loading) return (
    <div className="metric-card">
      <div className="skeleton h-3 w-20 mb-3 rounded" />
      <div className="skeleton h-8 w-32 rounded" />
      <div className="skeleton h-3 w-24 mt-2 rounded" />
    </div>
  )

  return (
    <div className="metric-card">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p className="metric-label">{label}</p>
          <p className="metric-value" style={{ color }}>{value}</p>
          {sub && <p className="metric-sub">{sub}</p>}
        </div>
        <div style={{ width: 40, height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${color}15`, flexShrink: 0 }}>
          <Icon size={20} style={{ color }} />
        </div>
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="card" style={{ padding: '10px 14px', fontSize: 12, minWidth: 160, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
      <p style={{ fontWeight: 600, marginBottom: 6, color: 'var(--text)' }}>{label}</p>
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, color: p.color, marginBottom: 2 }}>
          <span>{p.name}</span>
          <span style={{ fontWeight: 600 }}>{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const [summary, setSummary] = useState(null)
  const [chart, setChart] = useState([])
  const [loading, setLoading] = useState(true)
  const [year, setYear] = useState(new Date().getFullYear())
  const currentYear = new Date().getFullYear()

  useEffect(() => { loadAll() }, [year])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [dash, chartRes] = await Promise.all([
        dashboardApi.index({ year }),
        dashboardApi.chartData({ year }),
      ])
      setSummary(dash.data.data)
      setChart(chartRes.data.data.monthly_chart || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const s = summary?.summary

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-subtitle">Vue d'ensemble de votre activite financiere et de vos scans intelligents</p>
        </div>
        <select className="form-input text-sm" style={{ width: 'auto' }} value={year} onChange={e => setYear(+e.target.value)}>
          {[currentYear - 2, currentYear - 1, currentYear].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16, marginBottom: 24 }}>
        <MetricCard label="Chiffre d'affaires" value={formatCurrency(s?.total_revenue ?? 0)} sub={`Marge: ${s?.profit_margin ?? 0}%`} icon={DollarSign} color="#4361ee" loading={loading} />
        <MetricCard label="Depenses" value={formatCurrency(s?.total_expenses ?? 0)} icon={TrendingDown} color="#dc2626" loading={loading} />
        <MetricCard label="Benefice net" value={formatCurrency(s?.net_profit ?? 0)} sub={(s?.net_profit ?? 0) >= 0 ? 'Bilan positif' : 'A surveiller'} icon={(s?.net_profit ?? 0) >= 0 ? TrendingUp : TrendingDown} color={(s?.net_profit ?? 0) >= 0 ? '#059669' : '#dc2626'} loading={loading} />
        <MetricCard label="Clients actifs" value={s?.active_clients ?? 0} sub={`${s?.total_clients ?? 0} clients au total`} icon={Users} color="#7c3aed" loading={loading} />
        <MetricCard label="Scans a traiter" value={summary?.smart_scan?.pending_imports ?? 0} sub={`${summary?.smart_scan?.total_documents ?? 0} documents archives`} icon={ScanSearch} color="#0f766e" loading={loading} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Revenus vs depenses</h2>
            <Activity size={16} style={{ color: 'var(--text-muted)' }} />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chart} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4361ee" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#4361ee" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#dc2626" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={v => v === 'revenue' ? 'Revenus' : 'Depenses'} wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="revenue" name="revenue" stroke="#4361ee" fill="url(#gRev)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="expenses" name="expenses" stroke="#dc2626" fill="url(#gExp)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 16 }}>Depenses par categorie</h2>
          {summary?.expense_by_category?.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={summary.expense_by_category} cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={3} dataKey="total" nameKey="category">
                    {summary.expense_by_category.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={v => [formatCurrency(v), 'Montant']} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ marginTop: 8 }}>
                {summary.expense_by_category.slice(0, 5).map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '3px 0', fontSize: 11 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                      <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>{item.category}</span>
                    </div>
                    <span style={{ fontWeight: 600, color: 'var(--text)' }}>{formatCurrency(item.total)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 0', fontSize: 13 }}>Aucune depense pour cette periode</p>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: 20 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Statut des factures</h2>
            <Link to="/smart-scans" style={{ fontSize: 12, color: 'var(--primary)', textDecoration: 'none' }}>Ouvrir SmartComptaScan</Link>
          </div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-6 rounded" />)}
            </div>
          ) : summary?.invoice_counts && Object.keys(summary.invoice_counts).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Object.entries(summary.invoice_counts).map(([status, count]) => (
                <div key={status} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className={`badge badge-${status}`}>{statusBadge(status).label}</span>
                  <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Aucune facture</p>
          )}
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Factures recentes</h2>
            <Link to="/invoices" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 500, color: 'var(--primary)', textDecoration: 'none' }}>
              Voir tout <ArrowRight size={12} />
            </Link>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Numero</th>
                <th>Client</th>
                <th>Date</th>
                <th>Statut</th>
                <th style={{ textAlign: 'right' }}>TTC</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i}>
                    {Array(5).fill(0).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : summary?.recent_invoices?.length > 0 ? (
                summary.recent_invoices.map(inv => (
                  <tr key={inv.id}>
                    <td><span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>{inv.invoice_number}</span></td>
                    <td style={{ fontWeight: 500 }}>{inv.client?.name || '-'}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{formatDate(inv.date)}</td>
                    <td><span className={`badge badge-${inv.status}`}>{statusBadge(inv.status).label}</span></td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(inv.total_ttc)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                    Aucune facture
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
