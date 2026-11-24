<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const TITLE = 'Sản phẩm xác thực thanh toán 5.000đ (không giao hàng)';

    public function up(): void
    {
        $versionIds = DB::table('passport_versions')
            ->where('snapshot_data', 'like', '%"origin":"PAYMENT_CHECK"%')
            ->pluck('version_id');

        $listingIds = DB::table('listings')
            ->where(function ($query) use ($versionIds) {
                $query->where('title', self::TITLE);
                if ($versionIds->isNotEmpty()) $query->orWhereIn('passport_version_id', $versionIds);
            })
            ->pluck('listing_id');

        if ($listingIds->isEmpty()) return;

        DB::transaction(function () use ($listingIds) {
            DB::table('cart_items')->whereIn('listing_id', $listingIds)->delete();
            DB::table('listings')->whereIn('listing_id', $listingIds)->update([
                'status' => 'HIDDEN',
                'updated_at' => now(),
            ]);
        });
    }

    public function down(): void
    {
        // Intentionally irreversible: this production-only verification item must not return to the storefront.
    }
};
