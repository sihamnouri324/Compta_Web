<?php
namespace App\Http\Requests\Expense;
use Illuminate\Foundation\Http\FormRequest;
use App\Models\Expense;

class UpdateExpenseRequest extends FormRequest
{
    public function authorize(): bool { return true; }
    public function rules(): array
    {
        return [
            'category'      => 'sometimes|string|in:' . implode(',', Expense::CATEGORIES),
            'description'   => 'sometimes|string|max:500',
            'amount'        => 'sometimes|numeric|min:0.01',
            'date'          => 'sometimes|date',
            'is_deductible' => 'boolean',
            'notes'         => 'nullable|string',
        ];
    }
}
