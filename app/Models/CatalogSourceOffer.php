<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CatalogSourceOffer extends Model
{
    use HasUuids;
    protected $guarded = [];
    protected $casts = ['payload' => 'array', 'issues' => 'array', 'needs_review' => 'boolean', 'ram_gb' => 'decimal:4', 'storage_gb' => 'decimal:4'];

    public function demoListing(): BelongsTo
    {
        return $this->belongsTo(Listing::class, 'demo_listing_id', 'listing_id');
    }

    public function importRows(): HasMany
    {
        return $this->hasMany(CatalogImportRow::class, 'offer_id');
    }
}
