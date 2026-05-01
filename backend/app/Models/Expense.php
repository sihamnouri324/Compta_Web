<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Expense extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = ['user_id', 'category', 'description', 'amount', 'date', 'receipt_path', 'is_deductible', 'notes'];

    protected $casts = [
        'date'   => 'date',
        'amount' => 'decimal:2',
    ];

    public const CATEGORIES = [
        'transport',
        'materiel',
        'logiciel',
        'loyer',
        'salaires',
        'marketing',
        'fournitures',
        'services',
        'impots',
        'autres',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('description', 'like', "%{$term}%")
              ->orWhere('category',  'like', "%{$term}%");
        });
    }

    public function scopeForPeriod($query, ?string $start, ?string $end)
    {
        if ($start) $query->where('date', '>=', $start);
        if ($end)   $query->where('date', '<=', $end);
        return $query;
    }
}
