<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderReceiptService
{
    public function confirm(User $buyer, string $id): Order
    {
        return DB::transaction(function () use ($buyer, $id) {
            $order = Order::where('buyer_id', $buyer->user_id)->whereKey($id)->lockForUpdate()->firstOrFail();
            $order->load('fulfillment');

            if ($order->buyer_received_at) return $order;

            $delivered = $order->fulfillment?->status === 'DELIVERED' || in_array($order->status, ['DELIVERED', 'COMPLETED'], true);
            if (! $delivered) {
                throw ValidationException::withMessages(['order' => ['Chỉ xác nhận đã nhận sau khi đơn vị vận chuyển ghi nhận giao hàng thành công.']]);
            }

            $order->forceFill([
                'buyer_received_at' => now(),
                'status' => in_array($order->status, ['PAID', 'DELIVERED'], true) ? 'COMPLETED' : $order->status,
            ])->save();

            return $order->fresh(['items', 'payments.transactions', 'fulfillment', 'cancellation']);
        }, 3);
    }
}
