<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Client extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = ['user_id', 'name', 'email', 'phone', 'address', 'company', 'notes'];

    // ── Relations ───────────────────────────────────────────────────────────────
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function invoices()
    {
        return $this->hasMany(Invoice::class);
    }

    // ── Computed ────────────────────────────────────────────────────────────────
    public function getTotalRevenueAttribute(): float
    {
        return $this->invoices()->sum('total_ttc');
    }

    public function getInvoiceCountAttribute(): int
    {
        return $this->invoices()->count();
    }

    // ── Scopes ──────────────────────────────────────────────────────────────────
    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('name',    'like', "%{$term}%")
              ->orWhere('email', 'like', "%{$term}%")
              ->orWhere('phone', 'like', "%{$term}%")
              ->orWhere('company', 'like', "%{$term}%");
        });
    }
}
