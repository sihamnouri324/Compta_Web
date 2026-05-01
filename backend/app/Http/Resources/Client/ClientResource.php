<?php

namespace App\Http\Resources\Client;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'address' => $this->address,
            'city' => $this->city,
            'country' => $this->country,
            'tax_number' => $this->tax_number,
            'notes' => $this->notes,
            'is_active' => (bool) $this->is_active,
            'invoices_count' => $this->whenCounted('invoices'),
            'invoices_total_ttc_sum' => $this->when(isset($this->invoices_sum_total_ttc), (float) $this->invoices_sum_total_ttc),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
