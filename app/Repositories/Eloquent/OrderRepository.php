<?php

namespace App\Repositories\Eloquent;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\DeviceUnit;
use App\Models\Listing;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\PaymentCallback;
use App\Models\PaymentTransaction;
use App\Models\Reservation;
use App\Repositories\Contracts\OrderRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderRepository implements OrderRepositoryInterface
{
    public function getOrCreateCart(string $userId): Cart
    {
        return Cart::with(['items.listing.deviceUnit.productModel'])->firstOrCreate(['user_id' => $userId]);
    }

    public function addItemToCart(string $cartId, string $listingId): void
    {
        CartItem::firstOrCreate([
            'cart_id' => $cartId,
            'listing_id' => $listingId,
        ], [
            'added_at' => now(),
        ]);
    }

    public function removeItemFromCart(string $cartId, string $listingId): void
    {
        CartItem::where('cart_id', $cartId)->where('listing_id', $listingId)->delete();
    }

    public function reserveListing(string $listingId, string $buyerId, int $minutes = 10): Reservation
    {
        return DB::transaction(function () use ($listingId, $buyerId, $minutes) {
            $this->releaseExpiredReservations();
            $listing = Listing::query()->whereKey($listingId)->lockForUpdate()->firstOrFail();
            $existing = Reservation::query()->where('listing_id', $listingId)
                ->where('status', 'ACTIVE')
                ->where('expires_at', '>', now())
                ->lockForUpdate()
                ->first();

            if ($listing->status !== 'ACTIVE' || ($existing && $existing->buyer_id !== $buyerId)) {
                throw ValidationException::withMessages([
                    'reservation' => ['Thiết bị này đã được người khác giữ chỗ hoặc đặt mua'],
                ]);
            }

            $listing->update(['status' => 'RESERVED']);

            return $existing ?: Reservation::create([
                'listing_id' => $listingId,
                'buyer_id' => $buyerId,
                'expires_at' => now()->addMinutes($minutes),
                'status' => 'ACTIVE',
            ]);
        });
    }

    public function createOrder(string $buyerId, array $listingIds, float $totalAmount): Order
    {
        return DB::transaction(function () use ($buyerId, $listingIds, $totalAmount) {
            $this->releaseExpiredReservations();
            $lockedListings = collect($listingIds)->mapWithKeys(function (string $listingId) use ($buyerId) {
                $listing = Listing::with([
                    'deviceUnit.productModel.specifications',
                    'deviceUnit.identifiers',
                    'deviceUnit.passport',
                    'passportVersion',
                ])->whereKey($listingId)->lockForUpdate()->firstOrFail();

                $reservation = Reservation::query()
                    ->where('listing_id', $listingId)
                    ->where('status', 'ACTIVE')
                    ->where('expires_at', '>', now())
                    ->lockForUpdate()
                    ->first();

                if ($listing->status !== 'ACTIVE' && ! ($reservation && $reservation->buyer_id === $buyerId)) {
                    throw ValidationException::withMessages([
                        'reservation' => ['Thiết bị này đã được người khác giữ chỗ hoặc đặt mua'],
                    ]);
                }

                if ($reservation && $reservation->buyer_id !== $buyerId) {
                    throw ValidationException::withMessages([
                        'reservation' => ['Thiết bị này đã được người khác giữ chỗ hoặc đặt mua'],
                    ]);
                }

                if (! $reservation) {
                    Reservation::create([
                        'listing_id' => $listingId,
                        'buyer_id' => $buyerId,
                        'expires_at' => now()->addMinutes(10),
                        'status' => 'ACTIVE',
                    ]);
                }

                return [$listingId => $listing];
            });

            $snapshots = [];
            $order = Order::create([
                'buyer_id' => $buyerId,
                'total_amount' => $totalAmount,
                'status' => 'PENDING_PAYMENT',
            ]);

            foreach ($listingIds as $listingId) {
                $listing = $lockedListings->get($listingId);
                $snapshot = $this->buildOrderSnapshot($listing);
                $snapshots[] = $snapshot;

                OrderItem::create([
                    'order_id' => $order->order_id,
                    'listing_id' => $listing->listing_id,
                    'price_at_purchase' => $listing->price,
                    'passport_version_id' => $listing->passport_version_id,
                    'product_name' => $snapshot['product_name'],
                    'device_passport_code' => $snapshot['device_passport_code'],
                    'unit_price' => $snapshot['unit_price'],
                    'serial_number' => $snapshot['serial_number'],
                    'grade' => $snapshot['grade'],
                    'specs_snapshot' => $snapshot['specs_snapshot'],
                ]);

                // Update listing status
                $listing->update(['status' => 'RESERVED']);
            }

            $order->update(['snapshot_data' => $snapshots]);

            // Create initial payment record
            Payment::create([
                'order_id' => $order->order_id,
                'total_amount' => $totalAmount,
                'status' => 'PENDING',
            ]);

            return $order->load(['items.listing', 'payments']);
        });
    }

    public function releaseExpiredReservations(): void
    {
        $expired = Reservation::query()->expired()->get();
        foreach ($expired as $reservation) {
            $reservation->update(['status' => 'EXPIRED']);
            Listing::whereKey($reservation->listing_id)
                ->where('status', 'RESERVED')
                ->update(['status' => 'ACTIVE']);
        }
    }

    private function buildOrderSnapshot(Listing $listing): array
    {
        $passportData = $listing->passportVersion?->snapshot_data ?? [];
        $identifier = $listing->deviceUnit?->identifiers?->first();
        $specifications = $listing->deviceUnit?->productModel?->specifications
            ?->map(fn ($specification) => $specification->only([
                'ram_gb', 'storage_gb', 'color',
            ]))->values()->all() ?? [];

        return [
            'unit_price' => $listing->price,
            'product_name' => $listing->title ?: $listing->deviceUnit?->productModel?->model_name,
            'device_passport_code' => $passportData['device_passport_code']
                ?? $passportData['passport_code']
                ?? $listing->deviceUnit?->passport?->passport_id,
            'serial_number' => $identifier?->serial_number,
            'grade' => $passportData['grade'] ?? $passportData['grade_code'] ?? null,
            'specs_snapshot' => $passportData['specs']
                ?? $passportData['specifications']
                ?? $specifications,
        ];
    }

    public function getUserOrders(string $buyerId): Collection
    {
        return Order::with(['items.listing.deviceUnit.productModel', 'payments.transactions'])
            ->where('buyer_id', $buyerId)
            ->latest()
            ->get();
    }

    public function getAllOrders(): Collection
    {
        return Order::with(['buyer', 'items.listing.deviceUnit.productModel', 'payments.transactions'])
            ->latest()
            ->get();
    }

    public function findOrderById(string $orderId): ?Order
    {
        return Order::with(['items.listing.deviceUnit.productModel', 'payments.transactions.callbacks', 'buyer'])
            ->find($orderId);
    }

    public function findTransactionByCode(string $code): ?PaymentTransaction
    {
        return PaymentTransaction::with(['payment.order.items.listing.deviceUnit', 'callbacks'])
            ->where('transaction_code', $code)
            ->orWhere('transaction_id', $code)
            ->first();
    }

    public function publishDeviceUnit(string $deviceUnitId, array $data = []): Listing
    {
        return DB::transaction(function () use ($deviceUnitId, $data) {
            $deviceUnit = DeviceUnit::with(['passport.versions', 'productModel'])->findOrFail($deviceUnitId);

            if ($deviceUnit->physical_status !== 'IN_STOCK') {
                throw ValidationException::withMessages([
                    'device_unit' => ['Thiết bị không ở trạng thái sẵn sàng trong kho (IN_STOCK) để đăng bán.'],
                ]);
            }

            if (! $deviceUnit->passport) {
                throw ValidationException::withMessages([
                    'passport' => ['Thiết bị chưa được cấp Device Passport.'],
                ]);
            }

            $passportVersion = $deviceUnit->passport->versions()->latest('version_number')->first();
            if (! $passportVersion) {
                throw ValidationException::withMessages([
                    'passport' => ['Device Passport chưa có phiên bản snapshot.'],
                ]);
            }

            $title = $data['title'] ?? ($deviceUnit->productModel?->model_name ?? 'Smartphone');
            $price = isset($data['price']) ? (float) $data['price'] : 12000000.0;

            $listing = Listing::where('device_unit_id', $deviceUnit->device_unit_id)->first();
            if ($listing) {
                $listing->update([
                    'passport_version_id' => $passportVersion->version_id,
                    'title' => $title,
                    'price' => $price,
                    'status' => 'ACTIVE',
                ]);
            } else {
                $listing = Listing::create([
                    'device_unit_id' => $deviceUnit->device_unit_id,
                    'passport_version_id' => $passportVersion->version_id,
                    'title' => $title,
                    'price' => $price,
                    'status' => 'ACTIVE',
                ]);
            }

            $deviceUnit->update(['physical_status' => 'AVAILABLE']);

            return $listing->fresh(['deviceUnit.productModel', 'passportVersion']);
        });
    }

    public function createPaymentTransaction(string $orderId, string $provider = 'MOMO'): array
    {
        return DB::transaction(function () use ($orderId, $provider) {
            $this->releaseExpiredReservations();

            $order = Order::with(['items.listing.deviceUnit', 'payments'])->findOrFail($orderId);

            if ($order->status === 'PAID') {
                throw ValidationException::withMessages([
                    'order' => ['Đơn hàng này đã được thanh toán thành công trước đó.'],
                ]);
            }

            if (in_array($order->status, ['EXPIRED', 'CANCELLED'], true)) {
                throw ValidationException::withMessages([
                    'order' => ['Đơn hàng đã hết hạn hoặc bị hủy, không thể tiếp tục thanh toán.'],
                ]);
            }

            // Verify active reservations
            $listingIds = $order->items->pluck('listing_id')->toArray();
            $activeCount = Reservation::whereIn('listing_id', $listingIds)
                ->where('buyer_id', $order->buyer_id)
                ->where('status', 'ACTIVE')
                ->where('expires_at', '>', now())
                ->count();

            if ($activeCount < count($listingIds)) {
                $order->update(['status' => 'EXPIRED']);
                throw ValidationException::withMessages([
                    'order' => ['Thời gian giữ chỗ thiết bị (10 phút) đã hết hạn. Đơn hàng đã bị hủy.'],
                ]);
            }

            $payment = Payment::firstOrCreate(
                ['order_id' => $order->order_id],
                ['total_amount' => $order->total_amount, 'status' => 'PENDING']
            );

            $txnCode = 'TXN-'.strtoupper(Str::random(12));
            $transaction = PaymentTransaction::create([
                'payment_id' => $payment->payment_id,
                'transaction_code' => $txnCode,
                'provider' => strtoupper($provider),
                'amount' => $order->total_amount,
                'status' => 'PENDING',
            ]);

            $paymentUrl = "https://sandbox.reloop.vn/payment/checkout?txn={$txnCode}&amount={$order->total_amount}&order_id={$order->order_id}";
            $qrCode = "RELOOP_PAY|{$txnCode}|{$order->total_amount}|".strtoupper($provider);

            return [
                'order_id' => $order->order_id,
                'payment_id' => $payment->payment_id,
                'transaction_id' => $transaction->transaction_id,
                'transaction_code' => $txnCode,
                'provider' => strtoupper($provider),
                'amount' => (float) $order->total_amount,
                'payment_url' => $paymentUrl,
                'qr_code' => $qrCode,
                'expires_at' => now()->addMinutes(10)->toIso8601String(),
            ];
        });
    }

    public function processPaymentCallback(array $payload): array
    {
        return DB::transaction(function () use ($payload) {
            $txnIdentifier = $payload['transaction_code'] ?? $payload['transaction_id'] ?? null;
            $idempotencyKey = $payload['idempotency_key'] ?? ($txnIdentifier ? ($txnIdentifier.':'.($payload['status'] ?? 'SUCCESS')) : null);

            if (! $txnIdentifier && ! empty($payload['order_id'])) {
                $payment = Payment::where('order_id', $payload['order_id'])->first();
                $transaction = $payment?->transactions()->latest()->first();
                $txnIdentifier = $transaction?->transaction_code;
            }

            $transaction = PaymentTransaction::with(['payment.order.items.listing.deviceUnit'])
                ->where('transaction_code', $txnIdentifier)
                ->orWhere('transaction_id', $txnIdentifier)
                ->lockForUpdate()
                ->first();

            if (! $transaction) {
                throw ValidationException::withMessages([
                    'transaction' => ['Không tìm thấy thông tin giao dịch thanh toán.'],
                ]);
            }

            $payment = $transaction->payment;
            $order = $payment->order;

            // 1. DUPLICATE CALLBACK (Idempotency Key Check)
            $existingCallback = PaymentCallback::where('idempotency_key', $idempotencyKey)->first();

            if ($existingCallback || $order->status === 'PAID' || $transaction->status === 'SUCCESS') {
                return [
                    'is_duplicate' => true,
                    'idempotency_key' => $idempotencyKey,
                    'order_id' => $order->order_id,
                    'order_status' => $order->status,
                    'payment_status' => $payment->status,
                    'message' => 'Giao dịch đã được xử lý trước đó (Idempotent Callback).',
                ];
            }

            $callbackStatus = strtoupper((string) ($payload['status'] ?? 'SUCCESS'));

            if ($callbackStatus !== 'SUCCESS' && $callbackStatus !== 'PAID') {
                PaymentCallback::create([
                    'transaction_id' => $transaction->transaction_id,
                    'idempotency_key' => $idempotencyKey,
                    'payload' => $payload,
                    'processed_at' => now(),
                    'status' => 'FAILED',
                ]);
                $transaction->update(['status' => 'FAILED']);
                $payment->update(['status' => 'FAILED']);

                return [
                    'is_duplicate' => false,
                    'order_id' => $order->order_id,
                    'order_status' => $order->status,
                    'payment_status' => 'FAILED',
                    'message' => 'Giao dịch thanh toán thất bại từ cổng thanh toán.',
                ];
            }

            // 2. LATE PAYMENT (Overdue Reservation / Device Conflict)
            $isConflict = false;

            if (in_array($order->status, ['EXPIRED', 'CANCELLED'], true)) {
                $isConflict = true;
            }

            foreach ($order->items as $item) {
                $listing = Listing::whereKey($item->listing_id)->lockForUpdate()->first();
                $reservation = Reservation::where('listing_id', $item->listing_id)
                    ->where('buyer_id', $order->buyer_id)
                    ->where('status', 'ACTIVE')
                    ->where('expires_at', '>', now())
                    ->first();

                if (! $reservation || $listing->status === 'SOLD') {
                    $isConflict = true;
                    break;
                }

                $anotherBuyerReservation = Reservation::where('listing_id', $item->listing_id)
                    ->where('buyer_id', '!=', $order->buyer_id)
                    ->where('status', 'ACTIVE')
                    ->where('expires_at', '>', now())
                    ->exists();

                if ($anotherBuyerReservation || $listing->status === 'ACTIVE') {
                    $isConflict = true;
                    break;
                }
            }

            if ($isConflict) {
                if ($order->status === 'PENDING_PAYMENT') {
                    $order->update(['status' => 'EXPIRED']);
                }

                $transaction->update(['status' => 'REFUND_PENDING']);
                $payment->update(['status' => 'REFUND_PENDING']);

                PaymentCallback::create([
                    'transaction_id' => $transaction->transaction_id,
                    'idempotency_key' => $idempotencyKey,
                    'payload' => array_merge($payload, [
                        'edge_case' => 'LATE_PAYMENT_OVERDUE_RESERVATION',
                        'refund_reason' => 'Đơn hàng thanh toán quá hạn 10 phút, thiết bị đã được thu hồi hoặc bán cho khách khác.',
                    ]),
                    'processed_at' => now(),
                    'status' => 'REFUND_PENDING',
                ]);

                return [
                    'is_duplicate' => false,
                    'action' => 'REFUND_PENDING',
                    'reason' => 'LATE_PAYMENT_DEVICE_RELEASED',
                    'order_id' => $order->order_id,
                    'order_status' => $order->status,
                    'payment_status' => 'REFUND_PENDING',
                    'message' => 'Thanh toán quá hạn giữ chỗ thiết bị. Đã chuyển vào quỹ đối soát hoàn tiền (REFUND_PENDING).',
                ];
            }

            // 3. SUCCESSFUL NORMAL PAYMENT
            PaymentCallback::create([
                'transaction_id' => $transaction->transaction_id,
                'idempotency_key' => $idempotencyKey,
                'payload' => $payload,
                'processed_at' => now(),
                'status' => 'PROCESSED',
            ]);

            $transaction->update(['status' => 'SUCCESS']);
            $payment->update(['status' => 'PAID']);
            $order->update(['status' => 'PAID']);

            foreach ($order->items as $item) {
                $listing = Listing::with('deviceUnit')->find($item->listing_id);
                if ($listing) {
                    $listing->update(['status' => 'SOLD']);
                    $listing->deviceUnit?->update([
                        'physical_status' => 'SOLD',
                        'ownership_status' => 'CUSTOMER',
                    ]);
                }

                Reservation::where('listing_id', $item->listing_id)
                    ->where('buyer_id', $order->buyer_id)
                    ->update(['status' => 'COMPLETED']);
            }

            return [
                'is_duplicate' => false,
                'order_id' => $order->order_id,
                'order_status' => 'PAID',
                'payment_status' => 'PAID',
                'message' => 'Thanh toán đơn hàng thành công.',
            ];
        });
    }
}
