<?php

namespace App\Repositories\Eloquent;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Listing;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Reservation;
use App\Repositories\Contracts\OrderRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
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
        return Order::with(['buyer', 'items.listing.deviceUnit.productModel', 'payments'])
            ->latest()
            ->get();
    }
}
