<?php

namespace App\Http\Resources\Expense;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ExpenseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'category' => $this->category,
            'description' => $this->description,
            'amount' => (float) $this->amount,
            'date' => optional($this->date)->toDateString(),
            'receipt_path' => $this->receipt_path,
            'is_deductible' => (bool) $this->is_deductible,
            'notes' => $this->notes,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
