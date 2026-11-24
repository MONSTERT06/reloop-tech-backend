<?php

namespace App\Services;

use App\Models\{CarrierShipment, Order, Payment, PaymentTransaction, Reservation, User};
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderPaymentMethodService
{
    public function change(User $buyer, string $orderId, string $method): Order
    {
        if (! in_array($method, ['COD', 'BANKING'], true)) {
            throw ValidationException::withMessages([
                'payment_method' => ['Chỉ hỗ trợ đổi giữa chuyển khoản VietQR và thanh toán khi nhận hàng.'],
            ]);
        }

        return DB::transaction(function () use ($buyer, $orderId, $method) {
            $order = Order::query()->whereKey($orderId)->lockForUpdate()->firstOrFail();
            abort_unless($order->buyer_id === $buyer->user_id, 403);

            if ($method === 'COD' && $order->payment_method === 'COD' && $order->status === 'CONFIRMED') {
                return $this->result($order);
            }
            if ($method === 'BANKING' && $order->payment_method === 'BANKING' && $order->status === 'PENDING_PAYMENT') {
                if ($order->payment_expires_at && now()->gte($order->payment_expires_at)) {
                    throw ValidationException::withMessages(['order' => ['Mã QR của đơn đã hết hạn thanh toán.']]);
                }
                return $this->result($order);
            }

            if ($order->cancellation()->exists() || $order->fulfillment()->exists()
                || CarrierShipment::query()->where('order_id', $order->order_id)->where('status', '!=', 'CANCELLED')->exists()) {
                throw ValidationException::withMessages([
                    'order' => ['Đơn đã bắt đầu hủy hoặc giao nhận nên không thể đổi phương thức thanh toán.'],
                ]);
            }

            $payments = Payment::query()->where('order_id', $order->order_id)->lockForUpdate()->get();
            if ($payments->contains(fn (Payment $payment) => in_array($payment->status, ['PAID', 'REFUND_PENDING', 'REFUNDED'], true))) {
                throw ValidationException::withMessages([
                    'payment' => ['Đơn đã có giao dịch được ghi nhận nên không thể đổi phương thức thanh toán.'],
                ]);
            }

            $transactions = PaymentTransaction::query()
                ->whereIn('payment_id', $payments->pluck('payment_id'))
                ->lockForUpdate()
                ->get();
            if ($transactions->contains(fn (PaymentTransaction $transaction) => in_array($transaction->status, ['SUCCESS', 'REFUND_PENDING', 'REFUNDED'], true))) {
                throw ValidationException::withMessages([
                    'payment' => ['Đơn đã có giao dịch được ghi nhận nên không thể đổi phương thức thanh toán.'],
                ]);
            }

            $reservations = Reservation::query()
                ->where('order_id', $order->order_id)
                ->lockForUpdate()
                ->get();
            $itemCount = $order->items()->count();
            if ($reservations->count() !== $itemCount) {
                throw ValidationException::withMessages([
                    'reservation' => ['Thiết bị không còn được giữ đủ cho đơn này.'],
                ]);
            }

            if ($method === 'BANKING') {
                if (! CheckoutService::bankCheckoutReady()) {
                    throw ValidationException::withMessages([
                        'payment_method' => ['Chuyển khoản VietQR đang tạm ngưng. Vui lòng giữ phương thức COD hoặc thử lại sau.'],
                    ]);
                }
                if ($order->status !== 'CONFIRMED' || $order->payment_method !== 'COD') {
                    throw ValidationException::withMessages([
                        'order' => ['Chỉ đổi được đơn COD chưa bắt đầu giao hàng sang chuyển khoản VietQR.'],
                    ]);
                }
                if ($reservations->contains(fn (Reservation $reservation) => $reservation->status !== 'CONFIRMED')) {
                    throw ValidationException::withMessages([
                        'reservation' => ['Thiết bị không còn được giữ cho đơn COD này.'],
                    ]);
                }

                $expires = now()->addMinutes(10);
                PaymentTransaction::query()
                    ->whereIn('payment_id', $payments->pluck('payment_id'))
                    ->whereIn('status', ['PENDING', 'FAILED'])
                    ->update(['status' => 'CANCELLED']);
                Payment::query()->where('order_id', $order->order_id)->update(['status' => 'PENDING', 'total_amount' => $order->total_amount]);
                Reservation::query()->where('order_id', $order->order_id)->update(['status' => 'ACTIVE', 'expires_at' => $expires]);
                $order->update([
                    'payment_method' => 'BANKING',
                    'payment_expires_at' => $expires,
                    'status' => 'PENDING_PAYMENT',
                ]);

                return $this->result($order);
            }

            if ($order->status !== 'PENDING_PAYMENT' || ! in_array($order->payment_method, ['BANKING', 'SANDBOX'], true)) {
                throw ValidationException::withMessages([
                    'order' => ['Chỉ đổi được đơn chuyển khoản đang chờ thanh toán.'],
                ]);
            }
            if ($order->payment_expires_at && now()->gte($order->payment_expires_at)) {
                throw ValidationException::withMessages([
                    'order' => ['Đơn đã hết thời gian giữ chỗ nên không thể đổi phương thức thanh toán.'],
                ]);
            }
            if ($order->shipping_method === 'PICKUP') {
                throw ValidationException::withMessages([
                    'shipping_method' => ['Đơn nhận tại điểm ReLoop cũ không hỗ trợ đổi sang COD. Vui lòng liên hệ hỗ trợ để xử lý đơn này.'],
                ]);
            }
            if ($order->shipping_method === 'CARRIER' && (int) $order->total_amount > 50000000) {
                throw ValidationException::withMessages([
                    'payment_method' => ['GHN staging hỗ trợ COD tối đa 50.000.000₫.'],
                ]);
            }
            if ($reservations->contains(fn (Reservation $reservation) => $reservation->status !== 'ACTIVE' || now()->gte($reservation->expires_at))) {
                throw ValidationException::withMessages([
                    'reservation' => ['Thiết bị không còn được giữ đủ cho đơn này.'],
                ]);
            }

            PaymentTransaction::query()
                ->whereIn('payment_id', $payments->pluck('payment_id'))
                ->whereIn('status', ['PENDING', 'FAILED'])
                ->update(['status' => 'CANCELLED']);
            Payment::query()->where('order_id', $order->order_id)->update(['status' => 'PENDING']);
            Reservation::query()->where('order_id', $order->order_id)->update(['status' => 'CONFIRMED']);

            $order->update([
                'payment_method' => 'COD',
                'payment_expires_at' => null,
                'status' => 'CONFIRMED',
            ]);

            return $this->result($order);
        }, 3);
    }

    private function result(Order $order): Order
    {
        return $order->fresh(['items', 'payments.transactions', 'fulfillment', 'cancellation']);
    }
}
