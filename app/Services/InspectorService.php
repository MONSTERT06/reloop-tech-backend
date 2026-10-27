<?php

namespace App\Services;

use App\Models\DevicePassport;
use App\Models\DeviceUnit;
use App\Models\Inspection;
use App\Models\PassportVersion;
use App\Models\TradeInRequest;
use App\Models\GradingPolicy;
use Illuminate\Validation\ValidationException;
use App\Repositories\Contracts\TradeInRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class InspectorService
{
    public function __construct(
        protected TradeInRepositoryInterface $tradeInRepository
    ) {}

    /**
     * Get list of trade-in requests awaiting inspection.
     */
    public function getPendingQueue(): Collection
    {
        return $this->tradeInRepository->getPendingQueue();
    }

    /**
     * Start an inspection on a trade-in request.
     */
    public function startInspection(string $requestId, string $inspectorId): Inspection
    {
        $request = TradeInRequest::findOrFail($requestId);
        $request->update(['status' => 'INSPECTING']);

        app(LogisticsService::class)->updateLogisticsStatus(
            $request,
            LogisticsService::STATUS_IN_INSPECTION,
            'Kỹ thuật viên đã tiếp nhận máy và bắt đầu thẩm định chẩn đoán chi tiết.'
        );

        return $this->tradeInRepository->createInspection([
            'request_id' => $requestId,
            'inspector_id' => $inspectorId,
            'status' => 'IN_PROGRESS',
        ]);
    }

    /**
     * Submit diagnostic test results for an inspection.
     */
    public function submitTestResults(string $inspectionId, array $results): void
    {
        foreach ($results as $item) {
            $this->tradeInRepository->addTestResult($inspectionId, [
                'component_name' => $item['component_name'],
                'pass_status' => (bool) $item['pass_status'],
                'note' => $item['note'] ?? null,
            ]);
        }
    }

    /**
     * Grade device according to grading policy.
     */
    public function assessGrade(string $inspectionId, int $policyId, string $gradeCode): void
    {
        $policy = GradingPolicy::findOrFail($policyId);
        if ($policy->grade_code !== $gradeCode || ! array_key_exists($gradeCode, GradingPolicy::definitions())) {
            throw ValidationException::withMessages([
                'grade_code' => ['Mã phân hạng không khớp với policy đã chọn.'],
            ]);
        }

        $this->tradeInRepository->recordGradeAssessment($inspectionId, $policyId, $gradeCode);
    }

    /**
     * Issue valuation with 48 hours validity.
     */
    public function issueValuation(string $inspectionId, float $finalPrice, int $validHours = 48): mixed
    {
        return DB::transaction(function () use ($inspectionId, $finalPrice, $validHours) {
            $valuation = $this->tradeInRepository->createValuation($inspectionId, $finalPrice, $validHours);

            $inspection = Inspection::findOrFail($inspectionId);
            $inspection->update(['status' => 'COMPLETED']);
            $inspection->tradeInRequest->update(['status' => 'VALUATED']);

            app(LogisticsService::class)->updateLogisticsStatus(
                $inspection->tradeInRequest,
                LogisticsService::STATUS_FINAL_QUOTE_PENDING,
                'Đã phát hành báo giá cuối cùng, chờ khách hàng xác nhận trong 48 giờ.'
            );

            return $valuation;
        });
    }

    /**
     * Issue or update a Device Passport with version snapshot.
     */
    public function createPassportSnapshot(string $deviceUnitId, array $snapshotData): PassportVersion
    {
        return DB::transaction(function () use ($deviceUnitId, $snapshotData) {
            $gradeCode = $snapshotData['grade_code'] ?? $snapshotData['grade'] ?? null;
            $snapshotData = array_merge($snapshotData, GradingPolicy::detailsFor($gradeCode));

            $passport = DevicePassport::firstOrCreate(
                ['device_unit_id' => $deviceUnitId],
                ['current_version' => 1, 'status' => 'VERIFIED']
            );

            $newVersionNumber = $passport->versions()->count() + 1;
            $passport->update(['current_version' => $newVersionNumber]);

            return PassportVersion::create([
                'passport_id' => $passport->passport_id,
                'version_number' => $newVersionNumber,
                'snapshot_data' => $snapshotData,
            ]);
        });
    }
}
