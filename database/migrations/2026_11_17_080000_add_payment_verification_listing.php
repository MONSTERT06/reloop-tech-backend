<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration
{
    private const TITLE = 'Sản phẩm xác thực thanh toán 5.000đ (không giao hàng)';

    public function up(): void
    {
        // One low-value production listing for a real VietQR reconciliation check; test databases use fixtures instead.
        if (! app()->environment('production')) return;
        if (DB::table('listings')->where('title', self::TITLE)->exists()) return;

        DB::transaction(function () {
            $now = now();
            $categoryId = DB::table('categories')->where('name', 'Điện thoại')->value('category_id')
                ?: DB::table('categories')->insertGetId(['name' => 'Điện thoại', 'parent_category_id' => null, 'created_at' => $now, 'updated_at' => $now]);
            $brandId = DB::table('brands')->where('name', 'ReLoop')->value('brand_id')
                ?: DB::table('brands')->insertGetId(['name' => 'ReLoop', 'created_at' => $now, 'updated_at' => $now]);
            $modelId = DB::table('product_models')->where('category_id', $categoryId)->where('brand_id', $brandId)
                ->where('model_name', 'Xác thực thanh toán 5.000đ')->value('model_id')
                ?: DB::table('product_models')->insertGetId(['category_id' => $categoryId, 'brand_id' => $brandId, 'model_name' => 'Xác thực thanh toán 5.000đ', 'created_at' => $now, 'updated_at' => $now]);

            $deviceId = (string) Str::uuid();
            $passportId = (string) Str::uuid();
            $versionId = (string) Str::uuid();
            DB::table('device_units')->insert(['device_unit_id' => $deviceId, 'model_id' => $modelId, 'ownership_status' => 'COMPANY', 'physical_status' => 'AVAILABLE', 'created_at' => $now, 'updated_at' => $now]);
            DB::table('device_passports')->insert(['passport_id' => $passportId, 'device_unit_id' => $deviceId, 'current_version' => 1, 'status' => 'VERIFIED', 'created_at' => $now, 'updated_at' => $now]);
            DB::table('passport_versions')->insert([
                'version_id' => $versionId, 'passport_id' => $passportId, 'lifecycle_cycle_id' => null, 'version_number' => 1,
                'snapshot_data' => json_encode([
                    'origin' => 'PAYMENT_CHECK', 'grade_code' => 'UNKNOWN', 'device_passport_code' => 'PASS-PAYMENT-5000', 'verified_at' => $now->toIso8601String(),
                    'checklist' => [['component_name' => 'Mục đích sử dụng', 'status' => 'PASS', 'pass_status' => true, 'is_original' => null, 'note' => 'Chỉ dùng xác thực quy trình VietQR/SePay; không giao thiết bị vật lý.']],
                ], JSON_UNESCAPED_UNICODE),
                'status' => 'ACTIVE', 'frozen_at' => $now, 'created_at' => $now, 'updated_at' => $now,
            ]);
            DB::table('listings')->insert([
                'listing_id' => (string) Str::uuid(), 'device_unit_id' => $deviceId, 'passport_version_id' => $versionId,
                'title' => self::TITLE, 'price' => 5000, 'status' => 'ACTIVE', 'image_url' => null,
                'description' => 'Listing giá thấp dành riêng cho kiểm tra quy trình tạo VietQR và đối soát thanh toán. Không giao thiết bị vật lý.',
                'created_at' => $now, 'updated_at' => $now,
            ]);
        });
    }

    public function down(): void
    {
        $listing = DB::table('listings')->where('title', self::TITLE)->first();
        if (!$listing) return;
        DB::table('device_units')->where('device_unit_id', $listing->device_unit_id)->delete();
    }
};
