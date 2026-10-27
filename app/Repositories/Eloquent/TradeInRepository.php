<?php

namespace App\Repositories\Eloquent;

use App\Models\Acquisition;
use App\Models\CustodyRecord;
use App\Models\DeviceIdentifier;
use App\Models\DevicePassport;
use App\Models\DeviceUnit;
use App\Models\GradeAssessment;
use App\Models\Inspection;
use App\Models\LifecycleCycle;
use App\Models\Listing;
use App\Models\PassportVersion;
use App\Models\Payout;
use App\Models\ProductModel;
use App\Models\QuoteDecision;
use App\Models\TestResult;
use App\Models\TradeInRequest;
use App\Models\User;
use App\Models\Valuation;
use App\Repositories\Contracts\TradeInRepositoryInterface;
use App\Services\ValuationService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class TradeInRepository implements TradeInRepositoryInterface
{
    public function __construct(
        protected ?ValuationService $valuationService = null
    ) {
        $this->valuationService = $valuationService ?? app(ValuationService::class);
    }

    public function getPendingQueue(): Collection
    {
        return TradeInRequest::with(['user', 'productModel', 'evidences'])
            ->whereIn('status', ['SUBMITTED', 'RECEIVED', 'INSPECTING'])
            ->latest()
            ->get();
    }

    public function findRequestById(string $requestId): ?TradeInRequest
    {
        return TradeInRequest::with([
            'user',
            'productModel',
            'evidences',
            'inspections.testResults',
            'inspections.gradeAssessments',
            'inspections.valuations.acquisition.payouts',
        ])->find($requestId);
    }

    public function findValuationById(string $valuationId): ?Valuation
    {
        return Valuation::with([
            'inspection.tradeInRequest.user',
            'inspection.tradeInRequest.productModel',
            'decisions',
            'acquisition.payouts',
        ])->find($valuationId);
    }

    public function findPayoutById(string $payoutId): ?Payout
    {
        return Payout::with([
            'acquisition.valuation.inspection.tradeInRequest.user',
            'acquisition.valuation.inspection.tradeInRequest.productModel',
        ])->find($payoutId);
    }

    public function calculatePreliminaryPrice(int $modelId, array $attributes = []): float
    {
        return $this->valuationService->calculatePreliminaryPrice($modelId, $attributes);
    }

    public function createTradeInRequest(string $userId, array $data): TradeInRequest
    {
        $valuation = $this->valuationService->calculateInstantValuation((int) $data['model_id'], $data);

        $tradeIn = TradeInRequest::create([
            'user_id' => $userId,
            'model_id' => (int) $data['model_id'],
            'status' => 'SUBMITTED',
            'preliminary_price' => $valuation['preliminary_price'],
            'cosmetic_condition' => $data['cosmetic_condition'] ?? null,
            'screen_status' => $data['screen_status'] ?? null,
            'battery_status' => $data['battery_status'] ?? null,
            'accessories' => $data['accessories'] ?? null,
            'storage_gb' => isset($data['storage_gb']) ? (int) $data['storage_gb'] : null,
            'summary_selections' => $valuation['summary_selections'],
            'quote_expires_at' => $valuation['quote_expires_at'],
        ]);

        if (! empty($data['evidences']) && is_array($data['evidences'])) {
            foreach ($data['evidences'] as $evidence) {
                if (is_array($evidence) && ! empty($evidence['media_url'])) {
                    $tradeIn->evidences()->create([
                        'media_url' => $evidence['media_url'],
                        'evidence_type' => $evidence['evidence_type'] ?? 'PHOTO',
                    ]);
                }
            }
        }

        return $tradeIn->load(['productModel.brand', 'productModel.category', 'evidences']);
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

    public function respondToValuation(string $identifier, string $decision, string $userId): array
    {
        $valuation = Valuation::with(['inspection.tradeInRequest'])->find($identifier);
        if (! $valuation) {
            $valuation = Valuation::whereHas('inspection', function ($query) use ($identifier) {
                $query->where('request_id', $identifier);
            })->with(['inspection.tradeInRequest'])->latest()->first();
        }

        if (! $valuation) {
            throw ValidationException::withMessages([
                'trade_in' => ['Không tìm thấy thông tin báo giá hoặc yêu cầu thu mua tương ứng.'],
            ]);
        }

        $tradeInRequest = $valuation->inspection->tradeInRequest;

        if ($tradeInRequest->user_id !== $userId) {
            $user = User::find($userId);
            $isAdmin = $user && $user->roles()->where('role_code', 'ADMIN')->exists();
            if (! $isAdmin) {
                throw ValidationException::withMessages([
                    'auth' => ['Bạn không có quyền phản hồi báo giá của yêu cầu này.'],
                ]);
            }
        }

        // Check 48h expiration
        if ($valuation->expired_at < now() || $valuation->status === 'EXPIRED') {
            $valuation->update(['status' => 'EXPIRED']);
            $tradeInRequest->update(['status' => 'EXPIRED']);

            throw ValidationException::withMessages([
                'valuation' => ['Báo giá định giá đã hết hạn (quá thời hạn 48 giờ).'],
            ]);
        }

        if ($valuation->status !== 'PENDING') {
            throw ValidationException::withMessages([
                'valuation' => ["Báo giá này đã được phản hồi trước đó (trạng thái: {$valuation->status})."],
            ]);
        }

        $decisionUpper = strtoupper(trim($decision));
        if (! in_array($decisionUpper, ['ACCEPT', 'REJECT'], true)) {
            throw ValidationException::withMessages([
                'decision' => ['Quyết định phản hồi phải là ACCEPT hoặc REJECT.'],
            ]);
        }

        return DB::transaction(function () use ($valuation, $tradeInRequest, $decisionUpper) {
            QuoteDecision::create([
                'valuation_id' => $valuation->valuation_id,
                'user_decision' => $decisionUpper,
                'decided_at' => now(),
            ]);

            if ($decisionUpper === 'ACCEPT') {
                $valuation->update(['status' => 'ACCEPTED']);
                $tradeInRequest->update(['status' => 'ACCEPTED']);

                $acquisition = Acquisition::create([
                    'valuation_id' => $valuation->valuation_id,
                    'acquired_at' => now(),
                    'status' => 'ACQUIRED',
                ]);

                $payout = Payout::create([
                    'acquisition_id' => $acquisition->acquisition_id,
                    'amount' => $valuation->final_price,
                    'status' => 'PENDING',
                ]);

                return [
                    'decision' => $decisionUpper,
                    'valuation' => $valuation->fresh(),
                    'trade_in_request' => $tradeInRequest->fresh(),
                    'acquisition' => $acquisition,
                    'payout' => $payout,
                ];
            }

            // REJECT
            $valuation->update(['status' => 'REJECTED']);
            $tradeInRequest->update(['status' => 'REJECTED']);

            return [
                'decision' => $decisionUpper,
                'valuation' => $valuation->fresh(),
                'trade_in_request' => $tradeInRequest->fresh(),
            ];
        });
    }

    public function getPayouts(?string $status = null): Collection
    {
        $query = Payout::with([
            'acquisition.valuation.inspection.tradeInRequest.user',
            'acquisition.valuation.inspection.tradeInRequest.productModel',
            'acquisition.valuation.inspection.gradeAssessments',
        ])->latest();

        if ($status) {
            $query->where('status', strtoupper($status));
        }

        return $query->get();
    }

    public function approvePayout(string $payoutId, string $adminId, array $deviceData = []): array
    {
        return DB::transaction(function () use ($payoutId, $adminId, $deviceData) {
            $payout = Payout::with([
                'acquisition.valuation.inspection.tradeInRequest.productModel',
                'acquisition.valuation.inspection.gradeAssessments',
            ])->findOrFail($payoutId);

            if ($payout->status === 'PAID_OUT') {
                throw ValidationException::withMessages([
                    'payout' => ['Khoản chi này đã được thanh toán trước đó.'],
                ]);
            }

            // 1. Mark Payout PAID_OUT
            $payout->update(['status' => 'PAID_OUT']);

            // 2. Mark Acquisition COMPLETED
            $acquisition = $payout->acquisition;
            if ($acquisition) {
                $acquisition->update(['status' => 'COMPLETED']);
            }

            // 3. Mark TradeInRequest PAID_OUT
            $tradeInRequest = $acquisition?->valuation?->inspection?->tradeInRequest;
            if ($tradeInRequest) {
                $tradeInRequest->update(['status' => 'PAID_OUT']);
            }

            // 4. Create new DeviceUnit into inventory (IN_STOCK)
            $deviceUnit = DeviceUnit::create([
                'model_id' => $tradeInRequest->model_id,
                'ownership_status' => 'COMPANY',
                'physical_status' => 'IN_STOCK',
            ]);

            // 5. Create DeviceIdentifier
            $serialNumber = $deviceData['serial_number'] ?? ('SN-'.strtoupper(Str::random(10)));
            $imei = $deviceData['imei'] ?? ('IMEI-'.mt_rand(100000000000000, 999999999999999));
            $identifier = DeviceIdentifier::create([
                'device_unit_id' => $deviceUnit->device_unit_id,
                'serial_number' => $serialNumber,
                'imei' => $imei,
            ]);

            // 6. Start LifecycleCycle
            $cycle = LifecycleCycle::create([
                'device_unit_id' => $deviceUnit->device_unit_id,
                'cycle_number' => 1,
                'current_stage' => 'IN_STOCK',
            ]);

            // 7. Record CustodyRecord
            $custody = CustodyRecord::create([
                'device_unit_id' => $deviceUnit->device_unit_id,
                'holder_type' => 'WAREHOUSE',
                'holder_id' => $adminId,
            ]);

            // 8. Create DevicePassport & PassportVersion
            $gradeAssessment = $acquisition?->valuation?->inspection?->gradeAssessments()->latest()->first();
            $gradeCode = $gradeAssessment ? $gradeAssessment->grade_code : 'GRADE_A';

            $passport = DevicePassport::create([
                'device_unit_id' => $deviceUnit->device_unit_id,
                'current_version' => 1,
                'status' => 'VERIFIED',
            ]);

            $passportCode = 'PASS-'.strtoupper(Str::random(8));
            $passportVersion = PassportVersion::create([
                'passport_id' => $passport->passport_id,
                'version_number' => 1,
                'snapshot_data' => [
                    'device_passport_code' => $passportCode,
                    'grade' => $gradeCode,
                    'serial_number' => $serialNumber,
                    'imei' => $imei,
                    'model_name' => $tradeInRequest?->productModel?->model_name ?? 'Smartphone',
                    'acquired_price' => (float) $payout->amount,
                    'origin' => 'TRADE_IN',
                    'trade_in_request_id' => $tradeInRequest?->request_id,
                    'acquisition_id' => $acquisition?->acquisition_id,
                ],
            ]);

            return [
                'payout' => $payout->fresh(),
                'acquisition' => $acquisition?->fresh(),
                'trade_in_request' => $tradeInRequest?->fresh(),
                'device_unit' => $deviceUnit->fresh(),
                'identifier' => $identifier,
                'lifecycle_cycle' => $cycle,
                'custody' => $custody,
                'device_passport' => $passport,
                'passport_version' => $passportVersion,
            ];
        });
    }
}
