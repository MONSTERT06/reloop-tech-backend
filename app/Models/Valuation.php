<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Valuation extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'valuations';
    protected $primaryKey = 'valuation_id';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'inspection_id',
        'final_price',
        'expired_at',
        'status',
    ];

    protected $casts = [
        'final_price' => 'decimal:0',
        'expired_at' => 'datetime',
    ];

    public function inspection(): BelongsTo
    {
        return $this->belongsTo(Inspection::class, 'inspection_id', 'inspection_id');
    }

    public function decisions(): HasMany
    {
        return $this->hasMany(QuoteDecision::class, 'valuation_id', 'valuation_id');
    }

    public function acquisition(): HasOne
    {
        return $this->hasOne(Acquisition::class, 'valuation_id', 'valuation_id');
    }
}
