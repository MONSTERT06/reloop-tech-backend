<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TradeInQuestionnaireRequest;
use App\Models\TradeInRequest;
use App\Services\BuyerService;
use App\Services\LogisticsService;
use App\Services\ValuationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TradeInRequestController extends Controller
{
    public function __construct(
        protected BuyerService $buyerService,
        protected ValuationService $valuationService,
        protected LogisticsService $logisticsService
    ) {}

    /**
     * Instant preliminary estimate based on 3-step KEH questionnaire without database persistence.
     * POST /api/v1/trade-in/estimate
     */
    public function estimate(TradeInQuestionnaireRequest $request): JsonResponse
    {
        $valuation = $this->valuationService->calculateInstantValuation(
            (int) $request->input('model_id'),
            $request->validated()
        );

        return $this->successResponse([
            'preliminary_price' => $valuation['preliminary_price'],
            'summary_selections' => $valuation['summary_selections'],
            'quote_expires_at' => $valuation['quote_expires_at'],
        ], 'Tính giá sơ bộ tức thì thành công.');
    }

    /**
     * Submit C2B device trade-in request with 3-step questionnaire and instant preliminary valuation.
     * POST /api/v1/trade-in/submit
     */
    public function submit(TradeInQuestionnaireRequest $request): JsonResponse
    {
        $tradeIn = $this->buyerService->createTradeInRequest(
            $request->user()->user_id,
            $request->validated()
        );

        return $this->successResponse($tradeIn, 'Gửi yêu cầu thu mua máy cũ thành công.', 201);
    }

    /**
     * Customer responds to final valuation (ACCEPT / REJECT) within 48 hours.
     * When REJECTed, Shopee Reverse Logistics is automatically initiated.
     * POST /api/v1/trade-in/{id}/respond
     */
    public function respond(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'decision' => 'required|string|in:ACCEPT,REJECT,accept,reject',
            'rejection_reason' => 'nullable|string|max:255',
        ]);

        $result = $this->buyerService->respondToTradeIn(
            $request->user()->user_id,
            $id,
            strtoupper($data['decision']),
            $data['rejection_reason'] ?? null
        );

        return $this->successResponse($result, 'Phản hồi báo giá thu mua thành công.');
    }

    /**
     * Get real-time tracking timeline for a trade-in shipment.
     * GET /api/v1/trade-in/{id}/tracking
     */
    public function tracking(Request $request, string $id): JsonResponse
    {
        $timeline = $this->logisticsService->getTrackingTimeline($id);

        return $this->successResponse($timeline, 'Lấy thông tin lộ trình vận đơn thành công.');
    }

    /**
     * Update logistics status of a trade-in shipment (Carrier / Admin / Webhook).
     * POST /api/v1/trade-in/{id}/logistics-status
     */
    public function updateLogisticsStatus(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'status' => 'required|string',
            'note' => 'nullable|string|max:500',
            'location' => 'nullable|string|max:100',
        ]);

        $tradeIn = TradeInRequest::where('request_id', $id)
            ->orWhere('tracking_code', $id)
            ->firstOrFail();

        $updated = $this->logisticsService->updateLogisticsStatus(
            $tradeIn,
            $data['status'],
            $data['note'] ?? null,
            $data['location'] ?? null
        );

        return $this->successResponse($updated, 'Cập nhật trạng thái vận đơn thành công.');
    }

    /**
     * Get details of a trade-in request.
     * GET /api/v1/trade-in/{id}
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $tradeIn = $this->buyerService->getTradeInDetail($request->user()->user_id, $id);

        return $this->successResponse($tradeIn, 'Lấy thông tin yêu cầu thu mua thành công.');
    }
}
