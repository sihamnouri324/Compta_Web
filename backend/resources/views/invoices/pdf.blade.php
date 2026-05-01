<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Facture {{ $invoice->invoice_number }}</title>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:'DejaVu Sans',Arial,sans-serif; font-size:12px; color:#1a1a2e; line-height:1.5; }
.page { padding:40px; }

.header { display:table; width:100%; margin-bottom:36px; padding-bottom:24px; border-bottom:2px solid #4361ee; }
.header-left  { display:table-cell; vertical-align:top; }
.header-right { display:table-cell; vertical-align:top; text-align:right; }

.brand       { font-size:26px; font-weight:700; color:#4361ee; letter-spacing:-1px; }
.brand span  { color:#1a1a2e; }
.brand-sub   { font-size:10px; color:#6b7280; margin-top:2px; }

.inv-label   { font-size:10px; text-transform:uppercase; letter-spacing:1px; color:#6b7280; }
.inv-number  { font-size:20px; font-weight:700; color:#4361ee; margin-top:2px; }
.status      { display:inline-block; padding:3px 12px; border-radius:20px; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:1px; margin-top:6px; }
.s-paid      { background:#d1fae5; color:#065f46; }
.s-pending   { background:#fef3c7; color:#92400e; }
.s-overdue   { background:#fee2e2; color:#991b1b; }
.s-draft     { background:#f3f4f6; color:#374151; }
.s-cancelled { background:#f3f4f6; color:#6b7280; }

.parties { display:table; width:100%; margin-bottom:28px; }
.party   { display:table-cell; width:50%; padding-right:24px; vertical-align:top; }
.party:last-child { padding-right:0; padding-left:24px; }
.party-label { font-size:10px; text-transform:uppercase; letter-spacing:1px; color:#6b7280; margin-bottom:6px; border-bottom:1px solid #e8eaf0; padding-bottom:4px; }
.party-name  { font-size:14px; font-weight:700; margin-bottom:4px; }
.party-info  { font-size:11px; color:#555; line-height:1.7; }

.dates { background:#f8f9ff; padding:14px 18px; border-radius:8px; margin-bottom:28px; display:table; width:100%; }
.date-item { display:table-cell; padding-right:32px; }
.date-label { font-size:10px; text-transform:uppercase; letter-spacing:1px; color:#6b7280; }
.date-value { font-size:13px; font-weight:600; margin-top:2px; }

table.items  { width:100%; border-collapse:collapse; margin-bottom:20px; }
table.items thead th { background:#4361ee; color:#fff; padding:10px 12px; text-align:left; font-size:11px; text-transform:uppercase; letter-spacing:.5px; }
table.items thead th.num { text-align:right; }
table.items tbody tr:nth-child(even) { background:#f8f9ff; }
table.items tbody td { padding:10px 12px; border-bottom:1px solid #e8eaf0; font-size:12px; }
table.items tbody td.num { text-align:right; font-weight:600; }

.totals { float:right; width:260px; margin-top:8px; }
.total-row { display:table; width:100%; padding:6px 0; border-bottom:1px solid #f0f0f0; }
.total-key { display:table-cell; font-size:12px; color:#555; }
.total-val { display:table-cell; text-align:right; font-size:12px; font-weight:600; color:#1a1a2e; }
.total-row.ttc { border-top:2px solid #4361ee; border-bottom:none; padding-top:10px; margin-top:4px; }
.total-row.ttc .total-key { font-size:15px; font-weight:700; color:#4361ee; }
.total-row.ttc .total-val { font-size:15px; font-weight:700; color:#4361ee; }

.clearfix::after { content:""; display:table; clear:both; }

.notes { margin-top:32px; padding:14px 18px; background:#f8f9ff; border-left:4px solid #4361ee; border-radius:0 8px 8px 0; }
.notes-label { font-size:10px; text-transform:uppercase; letter-spacing:1px; color:#6b7280; margin-bottom:4px; }
.notes-text  { font-size:11px; color:#555; }

.footer { margin-top:48px; padding-top:16px; border-top:1px solid #e8eaf0; text-align:center; font-size:10px; color:#9ca3af; }
</style>
</head>
<body>
<div class="page">

  <div class="header">
    <div class="header-left">
      <div class="brand">COMPTA<span>Web</span></div>
      <div class="brand-sub">Système de gestion comptable</div>
      <div style="margin-top:10px;font-size:11px;color:#555;line-height:1.7">
        {{ $invoice->user->name }}<br>
        {{ $invoice->user->email }}
      </div>
    </div>
    <div class="header-right">
      <div class="inv-label">Numéro de facture</div>
      <div class="inv-number">{{ $invoice->invoice_number }}</div>
      <div class="status s-{{ $invoice->status }}">{{ ucfirst($invoice->status) }}</div>
    </div>
  </div>

  <div class="parties">
    <div class="party">
      <div class="party-label">Émetteur</div>
      <div class="party-name">{{ $invoice->user->name }}</div>
      <div class="party-info">{{ $invoice->user->email }}</div>
    </div>
    <div class="party">
      <div class="party-label">Facturé à</div>
      <div class="party-name">{{ $invoice->client->name }}</div>
      <div class="party-info">
        @if($invoice->client->email){{ $invoice->client->email }}<br>@endif
        @if($invoice->client->phone){{ $invoice->client->phone }}<br>@endif
        @if($invoice->client->address){{ $invoice->client->address }}<br>@endif
        @if($invoice->client->city){{ $invoice->client->city }}, {{ $invoice->client->country }}@endif
        @if($invoice->client->tax_number)<br>IF: {{ $invoice->client->tax_number }}@endif
      </div>
    </div>
  </div>

  <div class="dates">
    <div class="date-item">
      <div class="date-label">Date d'émission</div>
      <div class="date-value">{{ $invoice->date->format('d/m/Y') }}</div>
    </div>
    @if($invoice->due_date)
    <div class="date-item">
      <div class="date-label">Date d'échéance</div>
      <div class="date-value">{{ $invoice->due_date->format('d/m/Y') }}</div>
    </div>
    @endif
    @if($invoice->payment_terms)
    <div class="date-item">
      <div class="date-label">Conditions</div>
      <div class="date-value">{{ $invoice->payment_terms }}</div>
    </div>
    @endif
  </div>

  <table class="items">
    <thead>
      <tr>
        <th style="width:52%">Description</th>
        <th class="num" style="width:14%">Qté</th>
        <th class="num" style="width:17%">Prix unit. HT</th>
        <th class="num" style="width:17%">Total HT</th>
      </tr>
    </thead>
    <tbody>
      @foreach($invoice->items as $item)
      <tr>
        <td>{{ $item->description }}</td>
        <td class="num">{{ number_format($item->quantity, 2) }}</td>
        <td class="num">{{ number_format($item->unit_price, 2, ',', ' ') }} MAD</td>
        <td class="num">{{ number_format($item->total, 2, ',', ' ') }} MAD</td>
      </tr>
      @endforeach
    </tbody>
  </table>

  <div class="clearfix">
    <div class="totals">
      <div class="total-row">
        <span class="total-key">Sous-total HT</span>
        <span class="total-val">{{ number_format($invoice->total_ht, 2, ',', ' ') }} MAD</span>
      </div>
      <div class="total-row">
        <span class="total-key">TVA ({{ $invoice->tva_rate }}%)</span>
        <span class="total-val">{{ number_format($invoice->tva_amount, 2, ',', ' ') }} MAD</span>
      </div>
      <div class="total-row ttc">
        <span class="total-key">Total TTC</span>
        <span class="total-val">{{ number_format($invoice->total_ttc, 2, ',', ' ') }} MAD</span>
      </div>
    </div>
  </div>

  @if($invoice->notes)
  <div class="notes" style="margin-top:60px">
    <div class="notes-label">Notes</div>
    <div class="notes-text">{{ $invoice->notes }}</div>
  </div>
  @endif

  <div class="footer">
    Facture générée par COMPTAWeb &bull; {{ now()->format('d/m/Y \à H:i') }} &bull; Merci pour votre confiance.
  </div>

</div>
</body>
</html>
