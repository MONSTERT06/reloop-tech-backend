<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payout extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'payouts';
    protected $primaryKey = 'payout_id';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'acquisition_id',
        'amount',
        'status',
    ];

    protected $casts = [
        'amount' => 'decimal:0',
    ];

    public function acquisition(): BelongsTo
    {
        return $this->belongsTo(Acquisition::class, 'acquisition_id', 'acquisition_id');
    }
}
