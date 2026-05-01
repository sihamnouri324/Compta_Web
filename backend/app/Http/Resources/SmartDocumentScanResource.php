<?php

namespace App\Http\Resources;

use App\Http\Resources\Expense\ExpenseResource;
use App\Http\Resources\Invoice\InvoiceResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SmartDocumentScanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'document_type' => $this->document_type,
            'source_type' => $this->source_type,
            'status' => $this->status,
            'target_model' => $this->target_model,
            'original_name' => $this->original_name,
            'mime_type' => $this->mime_type,
            'file_path' => $this->file_path,
            'ocr_text' => $this->ocr_text,
            'reference_number' => $this->reference_number,
            'company_name' => $this->company_name,
            'document_date' => optional($this->document_date)->toDateString(),
            'amount_ht' => $this->amount_ht !== null ? (float) $this->amount_ht : null,
            'tva_amount' => $this->tva_amount !== null ? (float) $this->tva_amount : null,
            'amount_ttc' => $this->amount_ttc !== null ? (float) $this->amount_ttc : null,
            'payment_method' => $this->payment_method,
            'confidence_score' => (float) $this->confidence_score,
            'meta' => $this->meta ?? [],
            'imported_invoice_id' => $this->imported_invoice_id,
            'imported_expense_id' => $this->imported_expense_id,
            'imported_invoice' => $this->whenLoaded('importedInvoice', fn () => new InvoiceResource($this->importedInvoice)),
            'imported_expense' => $this->whenLoaded('importedExpense', fn () => new ExpenseResource($this->importedExpense)),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
