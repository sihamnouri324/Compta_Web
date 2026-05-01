<?php
namespace App\Http\Requests\Invoice;
use Illuminate\Foundation\Http\FormRequest;

class UpdateInvoiceRequest extends FormRequest
{
    public function authorize(): bool { return true; }
    public function rules(): array
    {
        return [
            'client_id'     => 'sometimes|exists:clients,id',
            'date'          => 'sometimes|date',
            'due_date'      => 'nullable|date',
            'status'        => 'sometimes|in:draft,pending,paid,overdue,cancelled',
            'tva_rate'      => 'sometimes|numeric|min:0|max:100',
            'notes'         => 'nullable|string',
            'payment_terms' => 'nullable|string|max:255',
            'items'         => 'sometimes|array|min:1',
            'items.*.description' => 'required_with:items|string|max:500',
            'items.*.quantity'    => 'required_with:items|numeric|min:0.01',
            'items.*.unit_price'  => 'required_with:items|numeric|min:0',
        ];
    }
}
