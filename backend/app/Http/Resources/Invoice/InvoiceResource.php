<?php

namespace App\Http\Resources\Invoice;

use App\Http\Resources\Client\ClientResource;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'client_id' => $this->client_id,
            'invoice_number' => $this->invoice_number,
            'status' => $this->status,
            'date' => optional($this->date)->toDateString(),
            'due_date' => optional($this->due_date)->toDateString(),
            'total_ht' => (float) $this->total_ht,
            'tva_rate' => (float) $this->tva_rate,
            'tva_amount' => (float) $this->tva_amount,
            'total_ttc' => (float) $this->total_ttc,
            'notes' => $this->notes,
            'payment_terms' => $this->payment_terms,
            'client' => $this->whenLoaded('client', fn () => new ClientResource($this->client)),
            'user' => $this->whenLoaded('user', fn () => new UserResource($this->user)),
            'items' => $this->whenLoaded('items', function () {
                return $this->items->map(fn ($item) => [
                    'id' => $item->id,
                    'description' => $item->description,
                    'quantity' => (float) $item->quantity,
                    'unit_price' => (float) $item->unit_price,
                    'total' => (float) $item->total,
                ])->values();
            }),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
