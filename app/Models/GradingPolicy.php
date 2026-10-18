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
        'criteria',
    ];

    public function gradeAssessments(): HasMany
    {
        return $this->hasMany(GradeAssessment::class, 'policy_id', 'policy_id');
    }
}
