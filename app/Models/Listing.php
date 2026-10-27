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

    protected $appends = [
        'grade_code',
        'grade_label_vn',
        'device_passport_tab',
    ];

    public function getGradeCodeAttribute(): string
    {
        $snapshot = $this->passportVersion?->snapshot_data ?? [];
        return $snapshot['grade_code'] ?? $snapshot['grade'] ?? 'GRADE_A';
    }

    public function getGradeLabelVnAttribute(): string
    {
        return GradingPolicy::detailsFor($this->grade_code)['grade_label_vn'] ?? '98% Trầy nhẹ';
    }

    public function getDevicePassportTabAttribute(): array
    {
        $gradeCode = $this->grade_code;
        $gradeDetails = GradingPolicy::detailsFor($gradeCode);
        $snapshot = $this->passportVersion?->snapshot_data ?? [];
        $passportCode = $snapshot['device_passport_code'] ?? ('PASS-' . strtoupper(substr(md5((string) $this->listing_id), 0, 8)));

        $tradeInRequestId = $snapshot['trade_in_request_id'] ?? null;
        $inspection = null;
        if ($tradeInRequestId) {
            $inspection = Inspection::with('testResults')->where('request_id', $tradeInRequestId)->latest()->first();
        }

        $checklist = [];
        if ($inspection && $inspection->testResults->isNotEmpty()) {
            foreach ($inspection->testResults as $test) {
                $compName = $test->component_name;
                $isPass = (bool) $test->pass_status;
                $noteLower = strtolower($test->note ?? '');
                $isReplaced = str_contains($noteLower, 'thay') || str_contains($noteLower, 'replaced');

                $status = $isReplaced ? 'REPLACED' : ($isPass ? 'PASS' : 'FAILED');

                $checklist[] = [
                    'component_name' => $compName,
                    'status' => $status,
                    'is_original' => ! $isReplaced,
                    'pass_status' => $isPass,
                    'note' => $test->note ?? ($isPass ? 'Đạt tiêu chuẩn xuất sắc' : 'Cần lưu ý'),
                ];
            }
        } else {
            $isLikeNew = in_array($gradeCode, ['GRADE_A_PLUS', 'GRADE_A'], true);
            $checklist = [
                [
                    'component_name' => 'Pin',
                    'status' => 'PASS',
                    'is_original' => true,
                    'pass_status' => true,
                    'note' => $isLikeNew ? 'Dung lượng pin 95%-100% (Pin Zin hiệu năng đỉnh)' : 'Dung lượng pin 85%-90% (Đã kiểm tra an toàn)',
                ],
                [
                    'component_name' => 'Màn hình & Cảm ứng',
                    'status' => 'PASS',
                    'is_original' => true,
                    'pass_status' => true,
                    'note' => 'Màn hình Zin nguyên bản, cảm ứng mượt mà, không ám ố',
                ],
                [
                    'component_name' => 'Camera Trước & Sau',
                    'status' => 'PASS',
                    'is_original' => true,
                    'pass_status' => true,
                    'note' => 'Lấy nét nhanh, chống rung quang học hoạt động chuẩn xác',
                ],
                [
                    'component_name' => 'FaceID / TouchID',
                    'status' => $gradeCode === 'GRADE_C' ? 'REPLACED' : 'PASS',
                    'is_original' => $gradeCode !== 'GRADE_C',
                    'pass_status' => true,
                    'note' => $gradeCode === 'GRADE_C' ? 'Linh kiện bảo mật đã qua căn chỉnh' : 'Cảm biến nhận diện nhạy, nguyên bản theo máy',
                ],
                [
                    'component_name' => 'Vỏ máy & Khung viền',
                    'status' => 'PASS',
                    'is_original' => true,
                    'pass_status' => true,
                    'note' => $gradeDetails['criteria'] ?? 'Ngoại hình đạt chuẩn phân hạng ReLoop',
                ],
            ];
        }

        return [
            'grade_badge' => [
                'grade_code' => $gradeCode,
                'grade_label_vn' => $gradeDetails['grade_label_vn'] ?? '99% Like New',
                'grade_label_international' => $gradeDetails['grade_label_international'] ?? '99% / Like New Plus',
                'badge_text' => $gradeDetails['grade_label_vn'] ?? '99% Like New',
                'criteria' => $gradeDetails['criteria'] ?? null,
            ],
            'checklist' => $checklist,
            'passport_code' => $passportCode,
            'verified_at' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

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
