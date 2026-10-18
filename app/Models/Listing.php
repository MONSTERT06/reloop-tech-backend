<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Listing extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'listings';
    protected $primaryKey = 'listing_id';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'device_unit_id',
        'passport_version_id',
        'title',
        'price',
        'status',
    ];

    protected $casts = [
        'price' => 'decimal:0',
    ];

    public function deviceUnit(): BelongsTo
    {
        return $this->belongsTo(DeviceUnit::class, 'device_unit_id', 'device_unit_id');
    }

    public function passportVersion(): BelongsTo
    {
        return $this->belongsTo(PassportVersion::class, 'passport_version_id', 'version_id');
    }

    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class, 'listing_id', 'listing_id');
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class, 'listing_id', 'listing_id');
    }

    public function reservations(): HasMany
    {
        return $this->hasMany(Reservation::class, 'listing_id', 'listing_id');
    }

    public function activeReservation(): HasOne
    {
        return $this->hasOne(Reservation::class, 'listing_id', 'listing_id')
            ->where('status', 'ACTIVE')
            ->where('expires_at', '>', now());
    }
}
