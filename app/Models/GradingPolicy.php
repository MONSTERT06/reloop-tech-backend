<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GradingPolicy extends Model
{
    use HasFactory;

    protected $table = 'grading_policies';
    protected $primaryKey = 'policy_id';

    protected $fillable = [
        'grade_code',
        'grade_label_international',
        'grade_label_vn',
        'criteria',
    ];

    public static function definitions(): array
    {
        return [
            'GRADE_A_PLUS' => [
                'grade_label_international' => '99% / Like New Plus',
                'grade_label_vn' => '99% Like New',
                'criteria' => 'Zin all, pin >= 95%, vỏ đẹp không trầy.',
            ],
            'GRADE_A' => [
                'grade_label_international' => '98% / Excellent',
                'grade_label_vn' => '98% Trầy nhẹ',
                'criteria' => 'Trầy dăm nhẹ góc nhỏ, pin 85%-95%, nguyên bản.',
            ],
            'GRADE_B' => [
                'grade_label_international' => '95% / Bargain',
                'grade_label_vn' => '95% Cấn nhẹ',
                'criteria' => 'Cấn nhẹ/xước nhẹ, pin < 85% hoặc đã thay pin mới ReLoop.',
            ],
            'GRADE_C' => [
                'grade_label_international' => '88% / As-Is',
                'grade_label_vn' => '88% Xước nhiều',
                'criteria' => 'Vỏ xước nhiều, lỗi nhẹ như mất FaceID/TrueTone.',
            ],
        ];
    }

    public static function detailsFor(?string $gradeCode): array
    {
        $definition = self::definitions()[$gradeCode] ?? null;

        return [
            'grade_code' => $gradeCode,
            'grade_label_international' => $definition['grade_label_international'] ?? null,
            'grade_label_vn' => $definition['grade_label_vn'] ?? null,
        ];
    }

    public function getCriteriaAttribute(?string $value): ?string
    {
        return self::definitions()[$this->grade_code]['criteria'] ?? $value;
    }

    public function gradeAssessments(): HasMany
    {
        return $this->hasMany(GradeAssessment::class, 'policy_id', 'policy_id');
    }
}
