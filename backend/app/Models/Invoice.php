<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Invoice extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id', 'client_id', 'invoice_number', 'date', 'due_date',
        'status', 'total_ht', 'tva_rate', 'tva_amount', 'total_ttc', 'notes',
    ];

    protected $casts = [
        'date'      => 'date',
        'due_date'  => 'date',
        'total_ht'  => 'decimal:2',
        'tva_rate'  => 'decimal:2',
        'tva_amount'=> 'decimal:2',
        'total_ttc' => 'decimal:2',
    ];

    // Statuses: draft, sent, paid, cancelled
    const STATUS_DRAFT     = 'draft';
    const STATUS_SENT      = 'sent';
    const STATUS_PAID      = 'paid';
    const STATUS_CANCELLED = 'cancelled';

    // ── Relations ───────────────────────────────────────────────────────────────
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function client()
    {
        return $this->belongsTo(Client::class)->withTrashed();
    }

    public function items()
    {
        return $this->hasMany(InvoiceItem::class);
    }

    // ── Helpers ─────────────────────────────────────────────────────────────────
    public function recalculate(): void
    {
        $totalHt    = $this->items()->sum(\DB::raw('quantity * unit_price'));
        $tvaAmount  = round($totalHt * ($this->tva_rate / 100), 2);
        $totalTtc   = round($totalHt + $tvaAmount, 2);

        $this->update([
            'total_ht'   => $totalHt,
            'tva_amount' => $tvaAmount,
            'total_ttc'  => $totalTtc,
        ]);
    }

    // ── Scopes ──────────────────────────────────────────────────────────────────
    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('invoice_number', 'like', "%{$term}%")
              ->orWhereHas('client', fn($cq) => $cq->where('name', 'like', "%{$term}%"));
        });
    }

    public function scopeForPeriod($query, ?string $start, ?string $end)
    {
        if ($start) $query->where('date', '>=', $start);
        if ($end)   $query->where('date', '<=', $end);
        return $query;
    }

    public function scopeByStatus($query, ?string $status)
    {
        return $status ? $query->where('status', $status) : $query;
    }

    // ── Static ──────────────────────────────────────────────────────────────────
    public static function generateNumber(): string
    {
        $year  = now()->year;
        $month = now()->format('m');
        $count = static::whereYear('created_at', $year)->count() + 1;
        return sprintf('INV-%d%s-%04d', $year, $month, $count);
    }
}
