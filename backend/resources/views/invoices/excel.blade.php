<table border="1">
    <tr>
        <th colspan="4">Facture {{ $invoice->invoice_number }}</th>
    </tr>
    <tr>
        <td>Client</td>
        <td colspan="3">{{ $invoice->client->name }}</td>
    </tr>
    <tr>
        <td>Date</td>
        <td>{{ $invoice->date?->format('Y-m-d') }}</td>
        <td>Statut</td>
        <td>{{ $invoice->status }}</td>
    </tr>
    <tr>
        <th>Description</th>
        <th>Quantite</th>
        <th>Prix unitaire</th>
        <th>Total</th>
    </tr>
    @foreach($invoice->items as $item)
    <tr>
        <td>{{ $item->description }}</td>
        <td>{{ $item->quantity }}</td>
        <td>{{ $item->unit_price }}</td>
        <td>{{ $item->total }}</td>
    </tr>
    @endforeach
    <tr>
        <td colspan="3">Total HT</td>
        <td>{{ $invoice->total_ht }}</td>
    </tr>
    <tr>
        <td colspan="3">TVA</td>
        <td>{{ $invoice->tva_amount }}</td>
    </tr>
    <tr>
        <td colspan="3">Total TTC</td>
        <td>{{ $invoice->total_ttc }}</td>
    </tr>
</table>
