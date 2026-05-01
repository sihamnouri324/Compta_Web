<?php

namespace App\Services;

use App\Models\Invoice;
use Illuminate\Http\Response;

class InvoiceExcelService
{
    public function generate(Invoice $invoice): Response
    {
        $headers = [
            'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="invoice-'.$invoice->invoice_number.'.xls"',
        ];

        $html = view('invoices.excel', [
            'invoice' => $invoice,
        ])->render();

        return response($html, 200, $headers);
    }
}
