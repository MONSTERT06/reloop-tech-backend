<?php

namespace App\Repositories\Eloquent;

use App\Models\GradeAssessment;
use App\Models\Inspection;
use App\Models\TestResult;
use App\Models\TradeInRequest;
use App\Models\Valuation;
use App\Repositories\Contracts\TradeInRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;

class TradeInRepository implements TradeInRepositoryInterface
{
    public function getPendingQueue(): Collection
    {
        return TradeInRequest::with(['user', 'productModel', 'evidences'])
            ->whereIn('status', ['SUBMITTED', 'RECEIVED', 'INSPECTING'])
            ->latest()
            ->get();
    }

    public function findRequestById(string $requestId): ?TradeInRequest
    {
        return TradeInRequest::with(['user', 'productModel', 'evidences', 'inspections.testResults', 'inspections.valuations'])
            ->find($requestId);
    }

    public function createInspection(array $data): Inspection
    {
        return Inspection::create($data);
    }

    public function addTestResult(string $inspectionId, array $resultData): void
    {
        TestResult::create(array_merge($resultData, ['inspection_id' => $inspectionId]));
    }

    public function recordGradeAssessment(string $inspectionId, int $policyId, string $gradeCode): void
    {
        GradeAssessment::create([
            'inspection_id' => $inspectionId,
            'policy_id' => $policyId,
            'grade_code' => $gradeCode,
        ]);
    }

    public function createValuation(string $inspectionId, float $finalPrice, int $validHours = 48): Valuation
    {
        return Valuation::create([
            'inspection_id' => $inspectionId,
            'final_price' => $finalPrice,
            'expired_at' => now()->addHours($validHours),
            'status' => 'PENDING',
        ]);
    }
}
