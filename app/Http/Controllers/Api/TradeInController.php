<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\BuyerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TradeInController extends Controller
{
    public function __construct(
        protected BuyerService $buyerService
    ) {}

    /**
     * Submit C2B device trade-in request with automatic preliminary valuation.
     * POST /api/v1/trade-in/submit
     */
    public function submit(Request $request): JsonResponse
    {
        $data = $request->validate([
            'model_id' => 'required|integer|exists:product_models,model_id',
            'declared_condition' => 'nullable|string|max:50',
            'condition' => 'nullable|string|max:50',
            'storage_gb' => 'nullable|integer',
            'preliminary_price' => 'nullable|numeric|min:0',
            'evidences' => 'nullable|array',
            'evidences.*.media_url' => 'required|string',
            'evidences.*.evidence_type' => 'nullable|string|max:30',
        ]);

        $tradeIn = $this->buyerService->createTradeInRequest($request->user()->user_id, $data);

        return $this->successResponse($tradeIn, 'Gửi yêu cầu thu mua máy cũ thành công.', 201);
    }

    /**
     * Customer responds to final valuation (ACCEPT / REJECT) within 48 hours.
     * POST /api/v1/trade-in/{id}/respond
     */
    public function respond(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'decision' => 'required|string|in:ACCEPT,REJECT,accept,reject',
        ]);

        $result = $this->buyerService->respondToTradeIn(
            $request->user()->user_id,
            $id,
            strtoupper($data['decision'])
        );

        return $this->successResponse($result, 'Phản hồi báo giá thu mua thành công.');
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
