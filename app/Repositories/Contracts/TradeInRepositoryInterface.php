<?php

namespace App\Repositories\Contracts;

use App\Models\Inspection;
use App\Models\TradeInRequest;
use Illuminate\Database\Eloquent\Collection;

interface TradeInRepositoryInterface
{
    public function getPendingQueue(): Collection;

    public function findRequestById(string $requestId): ?TradeInRequest;

    public function createInspection(array $data): Inspection;

    public function addTestResult(string $inspectionId, array $resultData): void;

    public function recordGradeAssessment(string $inspectionId, int $policyId, string $gradeCode): void;

    public function createValuation(string $inspectionId, float $finalPrice, int $validHours = 48): mixed;
}
