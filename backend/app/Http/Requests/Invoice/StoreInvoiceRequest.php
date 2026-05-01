<?php

namespace App\Http\Requests\Invoice;

use App\Http\Requests\ApiFormRequest;

class StoreInvoiceRequest extends ApiFormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'client_id'         => 'required|exists:clients,id',
            'date'              => 'required|date',
            'due_date'          => 'nullable|date|after_or_equal:date',
            'status'            => 'nullable|in:draft,sent,pending,paid,overdue,cancelled',
            'tva_rate'          => 'nullable|numeric|min:0|max:100',
            'notes'             => 'nullable|string|max:1000',
            'items'             => 'required|array|min:1',
            'items.*.description' => 'required|string|max:500',
            'items.*.quantity'    => 'required|numeric|min:0.01',
            'items.*.unit_price'  => 'required|numeric|min:0',
        ];
    }
}
