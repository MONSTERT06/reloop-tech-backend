<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PassportVersion extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'passport_versions';
    protected $primaryKey = 'version_id';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'passport_id',
        'lifecycle_cycle_id',
        'version_number',
        'snapshot_data',
        'status',
        'frozen_at',
    ];

    protected $casts = [
        'version_number' => 'integer',
        'snapshot_data' => 'array',
        'frozen_at' => 'datetime',
    ];

    public function passport(): BelongsTo
    {
        return $this->belongsTo(DevicePassport::class, 'passport_id', 'passport_id');
    }

    public function listings(): HasMany
    {
        return $this->hasMany(Listing::class, 'passport_version_id', 'version_id');
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class, 'passport_version_id', 'version_id');
    }
}
