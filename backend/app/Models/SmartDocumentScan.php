<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SmartDocumentScan extends Model
{
    use HasFactory;

    public const TYPE_VENTE = 'vente';
    public const TYPE_ACHAT = 'achat';
    public const TYPE_CNSS = 'cnss';
    public const TYPE_BANQUE = 'banque';
    public const TYPE_AUTRE = 'autre';

    public const STATUS_ANALYZED = 'analyzed';
    public const STATUS_IMPORTED = 'imported';

    public const TARGET_INVOICE = 'invoice';
    public const TARGET_EXPENSE = 'expense';

    protected $fillable = [
        'user_id',
        'document_type',
        'source_type',
        'status',
        'target_model',
        'original_name',
        'mime_type',
        'file_path',
        'ocr_text',
        'reference_number',
        'company_name',
        'document_date',
        'amount_ht',
        'tva_amount',
        'amount_ttc',
        'payment_method',
        'confidence_score',
        'imported_invoice_id',
        'imported_expense_id',
        'meta',
    ];

    protected $casts = [
        'document_date' => 'date',
        'amount_ht' => 'decimal:2',
        'tva_amount' => 'decimal:2',
        'amount_ttc' => 'decimal:2',
        'confidence_score' => 'decimal:2',
        'meta' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function importedInvoice()
    {
        return $this->belongsTo(Invoice::class, 'imported_invoice_id');
    }

    public function importedExpense()
    {
        return $this->belongsTo(Expense::class, 'imported_expense_id');
    }

    public function scopeSearch($query, ?string $term)
    {
        if (! $term) {
            return $query;
        }

        return $query->where(function ($q) use ($term) {
            $q->where('company_name', 'like', "%{$term}%")
                ->orWhere('reference_number', 'like', "%{$term}%")
                ->orWhere('ocr_text', 'like', "%{$term}%")
                ->orWhere('original_name', 'like', "%{$term}%");
        });
    }

    public function scopeForPeriod($query, ?string $start, ?string $end)
    {
        if ($start) {
            $query->whereDate('document_date', '>=', $start);
        }

        if ($end) {
            $query->whereDate('document_date', '<=', $end);
        }

        return $query;
    }
}
