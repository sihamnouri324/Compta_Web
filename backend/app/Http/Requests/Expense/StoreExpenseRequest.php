<?php
namespace App\Http\Requests\Expense;
use Illuminate\Foundation\Http\FormRequest;
use App\Models\Expense;

class StoreExpenseRequest extends FormRequest
{
    public function authorize(): bool { return true; }
    public function rules(): array
    {
        return [
            'category'      => 'required|string|in:' . implode(',', Expense::CATEGORIES),
            'description'   => 'required|string|max:500',
            'amount'        => 'required|numeric|min:0.01',
            'date'          => 'required|date',
            'is_deductible' => 'boolean',
            'notes'         => 'nullable|string',
        ];
    }
}
