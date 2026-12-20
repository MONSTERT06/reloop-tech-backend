<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReverseShipment extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'reverse_shipments';
    protected $primaryKey = 'shipment_id';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'request_id',
        'valuation_id',
        'tracking_code',
        'carrier_name',
        'recipient_name',
        'recipient_phone',
        'return_address',
        'rejection_reason',
        'status',
        'receipt_status',
        'audit_note',
        'shipped_at',
        'delivered_at',
        'confirmation_due_at',
        'recipient_confirmed_at',
        'disputed_at',
    ];

    protected $casts = [
        'shipped_at' => 'datetime',
        'delivered_at' => 'datetime',
        'confirmation_due_at' => 'datetime',
        'recipient_confirmed_at' => 'datetime',
        'disputed_at' => 'datetime',
    ];

    public function tradeInRequest(): BelongsTo
    {
        return $this->belongsTo(TradeInRequest::class, 'request_id', 'request_id');
    }

    public function valuation(): BelongsTo
    {
        return $this->belongsTo(Valuation::class, 'valuation_id', 'valuation_id');
    }
}
