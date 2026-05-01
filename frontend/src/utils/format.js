export const formatCurrency = (amount, currency = 'MAD') => {
  const num = parseFloat(amount) || 0
  return `${num.toLocaleString('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`
}

export const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('fr-MA', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const statusBadge = (status) => {
  const map = {
    paid:      { label: 'Payée',      cls: 'badge-paid'      },
    pending:   { label: 'En attente', cls: 'badge-pending'   },
    overdue:   { label: 'En retard',  cls: 'badge-overdue'   },
    draft:     { label: 'Brouillon',  cls: 'badge-draft'     },
    cancelled: { label: 'Annulée',    cls: 'badge-cancelled' },
  }
  return map[status] || { label: status, cls: 'badge-draft' }
}

export const calcTotals = (items, tvaRate) => {
  const totalHt   = items.reduce((sum, item) =>
    sum + (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0), 0)
  const tvaAmount = totalHt * (parseFloat(tvaRate) || 0) / 100
  return {
    totalHt:   Math.round(totalHt * 100) / 100,
    tvaAmount: Math.round(tvaAmount * 100) / 100,
    totalTtc:  Math.round((totalHt + tvaAmount) * 100) / 100,
  }
}

export const formatNumber = (n) =>
  (parseFloat(n) || 0).toLocaleString('fr-MA', { maximumFractionDigits: 2 })
