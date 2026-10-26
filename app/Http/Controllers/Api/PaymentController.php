<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(
        protected PaymentService $paymentService
    ) {}

    /**
     * Generate sandbox payment checkout URL and QR code.
     * POST /api/v1/buyer/orders/{id}/pay
     */
    public function createPaymentUrl(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'provider' => 'nullable|string|in:MOMO,VNPAY,BANKING,momo,vnpay,banking',
        ]);

        $provider = strtoupper($data['provider'] ?? 'MOMO');
        $result = $this->paymentService->createPaymentUrl($id, $request->user()->user_id, $provider);

        return $this->successResponse($result, 'Khởi tạo giao dịch thanh toán thành công.', 201);
    }

    /**
     * Webhook callback from payment gateway.
     * POST /api/v1/payment/callback
     */
    public function callback(Request $request): JsonResponse
    {
        $payload = $request->all();

        // Extract idempotency key from header or body if available
        $idempotencyKey = $request->header('X-Idempotency-Key') ?? $request->input('idempotency_key');
        if ($idempotencyKey) {
            $payload['idempotency_key'] = $idempotencyKey;
        }

        $result = $this->paymentService->handleCallback($payload);

        return $this->successResponse(
            $result,
            $result['message'] ?? 'Xử lý callback thanh toán thành công.'
        );
    }
}
